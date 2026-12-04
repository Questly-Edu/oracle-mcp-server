import { z } from 'zod';
import { oracleGet } from '../api-client.js';
import { formatTopics, formatMatrix, formatQuestionStats, formatTrailProgress, formatSessions, formatTopicDetail } from '../formatters.js';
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

  server.tool(
    'classroom_question_stats',
    'Mostra estatísticas por questão da sala: total de tentativas e acurácia de cada questão',
    { classroomUuid: z.string().describe('UUID da sala') },
    async ({ classroomUuid }) => {
      try {
        const data = await oracleGet<{ items: Array<{ questionId: string; text: string | null; totalAttempts: number; accuracy: number | null }> }>(
          `/classrooms/${classroomUuid}/analytics/questions`,
        );
        return { content: [{ type: 'text' as const, text: formatQuestionStats(data.items) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar estatísticas de questões: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'trail_progress_detail',
    'Mostra o progresso detalhado de uma trilha: seções, nós concluídos e percentual',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      trailUuid: z.string().describe('UUID da trilha'),
    },
    async ({ classroomUuid, trailUuid }) => {
      try {
        const data = await oracleGet<{
          trailName: string;
          sections: Array<{ sectionName: string; progress: number; nodesCompleted: number; nodesTotal: number }>;
        }>(`/classrooms/${classroomUuid}/analytics/trails/${trailUuid}`);
        return { content: [{ type: 'text' as const, text: formatTrailProgress(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar progresso da trilha: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'classroom_sessions',
    'Mostra o histórico de sessões da sala com datas, duração, questões e acurácia',
    { classroomUuid: z.string().describe('UUID da sala') },
    async ({ classroomUuid }) => {
      try {
        const data = await oracleGet<{ items: Array<{ date: string; duration: number; questions: number; accuracy: number | null }> }>(
          `/classrooms/${classroomUuid}/analytics/sessions`,
        );
        return { content: [{ type: 'text' as const, text: formatSessions(data.items) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar sessões: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'topic_detail',
    'Mostra o detalhe de um tópico com subtópicos, questões e acurácia',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      topicUuid: z.string().describe('UUID do tópico'),
      source: z.enum(['canonical', 'quest']).default('canonical').describe('Fonte: "canonical" (simulados) ou "quest" (trilhas)'),
    },
    async ({ classroomUuid, topicUuid, source }) => {
      try {
        const data = await oracleGet<{
          topicName: string;
          questions: number;
          accuracy: number | null;
          subtopics: Array<{ name: string; questions: number; accuracy: number | null }>;
        }>(`/classrooms/${classroomUuid}/analytics/topics/${topicUuid}?source=${source}`);
        return { content: [{ type: 'text' as const, text: formatTopicDetail(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar detalhe do tópico: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );
}
