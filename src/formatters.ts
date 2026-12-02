/**
 * Formata dados da Oracle API em markdown legível para LLMs.
 */

export function formatClassroomList(classrooms: Array<{
  uuid: string;
  name: string;
  status: string;
  termLabel?: string;
  teacher?: { name: string };
}>): string {
  if (classrooms.length === 0) return 'Nenhuma sala encontrada.';

  const lines = classrooms.map((c) => {
    const teacher = c.teacher?.name ?? 'Sem professor';
    const period = c.termLabel ?? '';
    const status = c.status === 'active' ? '🟢 Ativa' : '⚫ Fechada';
    return `- **${c.name}** — ${teacher} · ${period} · ${status} (uuid: \`${c.uuid}\`)`;
  });

  return `## Salas (${classrooms.length})\n\n${lines.join('\n')}`;
}

export function formatOverview(overview: {
  activeMembers: number;
  totalSessions: number;
  totalQuestions: number;
  accuracy: number | null;
  completionRate: number | null;
}): string {
  const acc = overview.accuracy !== null ? `${overview.accuracy.toFixed(1)}%` : 'Sem dados';
  const comp = overview.completionRate !== null ? `${overview.completionRate.toFixed(0)}%` : 'Sem dados';

  return [
    '## Resumo da sala\n',
    `| Métrica | Valor |`,
    `|---------|-------|`,
    `| Alunos ativos | ${overview.activeMembers} |`,
    `| Sessões completadas | ${overview.totalSessions} |`,
    `| Questões respondidas | ${overview.totalQuestions} |`,
    `| Acurácia média | ${acc} |`,
    `| Taxa de conclusão | ${comp} |`,
  ].join('\n');
}

export function formatMembers(members: Array<{
  userUuid: string;
  displayName: string | null;
  sessions: number;
  questions: number;
  accuracy: number | null;
  lastActive: string | null;
}>): string {
  if (members.length === 0) return 'Nenhum membro ativo na sala.';

  const header = `## Desempenho por aluno (${members.length})\n\n| Aluno | Sessões | Questões | Acurácia | Última atividade |\n|-------|---------|----------|----------|-----------------|`;

  const rows = members.map((m) => {
    const name = m.displayName ?? 'Aluno';
    const acc = m.accuracy !== null ? `${m.accuracy.toFixed(0)}%` : '—';
    const last = m.lastActive ? new Date(m.lastActive).toLocaleDateString('pt-BR') : '—';
    return `| ${name} | ${m.sessions} | ${m.questions} | ${acc} | ${last} |`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function formatTopics(topics: Array<{
  topicName: string;
  questions: number;
  correct: number;
  accuracy: number | null;
  studentCount: number;
}>): string {
  if (topics.length === 0) return 'Nenhum dado de tópico disponível.';

  const header = `## Acurácia por tópico (${topics.length})\n\n| Tópico | Questões | Acertos | Acurácia | Alunos |\n|--------|----------|---------|----------|--------|`;

  const rows = topics.map((t) => {
    const acc = t.accuracy !== null ? `${t.accuracy.toFixed(1)}%` : '—';
    return `| ${t.topicName} | ${t.questions} | ${t.correct} | ${acc} | ${t.studentCount} |`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function formatMatrix(data: {
  recommendations: Array<{ recommendationUuid: string; contentType: string; note: string | null; createdAt: string }>;
  members: Array<{ memberUuid: string; displayName: string | null; cells: Record<string, { status: string; progress: number; accuracy: number | null }> }>;
}): string {
  if (data.recommendations.length === 0) return 'Nenhuma recomendação criada nesta sala.';
  if (data.members.length === 0) return 'Nenhum membro ativo para mostrar progresso.';

  const recHeaders = data.recommendations.map((r, i) => {
    const type = r.contentType === 'simulation' ? 'Simulado' : r.contentType === 'quest_trail' ? 'Trilha' : r.contentType;
    const note = r.note ? ` (${r.note.slice(0, 30)})` : '';
    return `Rec ${i + 1}: ${type}${note}`;
  });

  const lines: string[] = [
    `## Progresso por aluno × recomendação\n`,
    `| Aluno | ${recHeaders.join(' | ')} |`,
    `|-------|${recHeaders.map(() => '---').join(' | ')} |`,
  ];

  for (const member of data.members) {
    const name = member.displayName ?? 'Aluno';
    const cells = data.recommendations.map((r) => {
      const cell = member.cells[r.recommendationUuid];
      if (!cell || cell.status === 'not_started') return '❌ 0%';
      if (cell.status === 'completed') return `✅ ${cell.progress}%`;
      return `🔄 ${cell.progress}%`;
    });
    lines.push(`| ${name} | ${cells.join(' | ')} |`);
  }

  return lines.join('\n');
}
