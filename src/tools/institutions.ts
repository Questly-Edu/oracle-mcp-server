import { oracleGet } from '../api-client.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerInstitutionTools(server: McpServer) {
  server.tool(
    'list_universities',
    'Lista as universidades e cursos disponíveis com nome da universidade, nome do curso e UUID',
    {},
    async () => {
      try {
        const data = await oracleGet<Array<{
          uuid: string;
          universityName: string;
          subjectName: string;
          enabled: boolean;
        }>>('/university-subjects/detailed');

        if (!Array.isArray(data) || data.length === 0) {
          return { content: [{ type: 'text' as const, text: 'Nenhuma universidade/curso encontrado.' }] };
        }

        const lines = data.map((us) => {
          const status = us.enabled ? '🟢 Ativo' : '⚫ Inativo';
          return `- **${us.universityName}** — ${us.subjectName} · ${status} (uuid: \`${us.uuid}\`)`;
        });

        return {
          content: [{ type: 'text' as const, text: `## Universidades e cursos (${data.length})\n\n${lines.join('\n')}` }],
        };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao listar universidades: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );
}
