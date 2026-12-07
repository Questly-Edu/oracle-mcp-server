/**
 * Exchanges a Firebase custom token for an ID token using the Firebase Auth REST API.
 * This allows the MCP server to call the Oracle API on behalf of authenticated users.
 *
 * Flow: Firebase Admin creates custom token → REST API exchanges for ID token
 */

import { getFirebaseAdmin } from './firebase.js';

const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY ?? '';
const EXCHANGE_URL = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${FIREBASE_API_KEY}`;

interface TokenCache {
  idToken: string;
  expiresAt: number;
}

// Cache Firebase ID tokens per user (they last 1h, we refresh at 50 min)
const tokenCache = new Map<string, TokenCache>();

/**
 * Gets a valid Firebase ID token for a given user UID.
 * Uses caching to avoid unnecessary API calls.
 */
export async function getFirebaseIdTokenForUser(uid: string): Promise<string> {
  const cached = tokenCache.get(uid);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.idToken;
  }

  if (!FIREBASE_API_KEY) {
    throw new Error('FIREBASE_API_KEY not configured — required for token exchange');
  }

  const admin = getFirebaseAdmin();
  const customToken = await admin.auth().createCustomToken(uid);

  const res = await fetch(EXCHANGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: customToken, returnSecureToken: true }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Firebase token exchange failed: ${res.status} ${body}`);
  }

  const data = await res.json() as { idToken: string; expiresIn: string };

  // Cache for 50 minutes (tokens last 60 min)
  tokenCache.set(uid, {
    idToken: data.idToken,
    expiresAt: Date.now() + 50 * 60 * 1000,
  });

  return data.idToken;
}
