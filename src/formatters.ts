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
  kpis: { sessions: number; questions: number; accuracy: number | null; streak: number };
  recommendations: Array<{ contentType: string; note: string | null; status: string; progress: number }>;
  taxonomy: Array<{ topicName: string; accuracy: number | null; questions: number }>;
}): string {
  const name = student.displayName ?? 'Aluno';
  const acc = student.kpis.accuracy !== null ? `${student.kpis.accuracy.toFixed(1)}%` : '—';

  const lines: string[] = [
    `## Perfil de ${name}\n`,
    `| KPI | Valor |`,
    `|-----|-------|`,
    `| Sessões | ${student.kpis.sessions} |`,
    `| Questões | ${student.kpis.questions} |`,
    `| Acurácia | ${acc} |`,
    `| Sequência | ${student.kpis.streak} dias |`,
  ];

  if (student.taxonomy.length > 0) {
    lines.push('', '### Desempenho por tópico', '', '| Tópico | Questões | Acurácia |', '|--------|----------|----------|');
    for (const t of student.taxonomy) {
      const tAcc = t.accuracy !== null ? `${t.accuracy.toFixed(1)}%` : '—';
      lines.push(`| ${t.topicName} | ${t.questions} | ${tAcc} |`);
    }
  }

  if (student.recommendations.length > 0) {
    lines.push('', '### Recomendações', '', '| Tipo | Nota | Status | Progresso |', '|------|------|--------|-----------|');
    for (const r of student.recommendations) {
      const type = r.contentType === 'simulation' ? 'Simulado' : r.contentType === 'quest_trail' ? 'Trilha' : r.contentType;
      lines.push(`| ${type} | ${r.note ?? '—'} | ${r.status} | ${r.progress}% |`);
    }
  }

  return lines.join('\n');
}

export function formatMemberDetail(member: {
  displayName: string | null;
  sessions: number;
  questions: number;
  accuracy: number | null;
  sessionHistory: Array<{ date: string; duration: number; questions: number; accuracy: number | null }>;
}): string {
  const name = member.displayName ?? 'Aluno';
  const acc = member.accuracy !== null ? `${member.accuracy.toFixed(1)}%` : '—';

  const lines: string[] = [
    `## Detalhe de ${name}\n`,
    `| Métrica | Valor |`,
    `|---------|-------|`,
    `| Sessões | ${member.sessions} |`,
    `| Questões | ${member.questions} |`,
    `| Acurácia | ${acc} |`,
  ];

  if (member.sessionHistory.length > 0) {
    lines.push('', '### Histórico de sessões', '', '| Data | Duração (min) | Questões | Acurácia |', '|------|--------------|----------|----------|');
    for (const s of member.sessionHistory) {
      const date = new Date(s.date).toLocaleDateString('pt-BR');
      const sAcc = s.accuracy !== null ? `${s.accuracy.toFixed(0)}%` : '—';
      lines.push(`| ${date} | ${s.duration} | ${s.questions} | ${sAcc} |`);
    }
  }

  return lines.join('\n');
}

export function formatQuestionStats(questions: Array<{
  questionId: string;
  text: string | null;
  totalAttempts: number;
  accuracy: number | null;
}>): string {
  if (questions.length === 0) return 'Nenhuma estatística de questão disponível.';

  const header = `## Estatísticas por questão (${questions.length})\n\n| Questão | Tentativas | Acurácia |\n|---------|-----------|----------|`;

  const rows = questions.map((q) => {
    const label = q.text ? q.text.slice(0, 60) : q.questionId;
    const acc = q.accuracy !== null ? `${q.accuracy.toFixed(1)}%` : '—';
    return `| ${label} | ${q.totalAttempts} | ${acc} |`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function formatTrailProgress(trail: {
  trailName: string;
  sections: Array<{
    sectionName: string;
    progress: number;
    nodesCompleted: number;
    nodesTotal: number;
  }>;
}): string {
  const lines: string[] = [
    `## Trilha: ${trail.trailName}\n`,
    `| Seção | Progresso | Nós concluídos |`,
    `|-------|-----------|----------------|`,
  ];

  for (const s of trail.sections) {
    lines.push(`| ${s.sectionName} | ${s.progress}% | ${s.nodesCompleted}/${s.nodesTotal} |`);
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
  members: Array<{ displayName: string | null; status: string; progress: number; accuracy: number | null }>;
}): string {
  const type = rec.contentType === 'simulation' ? 'Simulado' : rec.contentType === 'quest_trail' ? 'Trilha' : rec.contentType;
  const date = new Date(rec.createdAt).toLocaleDateString('pt-BR');

  const lines: string[] = [
    `## Recomendação: ${type}${rec.note ? ` — ${rec.note}` : ''}\n`,
    `Criada em: ${date}\n`,
    `| Aluno | Status | Progresso | Acurácia |`,
    `|-------|--------|-----------|----------|`,
  ];

  for (const m of rec.members) {
    const name = m.displayName ?? 'Aluno';
    const statusIcon = m.status === 'completed' ? '✅' : m.status === 'in_progress' ? '🔄' : '❌';
    const acc = m.accuracy !== null ? `${m.accuracy.toFixed(0)}%` : '—';
    lines.push(`| ${name} | ${statusIcon} ${m.status} | ${m.progress}% | ${acc} |`);
  }

  return lines.join('\n');
}

export function formatSessions(sessions: Array<{
  date: string;
  duration: number;
  questions: number;
  accuracy: number | null;
}>): string {
  if (sessions.length === 0) return 'Nenhuma sessão registrada nesta sala.';

  const header = `## Sessões da sala (${sessions.length})\n\n| Data | Duração (min) | Questões | Acurácia |\n|------|--------------|----------|----------|`;

  const rows = sessions.map((s) => {
    const date = new Date(s.date).toLocaleDateString('pt-BR');
    const acc = s.accuracy !== null ? `${s.accuracy.toFixed(0)}%` : '—';
    return `| ${date} | ${s.duration} | ${s.questions} | ${acc} |`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function formatTopicDetail(topic: {
  topicName: string;
  questions: number;
  accuracy: number | null;
  subtopics: Array<{ name: string; questions: number; accuracy: number | null }>;
}): string {
  const acc = topic.accuracy !== null ? `${topic.accuracy.toFixed(1)}%` : '—';
  const lines: string[] = [
    `## Tópico: ${topic.topicName}\n`,
    `- **Questões:** ${topic.questions}`,
    `- **Acurácia:** ${acc}\n`,
  ];

  if (topic.subtopics.length > 0) {
    lines.push('### Subtópicos\n', '| Subtópico | Questões | Acurácia |', '|-----------|----------|----------|');
    for (const st of topic.subtopics) {
      const stAcc = st.accuracy !== null ? `${st.accuracy.toFixed(1)}%` : '—';
      lines.push(`| ${st.name} | ${st.questions} | ${stAcc} |`);
    }
  }

  return lines.join('\n');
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
