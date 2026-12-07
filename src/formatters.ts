/**
 * Formata dados da Oracle API em markdown legível para LLMs.
 */

/** Safe date formatting — handles null, undefined, invalid dates */
function fmtDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR');
}

/** Safe number formatting with decimals — handles null, undefined, NaN */
function fmtPct(value: number | null | undefined, decimals = 1): string {
  if (value == null || isNaN(value)) return '—';
  return `${value.toFixed(decimals)}%`;
}

/** Safe number — handles null, undefined */
function fmtNum(value: number | null | undefined, fallback = '—'): string {
  if (value == null || isNaN(value)) return fallback;
  return String(value);
}

/** Safe duration in minutes — filters out absurd values (>24h = likely not finalized) */
function fmtDuration(minutes: number | null | undefined): string {
  if (minutes == null || isNaN(minutes)) return '—';
  if (minutes > 1440) return '—'; // >24h = session not finalized
  return String(Math.round(minutes));
}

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
  activeMembers?: number;
  totalSessions?: number;
  totalQuestions?: number;
  accuracy?: number | null;
  completionRate?: number | null;
}): string {
  return [
    '## Resumo da sala\n',
    `| Métrica | Valor |`,
    `|---------|-------|`,
    `| Alunos ativos | ${fmtNum(overview.activeMembers, '0')} |`,
    `| Sessões completadas | ${fmtNum(overview.totalSessions, '0')} |`,
    `| Questões respondidas | ${fmtNum(overview.totalQuestions, '0')} |`,
    `| Acurácia média | ${fmtPct(overview.accuracy)} |`,
    `| Taxa de conclusão | ${fmtPct(overview.completionRate, 0)} |`,
  ].join('\n');
}

