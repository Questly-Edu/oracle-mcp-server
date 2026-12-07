import { z } from 'zod';
import { oracleGet } from '../api-client.js';
import { formatClassroomList, formatOverview, formatMembers, formatStudentProfile, formatMemberDetail } from '../formatters.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerClassroomTools(server: McpServer) {
  server.tool(
    'list_classrooms',
    'Lista as salas de aula que o usuário tem acesso (já filtradas pelo RBAC). Prefira usar get_context que retorna perfil + salas juntos.',
    {},
    async () => {
      try {
        const data = await oracleGet<{ items: Array<{ uuid: string; name: string; status: string; termLabel?: string; teacher?: { name: string } }> }>('/classrooms');
        return { content: [{ type: 'text' as const, text: formatClassroomList(data.items) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao listar salas: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'classroom_overview',
    'Mostra KPIs de uma sala: alunos ativos, sessões, questões, acurácia e taxa de conclusão. Use o UUID retornado por get_context.',
    { classroomUuid: z.string().describe('UUID da sala (retornado por get_context)') },
    async ({ classroomUuid }) => {
      try {
        const data = await oracleGet<{ activeMembers: number; totalSessions: number; totalQuestions: number; accuracy: number | null; completionRate: number | null }>(
          `/classrooms/${classroomUuid}/analytics/overview`,
        );
        return { content: [{ type: 'text' as const, text: formatOverview(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar overview: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'classroom_members',
    'Mostra o desempenho de cada aluno da sala: sessões, questões, acurácia e última atividade',
    { classroomUuid: z.string().describe('UUID da sala') },
    async ({ classroomUuid }) => {
      try {
        const data = await oracleGet<{ items: Array<{ userUuid: string; displayName: string | null; sessions: number; questions: number; accuracy: number | null; lastActive: string | null }> }>(
          `/classrooms/${classroomUuid}/analytics/members`,
        );
        return { content: [{ type: 'text' as const, text: formatMembers(data.items) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar membros: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'student_profile',
    'Mostra o perfil completo de um aluno: KPIs, recomendações e taxonomia de desempenho',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      memberUuid: z.string().describe('UUID do membro/aluno'),
    },
    async ({ classroomUuid, memberUuid }) => {
      try {
        const data = await oracleGet<{
          displayName: string | null;
          email: string | null;
          kpis: { sessions: number; questions: number; accuracy: number | null; streak: number };
          recommendations: Array<{ contentType: string; note: string | null; status: string; progress: number }>;
          taxonomy: Array<{ topicName: string; accuracy: number | null; questions: number }>;
        }>(`/classrooms/${classroomUuid}/members/${memberUuid}/profile`);
        return { content: [{ type: 'text' as const, text: formatStudentProfile(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar perfil do aluno: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );

  server.tool(
    'member_detail',
    'Mostra o detalhe analítico de um membro: sessões, questões, acurácia e histórico de sessões',
    {
      classroomUuid: z.string().describe('UUID da sala'),
      memberUuid: z.string().describe('UUID do membro/aluno'),
    },
    async ({ classroomUuid, memberUuid }) => {
      try {
        const data = await oracleGet<{
          displayName: string | null;
          sessions: number;
          questions: number;
          accuracy: number | null;
          sessionHistory: Array<{ date: string; duration: number; questions: number; accuracy: number | null }>;
        }>(`/classrooms/${classroomUuid}/analytics/members/${memberUuid}`);
        return { content: [{ type: 'text' as const, text: formatMemberDetail(data) }] };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar detalhe do membro: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );
}
