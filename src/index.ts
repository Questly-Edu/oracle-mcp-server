#!/usr/bin/env node

/**
 * Questly Oracle MCP Server
 *
 * Permite que professores e gestores consultem dados do Oráculo
 * via Claude Desktop / Cursor usando linguagem natural.
 *
 * Config no claude_desktop_config.json:
 * {
 *   "mcpServers": {
 *     "oracle": {
 *       "command": "npx",
 *       "args": ["@questly/oracle-mcp"],
 *       "env": {
 *         "ORACLE_API_TOKEN": "orc_xxxxxxxxxxxxxx"
 *       }
 *     }
 *   }
 * }
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerClassroomTools } from './tools/classrooms.js';
import { registerAnalyticsTools } from './tools/analytics.js';
import { registerInstitutionTools } from './tools/institutions.js';
import { registerProfileTools } from './tools/profile.js';
import { registerRecommendationTools } from './tools/recommendations.js';

const server = new McpServer({
  name: 'questly-oracle',
  version: '0.2.0',
});

// Register all tools
registerClassroomTools(server);
registerAnalyticsTools(server);
registerInstitutionTools(server);
registerProfileTools(server);
registerRecommendationTools(server);

// Start server via stdio
const transport = new StdioServerTransport();
await server.connect(transport);

// Never use console.log — it corrupts the JSON-RPC protocol over stdio.
// Use console.error for debug messages.
console.error('🔮 Questly Oracle MCP Server rodando');
