/**
 * HTTP client para a Oracle API.
 *
 * Dois modos de operação:
 * - stdio (local): usa ORACLE_API_TOKEN fixo do env
 * - HTTP (remoto): usa Firebase ID token do usuário autenticado via OAuth
 */

import { AsyncLocalStorage } from 'node:async_hooks';
import { getFirebaseIdTokenForUser } from './auth/firebase-token-exchange.js';

const BASE_URL = process.env.ORACLE_API_URL ?? 'https://api.oracle.questly.com.br';
const STATIC_TOKEN = process.env.ORACLE_API_TOKEN ?? '';

interface RequestContext {
  firebaseUid: string;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

/**
 * Runs a function with the given Firebase UID as the request context.
 */
export function withUserContext<T>(firebaseUid: string, fn: () => T): T {
  return requestContext.run({ firebaseUid }, fn);
}

/**
 * Gets the authorization token for the current request.
 *
 * In production (Cloud Run): Firebase token exchange works via ADC.
 * In dev (local): falls back to ORACLE_API_TOKEN (PAT) if Firebase fails.
 */
async function getToken(): Promise<string> {
  const ctx = requestContext.getStore();
  if (ctx?.firebaseUid) {
    try {
      return await getFirebaseIdTokenForUser(ctx.firebaseUid);
    } catch (err) {
      // Firebase token exchange fails locally without service account.
      // Fall back to static PAT if available.
      if (STATIC_TOKEN) {
        console.error('Firebase token exchange failed, using PAT fallback:', err instanceof Error ? err.message : err);
        return STATIC_TOKEN;
      }
      throw err;
    }
  }

  if (!STATIC_TOKEN) {
    console.error('⚠️  ORACLE_API_TOKEN não configurado. Configure no claude_desktop_config.json.');
  }
  return STATIC_TOKEN;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
}

export async function oracleGet<T>(path: string): Promise<T> {
  const token = await getToken();
  const url = `${BASE_URL}/api/v1${path}`;
  const res = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Oracle API ${res.status}: ${body.slice(0, 200)}`);
  }

  const json = (await res.json()) as ApiResponse<T>;
  return json.data;
}

export async function oraclePost<T>(path: string, body: unknown): Promise<T> {
  const token = await getToken();
  const url = `${BASE_URL}/api/v1${path}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Oracle API ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = (await res.json()) as ApiResponse<T>;
  return json.data;
}
