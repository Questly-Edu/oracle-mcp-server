/**
 * JWT utilities for the Oracle MCP OAuth server.
 * Signs and verifies access tokens + refresh tokens.
 */

import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';

const JWT_SECRET = process.env.MCP_JWT_SECRET ?? randomBytes(32).toString('hex');
const ISSUER = 'oracle-mcp';
const ACCESS_TOKEN_TTL = '1h';
const REFRESH_TOKEN_TTL = '30d';

export interface TokenPayload {
  sub: string;       // Firebase UID
  email: string;
  name?: string;
  clientId: string;
  scopes: string[];
  type: 'access' | 'refresh';
}

export function signAccessToken(payload: Omit<TokenPayload, 'type'>): string {
  return jwt.sign(
    { ...payload, type: 'access' },
    JWT_SECRET,
    { issuer: ISSUER, expiresIn: ACCESS_TOKEN_TTL },
  );
}

export function signRefreshToken(payload: Omit<TokenPayload, 'type'>): string {
  return jwt.sign(
    { ...payload, type: 'refresh' },
    JWT_SECRET,
    { issuer: ISSUER, expiresIn: REFRESH_TOKEN_TTL },
  );
}

export function verifyToken(token: string, expectedType: 'access' | 'refresh'): TokenPayload {
  const decoded = jwt.verify(token, JWT_SECRET, { issuer: ISSUER }) as TokenPayload & jwt.JwtPayload;
  if (decoded.type !== expectedType) {
    throw new Error(`Expected ${expectedType} token, got ${decoded.type}`);
  }
  return decoded;
}

export function getExpiresIn(token: string): number | undefined {
  const decoded = jwt.decode(token) as jwt.JwtPayload | null;
  if (!decoded?.exp) return undefined;
  return decoded.exp - Math.floor(Date.now() / 1000);
}
