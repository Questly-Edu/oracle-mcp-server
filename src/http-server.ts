/**
 * HTTP server for the Oracle MCP with OAuth 2.1.
 *
 * Replaces the stdio transport for remote/Cloud Run deployment.
 * Professor configures just: { "url": "https://mcp.oracle.questly.com.br/mcp" }
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { mcpAuthRouter } from '@modelcontextprotocol/sdk/server/auth/router.js';
import { requireBearerAuth } from '@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js';
import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js';
import { FirebaseOAuthProvider, completeAuthorization, getPendingAuthInfo } from './auth/firebase-oauth-provider.js';
import { withUserContext } from './api-client.js';
import { registerClassroomTools } from './tools/classrooms.js';
import { registerAnalyticsTools } from './tools/analytics.js';
import { registerInstitutionTools } from './tools/institutions.js';
import { registerProfileTools } from './tools/profile.js';
import { registerRecommendationTools } from './tools/recommendations.js';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT ?? '3002', 10);
const BASE_URL = process.env.MCP_BASE_URL ?? `http://localhost:${PORT}`;

// --- OAuth Provider ---
const oauthProvider = new FirebaseOAuthProvider();

// --- Express App ---
const app = express();
// Cloud Run sits behind 1 proxy (Google Front End)
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static login page
app.use('/auth/static', express.static(path.join(__dirname, '..', 'public')));

// --- OAuth 2.1 Routes (mounted by SDK) ---
app.use(mcpAuthRouter({
  provider: oauthProvider,
  issuerUrl: new URL(BASE_URL),
  serviceDocumentationUrl: new URL('https://docs.questly.com.br/oracle/mcp'),
  scopesSupported: ['oracle:read', 'oracle:write'],
}));

// --- Login Page (injects Firebase config at serve time) ---
const loginHtmlTemplate = readFileSync(
  path.join(__dirname, '..', 'public', 'login.html'),
  'utf-8',
);

app.get('/auth/login', (_req, res) => {
  const html = loginHtmlTemplate
    .replace('__FIREBASE_API_KEY__', process.env.FIREBASE_API_KEY ?? '')
    .replace('__FIREBASE_AUTH_DOMAIN__', process.env.FIREBASE_AUTH_DOMAIN ?? 'questly-oracle-dev.firebaseapp.com')
    .replace('__FIREBASE_PROJECT_ID__', process.env.FIREBASE_PROJECT_ID ?? 'questly-oracle-dev');
  res.type('html').send(html);
});

// --- Pending Auth Info (for consent screen) ---
app.get('/auth/pending/:id', (req, res) => {
  const info = getPendingAuthInfo(req.params.id);
  if (!info) {
    res.status(404).json({ error: 'Pending authorization not found or expired' });
    return;
  }
  res.json(info);
});

// --- Auth Callback (called by login page after Firebase auth) ---
app.post('/auth/callback', async (req, res) => {
  try {
    const { pendingId, idToken } = req.body;
    if (!pendingId || !idToken) {
      res.status(400).json({ error: 'Missing pendingId or idToken' });
      return;
    }

    const redirectUrl = await completeAuthorization(pendingId, idToken);
    res.json({ redirectUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Auth callback error:', message);
    res.status(400).json({ error: message });
  }
});

// --- MCP Sessions ---
interface SessionInfo {
  transport: StreamableHTTPServerTransport;
  firebaseUid: string;
}
const sessions = new Map<string, SessionInfo>();

function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'questly-oracle',
    version: '0.3.0',
  });

  registerClassroomTools(server);
  registerAnalyticsTools(server);
  registerInstitutionTools(server);
  registerProfileTools(server);
  registerRecommendationTools(server);

  return server;
}

// --- Bearer Auth Middleware ---
const bearerAuth = requireBearerAuth({ verifier: oauthProvider });

// --- MCP Endpoint ---
app.all('/mcp', bearerAuth, async (req, res) => {
  console.log(`MCP ${req.method} — session: ${req.headers['mcp-session-id'] ?? 'new'}`);
  const authInfo = (req as unknown as { auth?: AuthInfo }).auth;
  const firebaseUid = (authInfo?.extra?.firebaseUid as string) ?? '';
  console.log(`  Auth: uid=${firebaseUid}, email=${authInfo?.extra?.email ?? '?'}`);

  const sessionId = req.headers['mcp-session-id'] as string | undefined;

  if (req.method === 'GET' || req.method === 'DELETE') {
    if (!sessionId || !sessions.has(sessionId)) {
      res.status(400).json({ error: 'Invalid or missing session' });
      return;
    }
    const session = sessions.get(sessionId)!;
    await withUserContext(session.firebaseUid, () =>
      session.transport.handleRequest(req, res, req.body),
    );
    return;
  }

  // POST — existing session
  if (sessionId && sessions.has(sessionId)) {
    const session = sessions.get(sessionId)!;
    await withUserContext(session.firebaseUid, () =>
      session.transport.handleRequest(req, res, req.body),
    );
    return;
  }

  // New session
  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
    });

    const server = createMcpServer();

    transport.onclose = () => {
      const id = transport.sessionId;
      if (id) sessions.delete(id);
    };

    await server.connect(transport);

    // Handle the request within the user context
    await withUserContext(firebaseUid, () =>
      transport.handleRequest(req, res, req.body),
    );

    if (transport.sessionId) {
      sessions.set(transport.sessionId, { transport, firebaseUid });
    }
  } catch (err) {
    console.error('MCP session error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// --- Health Check ---
app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', sessions: sessions.size });
});

// --- Start ---
app.listen(PORT, () => {
  console.log(`🔮 Oracle MCP Server (HTTP + OAuth) running on ${BASE_URL}`);
  console.log(`   MCP endpoint: ${BASE_URL}/mcp`);
  console.log(`   OAuth metadata: ${BASE_URL}/.well-known/oauth-authorization-server`);
});
