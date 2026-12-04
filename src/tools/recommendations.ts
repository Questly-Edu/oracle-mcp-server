import { z } from 'zod';
import { oracleGet, oraclePost } from '../api-client.js';
import { formatRecommendationOptions, formatRecommendationProgress } from '../formatters.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerRecommendationTools(server: McpServer) {
  server.tool(
    'get_recommendation_options',
    'Lista as opções disponíveis para criar uma recomendação: trilhas, seções, tópicos e nós',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      topicId: z.string().optional().describe('UUID do tópico (universitySubjectTopicId) para filtrar opções'),
    },
    async ({ classroomUuid, topicId }) => {
      try {
        let path = `/classrooms/${classroomUuid}/recommendation-options?type=quest_trail`;
        if (topicId) path += `&universitySubjectTopicId=${topicId}`;
        const data = await oracleGet<{
          trails: Array<{ uuid: string; name: string }>;
          sections: Array<{ uuid: string; name: string; trailName: string }>;
          topics: Array<{ uuid: string; name: string }>;
          nodes: Array<{ uuid: string; name: string; sectionName: string }>;
        }>(path);
        return { content: [{ type: 'text' as const, text: formatRecommendationOptions(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar opções de recomendação: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'create_recommendation',
    'Cria uma recomendação de conteúdo para os alunos de uma sala',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      contentType: z.enum(['simulation', 'quest_trail', 'quest_topic', 'quest_node']).describe('Tipo de conteúdo: simulation, quest_trail, quest_topic ou quest_node'),
      contentId: z.string().describe('UUID do conteúdo a recomendar'),
      note: z.string().optional().describe('Nota opcional para os alunos'),
    },
    async ({ classroomUuid, contentType, contentId, note }) => {
      try {
        const body: Record<string, unknown> = { contentType, contentId };
        if (note) body.note = note;
        const data = await oraclePost<{ uuid: string }>(
          `/classrooms/${classroomUuid}/recommendations`,
          body,
        );
        return { content: [{ type: 'text' as const, text: `✅ Recomendação criada com sucesso (uuid: \`${data.uuid}\`)` }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao criar recomendação: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'recommendation_progress',
    'Mostra o progresso de cada aluno em uma recomendação específica',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      recUuid: z.string().describe('UUID da recomendação'),
    },
    async ({ classroomUuid, recUuid }) => {
      try {
        const data = await oracleGet<{
          contentType: string;
          note: string | null;
          createdAt: string;
          members: Array<{ displayName: string | null; status: string; progress: number; accuracy: number | null }>;
        }>(`/classrooms/${classroomUuid}/analytics/recommendations/${recUuid}`);
        return { content: [{ type: 'text' as const, text: formatRecommendationProgress(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar progresso da recomendação: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'create_announcement',
    'Cria um aviso/comunicado para os alunos de uma sala',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      title: z.string().describe('Título do aviso'),
      content: z.string().describe('Conteúdo do aviso'),
    },
    async ({ classroomUuid, title, content }) => {
      try {
        const data = await oraclePost<{ uuid: string }>(
          `/classrooms/${classroomUuid}/announcements`,
          { title, content },
        );
        return { content: [{ type: 'text' as const, text: `✅ Aviso criado com sucesso (uuid: \`${data.uuid}\`)` }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao criar aviso: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );
}
