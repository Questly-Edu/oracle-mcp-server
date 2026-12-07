import { oracleGet } from '../api-client.js';
import { formatProfile, formatClassroomList } from '../formatters.js';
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

  server.tool(
    'get_context',
    `SEMPRE chame esta tool primeiro antes de qualquer outra. Retorna o perfil do usuário (nome, papel, permissões) e a lista de salas que ele tem acesso — tudo em uma única chamada. Os dados retornados já respeitam o RBAC:
- Professor: vê apenas suas próprias salas
- Orientador: vê salas do módulo que coordena
- Gestor: vê todas as salas da instituição
- Admin: vê tudo
Use os UUIDs das salas retornadas para chamar as outras tools.`,
    {},
    async () => {
      try {
        const [profile, classrooms] = await Promise.all([
          oracleGet<{
            email: string;
            name: string | null;
            roles: Array<{ role: string; scope?: string }>;
            permissions: string[];
          }>('/auth/me'),
          oracleGet<{ items: Array<{ uuid: string; name: string; status: string; termLabel?: string; teacher?: { name: string } }> }>('/classrooms'),
        ]);

        const profileText = formatProfile(profile);
        const classroomsText = formatClassroomList(classrooms.items);

        return {
          content: [{
            type: 'text' as const,
            text: `${profileText}\n\n---\n\n${classroomsText}`,
          }],
        };
      } catch (err) {
        return { content: [{ type: 'text' as const, text: `Erro ao buscar contexto: ${err instanceof Error ? err.message : 'desconhecido'}` }], isError: true };
      }
    },
  );
}
