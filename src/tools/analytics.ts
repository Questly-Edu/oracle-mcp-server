import { z } from 'zod';
import { oracleGet } from '../api-client.js';
import { formatTopics, formatMatrix } from '../formatters.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerAnalyticsTools(server: McpServer) {
  server.tool(
    'classroom_topics',
    'Mostra a acurácia por tópico de uma sala (simulados ou trilhas)',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      source: z.enum(['canonical', 'quest']).default('canonical').describe('Fonte: "canonical" (simulados) ou "quest" (trilhas)'),
    },
    async ({ classroomUuid, source }) => {
      try {
        const data = await oracleGet<{ items: Array<{ topicName: string; questions: number; correct: number; accuracy: number | null; studentCount: number }> }>(
          `/classrooms/${classroomUuid}/analytics/topics?source=${source}`,
        );
        return { content: [{ type: 'text' as const, text: formatTopics(data.items) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar tópicos: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'recommendation_matrix',
    'Mostra tabela cruzada aluno × recomendação com status e progresso de cada um',
    { classroomUuid: z.string().describe('UUID da sala') },
    async ({ classroomUuid }) => {
      try {
        const data = await oracleGet<{
          recommendations: Array<{ recommendationUuid: string; contentType: string; note: string | null; createdAt: string }>;
          members: Array<{ memberUuid: string; displayName: string | null; cells: Record<string, { status: string; progress: number; accuracy: number | null }> }>;
        }>(`/classrooms/${classroomUuid}/analytics/recommendations/matrix`);
        return { content: [{ type: 'text' as const, text: formatMatrix(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar matriz: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );
}
