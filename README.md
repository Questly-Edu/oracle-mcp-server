# Questly Oráculo — Plugin para Claude Desktop

Consulte os dados das suas turmas direto no Claude, sem abrir o painel web.

> "Quais alunos não fizeram o simulado?"
> "Como está a acurácia da turma B?"
> "Exporta o progresso da trilha"

---

## Como instalar (5 minutos)

### 1. Instalar o Node.js (se não tiver)

- Acesse [nodejs.org](https://nodejs.org)
- Clique no botão verde (versão LTS)
- Instale normalmente (next, next, finish)
- Pra conferir, abra o Terminal e digite: `node --version`

### 2. Gerar seu token no Oráculo

1. Entre no [Questly Oráculo](https://oracle.questly.com.br)
2. Vá em **Configurações** (ícone de engrenagem na sidebar)
3. Na seção **"Token de API"**, clique em **"Gerar novo token"**
4. Dê um nome (ex: "Claude Desktop") e clique **"Gerar token"**
5. **Copie o token** (começa com `orc_`) — ele só aparece uma vez!

### 3. Instalar o Claude Desktop

- Baixe em [claude.ai/download](https://claude.ai/download)
- Instale e faça login com sua conta Anthropic
- O plano gratuito funciona, mas o Pro tem mais mensagens por dia

### 4. Configurar o plugin

1. No Claude Desktop, vá em **Settings** → **Developer** → **Edit Config**
2. Cole o seguinte (substituindo `SEU_TOKEN_AQUI` pelo token que você copiou):

```json
{
  "mcpServers": {
    "oracle": {
      "command": "npx",
      "args": ["@questly/oracle-mcp"],
      "env": {
        "ORACLE_API_TOKEN": "SEU_TOKEN_AQUI"
      }
    }
  }
}
```

3. **Salve o arquivo** e **reinicie o Claude Desktop** completamente (feche e abra de novo)

### 5. Usar!

Abra um chat novo no Claude Desktop. Você vai ver um ícone de ferramentas (🔧) indicando que o plugin está conectado.

Agora é só perguntar:

- *"Quais são as minhas salas?"*
- *"Como está a turma de Direito Constitucional?"*
- *"Quais alunos estão com acurácia abaixo de 50%?"*
- *"Mostra o progresso de cada aluno nas recomendações"*
- *"Qual tópico tem a pior acurácia na turma B?"*

O Claude vai buscar os dados reais da sua turma e responder.

---

## O que você pode perguntar

| Pergunta | O que retorna |
|----------|--------------|
| "Minhas salas" | Lista de salas com nome, professor, período e status |
| "Resumo da sala X" | KPIs: alunos ativos, sessões, acurácia, taxa de conclusão |
| "Desempenho dos alunos" | Tabela com cada aluno, sessões, acurácia e última atividade |
| "Acurácia por tópico" | Quais tópicos a turma domina e quais precisa reforçar |
| "Quem fez as recomendações" | Tabela aluno × recomendação com ✅ ❌ 🔄 |

Você pode combinar perguntas:
> "Na turma B, quais alunos não completaram o simulado de ontem e qual a acurácia deles em Direitos Fundamentais?"

---

## Segurança

- O token dá acesso **somente** aos mesmos dados que você vê no painel web
- Professores veem só as suas salas; gestores veem o curso inteiro
- O token expira em 90 dias — depois é só gerar um novo
- Você pode revogar o token a qualquer momento em Configurações → Token de API → 🗑️
- Os dados ficam entre você e o Claude — não são compartilhados

---

## Dúvidas frequentes

**O Claude inventa dados?**
Não. O plugin busca dados reais da sua turma no Oráculo. O Claude só formata a resposta — ele não inventa números.

**Precisa pagar algo?**
O plugin é gratuito. Você só precisa de uma conta no Claude (gratuita ou Pro).

**Funciona no celular?**
Por enquanto só no Claude Desktop (computador). Quando o Claude mobile suportar plugins, vai funcionar lá também.

**Meu token parou de funcionar?**
Pode ter expirado (90 dias). Vá em Configurações → Token de API → Gerar novo token.

**Posso ter mais de um token?**
Sim! Gere um pra cada dispositivo (ex: um pro notebook, outro pro desktop).

**Esqueci de copiar o token!**
Gere um novo. O token anterior continua funcionando — você pode revogá-lo depois.

---

## Suporte

Problemas? Fale com a equipe Questly pelo canal de suporte da sua instituição.
