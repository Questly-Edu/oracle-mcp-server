/**
 * OAuth 2.1 Server Provider backed by Firebase Auth.
 *
 * Flow:
 * 1. Claude redirects user to /authorize
 * 2. We redirect to our login page (Firebase Auth UI)
 * 3. User logs in with Google / email+senha
 * 4. Login page sends Firebase ID token to /auth/callback
 * 5. We verify the Firebase token, store an auth code
 * 6. Redirect user back to Claude's redirect_uri with the code
 * 7. Claude exchanges code for access_token at /token
 * 8. We issue JWT access + refresh tokens
 */

import type { OAuthServerProvider } from '@modelcontextprotocol/sdk/server/auth/provider.js';
import type { OAuthRegisteredClientsStore } from '@modelcontextprotocol/sdk/server/auth/clients.js';
import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js';
import type {
  OAuthClientInformationFull,
  OAuthTokens,
  OAuthTokenRevocationRequest,
} from '@modelcontextprotocol/sdk/shared/auth.js';
import type { Response } from 'express';
import { randomBytes } from 'node:crypto';
import { InMemoryClientsStore } from './clients-store.js';
import { signAccessToken, signRefreshToken, verifyToken, getExpiresIn } from './token-utils.js';
import { getFirebaseAdmin } from './firebase.js';

type AuthorizationParams = {
  state?: string;
  scopes?: string[];
  codeChallenge: string;
  redirectUri: string;
  resource?: URL;
};

interface PendingAuth {
  clientId: string;
  clientName?: string;
  redirectUri: string;
  codeChallenge: string;
  state?: string;
  scopes: string[];
  createdAt: number;
  // Filled after Firebase auth
  firebaseUid?: string;
  email?: string;
  name?: string;
}

// Authorization codes waiting to be exchanged
const pendingAuths = new Map<string, PendingAuth>();

// Revoked tokens
const revokedTokens = new Set<string>();

// Clean up expired pending auths (10 min TTL)
setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [code, auth] of pendingAuths) {
    if (auth.createdAt < cutoff) pendingAuths.delete(code);
  }
}, 60_000);

export class FirebaseOAuthProvider implements OAuthServerProvider {
  private _clientsStore = new InMemoryClientsStore();

  get clientsStore(): OAuthRegisteredClientsStore {
    return this._clientsStore;
  }

  // We handle PKCE ourselves since Firebase doesn't do it
  skipLocalPkceValidation = false;

  /**
   * Step 1: Claude calls /authorize.
   * We store the params and redirect to our Firebase login page.
   */
  async authorize(
    client: OAuthClientInformationFull,
    params: AuthorizationParams,
    res: Response,
  ): Promise<void> {
    const pendingId = randomBytes(16).toString('hex');

    pendingAuths.set(pendingId, {
      clientId: client.client_id,
      clientName: client.client_name,
      redirectUri: params.redirectUri,
      codeChallenge: params.codeChallenge,
      state: params.state,
      scopes: params.scopes ?? [],
      createdAt: Date.now(),
    });

    // Redirect to our login page with the pending auth ID
    const baseUrl = process.env.MCP_BASE_URL ?? 'http://localhost:3002';
    const loginUrl = new URL('/auth/login', baseUrl);
    loginUrl.searchParams.set('pending', pendingId);

    res.redirect(loginUrl.toString());
  }

  /**
   * Returns the PKCE challenge for a given authorization code.
   */
  async challengeForAuthorizationCode(
    _client: OAuthClientInformationFull,
    authorizationCode: string,
  ): Promise<string> {
    const pending = pendingAuths.get(authorizationCode);
    if (!pending) throw new Error('Invalid authorization code');
    return pending.codeChallenge;
  }

  /**
   * Step 3: Claude exchanges the authorization code for tokens.
   */
  async exchangeAuthorizationCode(
    client: OAuthClientInformationFull,
    authorizationCode: string,
    _codeVerifier?: string,
    _redirectUri?: string,
    _resource?: URL,
  ): Promise<OAuthTokens> {
    const pending = pendingAuths.get(authorizationCode);
    if (!pending) throw new Error('Invalid or expired authorization code');
    if (pending.clientId !== client.client_id) throw new Error('Client mismatch');
    if (!pending.firebaseUid || !pending.email) throw new Error('Authorization not completed');

    // Remove the used code
    pendingAuths.delete(authorizationCode);

    const tokenPayload = {
      sub: pending.firebaseUid,
      email: pending.email,
      name: pending.name,
      clientId: client.client_id,
      scopes: pending.scopes,
    };

    const access_token = signAccessToken(tokenPayload);
    const refresh_token = signRefreshToken(tokenPayload);

    return {
      access_token,
      token_type: 'bearer',
      expires_in: getExpiresIn(access_token),
      refresh_token,
      scope: pending.scopes.join(' '),
    };
  }