export function formatMembers(members: Array<{
  userUuid: string;
  displayName: string | null;
  sessions?: number;
  questions?: number;
  accuracy?: number | null;
  lastActive?: string | null;
}>): string {
  if (members.length === 0) return 'Nenhum membro ativo na sala.';

  const header = `## Desempenho por aluno (${members.length})\n\n| Aluno | Sessões | Questões | Acurácia | Última atividade |\n|-------|---------|----------|----------|-----------------|`;

  const rows = members.map((m) => {
    const name = m.displayName ?? 'Aluno';
    return `| ${name} | ${fmtNum(m.sessions, '0')} | ${fmtNum(m.questions, '0')} | ${fmtPct(m.accuracy, 0)} | ${fmtDate(m.lastActive)} |`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function formatTopics(topics: Array<{
  topicName: string;
  questions?: number;
  correct?: number;
  accuracy?: number | null;
  studentCount?: number;
}>): string {
  if (topics.length === 0) return 'Nenhum dado de tópico disponível.';

  const header = `## Acurácia por tópico (${topics.length})\n\n| Tópico | Questões | Acertos | Acurácia | Alunos |\n|--------|----------|---------|----------|--------|`;

  const rows = topics.map((t) => {
    return `| ${t.topicName} | ${fmtNum(t.questions, '0')} | ${fmtNum(t.correct, '0')} | ${fmtPct(t.accuracy)} | ${fmtNum(t.studentCount, '0')} |`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function formatProfile(profile: {
  email: string;
  name: string | null;
  roles: Array<{ role: string; scope?: string }>;
  permissions: string[];
}): string {
  const name = profile.name ?? 'Sem nome';
  const roles = profile.roles.length > 0
    ? profile.roles.map((r) => `${r.role}${r.scope ? ` (${r.scope})` : ''}`).join(', ')
    : 'Nenhum papel atribuído';
  const perms = profile.permissions.length > 0
    ? profile.permissions.join(', ')
    : 'Nenhuma permissão';

  return [
    '## Meu perfil\n',
    `| Campo | Valor |`,
    `|-------|-------|`,
    `| Nome | ${name} |`,
    `| Email | ${profile.email} |`,
    `| Papéis | ${roles} |`,
    `| Permissões | ${perms} |`,
  ].join('\n');
}

export function formatStudentProfile(student: {
  displayName: string | null;
  email: string | null;
  kpis: { sessions?: number; questions?: number; accuracy?: number | null; streak?: number };
  recommendations: Array<{ contentType: string; note: string | null; status: string; progress?: number }>;
  taxonomy: Array<{ topicName: string; accuracy?: number | null; questions?: number }>;
}): string {
  const name = student.displayName ?? 'Aluno';

  const lines: string[] = [
    `## Perfil de ${name}\n`,
    `| KPI | Valor |`,
    `|-----|-------|`,
    `| Sessões | ${fmtNum(student.kpis.sessions, '0')} |`,
    `| Questões | ${fmtNum(student.kpis.questions, '0')} |`,
    `| Acurácia | ${fmtPct(student.kpis.accuracy)} |`,
    `| Sequência | ${fmtNum(student.kpis.streak, '0')} dias |`,
  ];

  if (student.taxonomy.length > 0) {
    lines.push('', '### Desempenho por tópico', '', '| Tópico | Questões | Acurácia |', '|--------|----------|----------|');
    for (const t of student.taxonomy) {
      lines.push(`| ${t.topicName} | ${fmtNum(t.questions, '0')} | ${fmtPct(t.accuracy)} |`);
    }
  }

  if (student.recommendations.length > 0) {
    lines.push('', '### Recomendações', '', '| Tipo | Nota | Status | Progresso |', '|------|------|--------|-----------|');
    for (const r of student.recommendations) {
      const type = r.contentType === 'simulation' ? 'Simulado' : r.contentType === 'quest_trail' ? 'Trilha' : r.contentType;
      lines.push(`| ${type} | ${r.note ?? '—'} | ${r.status} | ${fmtNum(r.progress, '0')}% |`);
    }
  }

  return lines.join('\n');
}

export function formatMemberDetail(member: {
  displayName: string | null;
  sessions?: number;
  questions?: number;
  accuracy?: number | null;
  sessionHistory: Array<{ date: string; duration?: number; questions?: number; accuracy?: number | null }>;
}): string {
  const name = member.displayName ?? 'Aluno';

  const lines: string[] = [
    `## Detalhe de ${name}\n`,
    `| Métrica | Valor |`,
    `|---------|-------|`,
    `| Sessões | ${fmtNum(member.sessions, '0')} |`,
    `| Questões | ${fmtNum(member.questions, '0')} |`,
    `| Acurácia | ${fmtPct(member.accuracy)} |`,
  ];

  if (member.sessionHistory.length > 0) {
    lines.push('', '### Histórico de sessões', '', '| Data | Duração (min) | Questões | Acurácia |', '|------|--------------|----------|----------|');
    for (const s of member.sessionHistory) {
      lines.push(`| ${fmtDate(s.date)} | ${fmtDuration(s.duration)} | ${fmtNum(s.questions, '0')} | ${fmtPct(s.accuracy, 0)} |`);
    }
  }

  return lines.join('\n');
}

export function formatQuestionStats(questions: Array<{
  questionId: string;
  text?: string | null;
  totalAttempts?: number;
  accuracy?: number | null;
}>): string {
  if (questions.length === 0) return 'Nenhuma estatística de questão disponível.';

  const header = `## Estatísticas por questão (${questions.length})\n\n| Questão | Tentativas | Acurácia |\n|---------|-----------|----------|`;

  const rows = questions.map((q) => {
    const label = q.text ? q.text.slice(0, 60) : q.questionId;
    return `| ${label} | ${fmtNum(q.totalAttempts, '0')} | ${fmtPct(q.accuracy)} |`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function formatTrailProgress(trail: {
  trailName: string;
  sections: Array<{
    sectionName: string;
    progress?: number;
    nodesCompleted?: number;
    nodesTotal?: number;
  }>;
}): string {
  const lines: string[] = [
    `## Trilha: ${trail.trailName}\n`,
    `| Seção | Progresso | Nós concluídos |`,
    `|-------|-----------|----------------|`,
  ];

  for (const s of trail.sections) {
    lines.push(`| ${s.sectionName} | ${fmtNum(s.progress, '0')}% | ${fmtNum(s.nodesCompleted, '0')}/${fmtNum(s.nodesTotal, '0')} |`);
  }

  return lines.join('\n');
}

export function formatRecommendationOptions(options: {
  trails: Array<{ uuid: string; name: string }>;
  sections: Array<{ uuid: string; name: string; trailName: string }>;
  topics: Array<{ uuid: string; name: string }>;
  nodes: Array<{ uuid: string; name: string; sectionName: string }>;
}): string {
  const lines: string[] = ['## Opções de recomendação\n'];

  if (options.trails.length > 0) {
    lines.push('### Trilhas');
    for (const t of options.trails) lines.push(`- **${t.name}** (uuid: \`${t.uuid}\`)`);
    lines.push('');
  }

  if (options.sections.length > 0) {
    lines.push('### Seções');
    for (const s of options.sections) lines.push(`- **${s.name}** — ${s.trailName} (uuid: \`${s.uuid}\`)`);
    lines.push('');
  }

  if (options.topics.length > 0) {
    lines.push('### Tópicos');
    for (const t of options.topics) lines.push(`- **${t.name}** (uuid: \`${t.uuid}\`)`);
    lines.push('');
  }

  if (options.nodes.length > 0) {
    lines.push('### Nós (miniaulas)');
    for (const n of options.nodes) lines.push(`- **${n.name}** — ${n.sectionName} (uuid: \`${n.uuid}\`)`);
    lines.push('');
  }

  if (lines.length === 1) return 'Nenhuma opção de recomendação disponível para este filtro.';

  return lines.join('\n');
}

export function formatRecommendationProgress(rec: {
  contentType: string;
  note: string | null;
  createdAt: string;
  members: Array<{ displayName: string | null; status: string; progress?: number; accuracy?: number | null }>;
}): string {
  const type = rec.contentType === 'simulation' ? 'Simulado' : rec.contentType === 'quest_trail' ? 'Trilha' : rec.contentType;

  const lines: string[] = [
    `## Recomendação: ${type}${rec.note ? ` — ${rec.note}` : ''}\n`,
    `Criada em: ${fmtDate(rec.createdAt)}\n`,
    `| Aluno | Status | Progresso | Acurácia |`,
    `|-------|--------|-----------|----------|`,
  ];

  for (const m of rec.members) {
    const name = m.displayName ?? 'Aluno';
    const statusIcon = m.status === 'completed' ? '✅' : m.status === 'in_progress' ? '🔄' : '❌';
    lines.push(`| ${name} | ${statusIcon} ${m.status} | ${fmtNum(m.progress, '0')}% | ${fmtPct(m.accuracy, 0)} |`);
  }

  return lines.join('\n');
}

export function formatSessions(sessions: Array<{
  date?: string;
  duration?: number;
  questions?: number;
  accuracy?: number | null;
}>): string {
  if (sessions.length === 0) return 'Nenhuma sessão registrada nesta sala.';

  const header = `## Sessões da sala (${sessions.length})\n\n| Data | Duração (min) | Questões | Acurácia |\n|------|--------------|----------|----------|`;

  const rows = sessions.map((s) => {
    return `| ${fmtDate(s.date)} | ${fmtDuration(s.duration)} | ${fmtNum(s.questions, '0')} | ${fmtPct(s.accuracy, 0)} |`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function formatTopicDetail(topic: {
  topicName: string;
  questions?: number;
  accuracy?: number | null;
  subtopics: Array<{ name: string; questions?: number; accuracy?: number | null }>;
}): string {
  const lines: string[] = [
    `## Tópico: ${topic.topicName}\n`,
    `- **Questões:** ${fmtNum(topic.questions, '0')}`,
    `- **Acurácia:** ${fmtPct(topic.accuracy)}\n`,
  ];

  if (topic.subtopics.length > 0) {
    lines.push('### Subtópicos\n', '| Subtópico | Questões | Acurácia |', '|-----------|----------|----------|');
    for (const st of topic.subtopics) {
      lines.push(`| ${st.name} | ${fmtNum(st.questions, '0')} | ${fmtPct(st.accuracy)} |`);
    }
  }

  return lines.join('\n');
}

export function formatMatrix(data: {
  recommendations: Array<{ recommendationUuid: string; contentType: string; note: string | null; createdAt: string }>;
  members: Array<{ memberUuid: string; displayName: string | null; cells: Record<string, { status: string; progress?: number; accuracy?: number | null }> }>;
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
      if (cell.status === 'completed') return `✅ ${fmtNum(cell.progress, '0')}%`;
      return `🔄 ${fmtNum(cell.progress, '0')}%`;
    });
    lines.push(`| ${name} | ${cells.join(' | ')} |`);
  }

  return lines.join('\n');
}
