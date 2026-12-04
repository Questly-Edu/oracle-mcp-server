import { oracleGet } from '../api-client.js';
import { formatProfile } from '../formatters.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerProfileTools(server: McpServer) {
  server.tool(
    'get_my_profile',
    'Mostra o perfil do usuário autenticado: nome, email, papéis e permissões',
    {},
    async () => {
      try {
        const data = await oracleGet<{
          email: string;
          name: string | null;
          roles: Array<{ role: string; scope?: string }>;
          permissions: string[];
        }>('/auth/me');
        return { content: [{ type: 'text' as const, text: formatProfile(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar perfil: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );
}