  /**
   * Claude refreshes an expired access token.
   */
  async exchangeRefreshToken(
    client: OAuthClientInformationFull,
    refreshToken: string,
    scopes?: string[],
    _resource?: URL,
  ): Promise<OAuthTokens> {
    if (revokedTokens.has(refreshToken)) {
      throw new Error('Refresh token revoked');
    }

    const payload = verifyToken(refreshToken, 'refresh');
    if (payload.clientId !== client.client_id) throw new Error('Client mismatch');

    const tokenPayload = {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      clientId: client.client_id,
      scopes: scopes ?? payload.scopes,
    };

    const access_token = signAccessToken(tokenPayload);
    const new_refresh_token = signRefreshToken(tokenPayload);

    // Revoke old refresh token (rotation)
    revokedTokens.add(refreshToken);

    return {
      access_token,
      token_type: 'bearer',
      expires_in: getExpiresIn(access_token),
      refresh_token: new_refresh_token,
      scope: tokenPayload.scopes.join(' '),
    };
  }

  /**
   * Validates a bearer access token on every MCP request.
   */
  async verifyAccessToken(token: string): Promise<AuthInfo> {
    if (revokedTokens.has(token)) {
      throw new Error('Token revoked');
    }

    let payload;
    try {
      payload = verifyToken(token, 'access');
    } catch (err) {
      console.error('Token verification failed:', err instanceof Error ? err.message : err);
      throw err;
    }
    return {
      token,
      clientId: payload.clientId,
      scopes: payload.scopes,
      expiresAt: getExpiresIn(token)
        ? Math.floor(Date.now() / 1000) + (getExpiresIn(token) ?? 0)
        : undefined,
      extra: {
        firebaseUid: payload.sub,
        email: payload.email,
        name: payload.name,
      },
    };
  }

  /**
   * Optional: revoke a token.
   */
  async revokeToken(
    _client: OAuthClientInformationFull,
    request: OAuthTokenRevocationRequest,
  ): Promise<void> {
    revokedTokens.add(request.token);
  }
}

/**
 * Returns public info about a pending authorization (for the consent screen).
 */
export function getPendingAuthInfo(pendingId: string): {
  clientName: string;
  redirectDomain: string;
  scopes: string[];
} | null {
  const pending = pendingAuths.get(pendingId);
  if (!pending) return null;

  let redirectDomain: string;
  try {
    redirectDomain = new URL(pending.redirectUri).hostname;
  } catch {
    redirectDomain = pending.redirectUri;
  }

  return {
    clientName: pending.clientName ?? 'Um aplicativo',
    redirectDomain,
    scopes: pending.scopes,
  };
}

/**
 * Complete the authorization after Firebase login.
 * Called by the login page after the user authenticates with Firebase.
 *
 * Returns the redirect URL to send the user back to Claude.
 */
export async function completeAuthorization(
  pendingId: string,
  firebaseIdToken: string,
): Promise<string> {
  const pending = pendingAuths.get(pendingId);
  if (!pending) throw new Error('Invalid or expired pending authorization');

  // Verify the Firebase ID token
  const admin = getFirebaseAdmin();
  const decoded = await admin.auth().verifyIdToken(firebaseIdToken);

  // Generate the actual authorization code
  const authCode = randomBytes(32).toString('hex');

  // Move the pending auth to the new code with Firebase info
  pendingAuths.delete(pendingId);
  pendingAuths.set(authCode, {
    ...pending,
    firebaseUid: decoded.uid,
    email: decoded.email ?? '',
    name: decoded.name ?? decoded.email ?? '',
  });

  // Build redirect back to Claude
  const redirectUrl = new URL(pending.redirectUri);
  redirectUrl.searchParams.set('code', authCode);
  if (pending.state) redirectUrl.searchParams.set('state', pending.state);

  return redirectUrl.toString();
}
