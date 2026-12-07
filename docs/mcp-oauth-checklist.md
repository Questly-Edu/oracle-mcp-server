# MCP OAuth 2.1 — O que falta

**Data:** 04/12/2026

---

## O que ja esta pronto (feito pelo Claude)

- [x] HTTP server com Express + Streamable HTTP transport (`src/http-server.ts`)
- [x] OAuth 2.1 provider completo com bridge Firebase Auth (`src/auth/firebase-oauth-provider.ts`)
- [x] Dynamic Client Registration (Claude se registra automaticamente)
- [x] PKCE (S256) — validacao completa
- [x] JWT access tokens (1h) + refresh tokens (30d) com rotacao
- [x] Pagina de login com Google + email/senha (`public/login.html`)
- [x] Token exchange: Firebase Admin cria custom token → troca por ID token via REST API (`src/auth/firebase-token-exchange.ts`)
- [x] AsyncLocalStorage pra passar identidade do usuario pros tool callbacks (`src/api-client.ts`)
- [x] Bearer auth middleware protegendo o endpoint `/mcp`
- [x] Dockerfile multi-stage pronto pra Cloud Run
- [x] `.env.example` documentado
- [x] Build + type-check passando (zero erros)

---

## O que falta — Mar (infra / config / GCP)

### 1. Firebase API Key

Preciso da **Web API Key** do projeto `questly-oracle-dev` no Firebase Console.

**Onde encontrar:**
Firebase Console → questly-oracle-dev → Project Settings → General → Web API Key

**Pra que serve:** a pagina de login usa pra inicializar o Firebase Auth no browser, e o server usa pra trocar custom token por ID token (REST API do Identity Toolkit).

**Onde colocar:** variavel `FIREBASE_API_KEY` no `.env` do MCP server.

---

### 2. Habilitar Google Sign-In no Firebase

No Firebase Console → questly-oracle-dev → Authentication → Sign-in method:
- Verificar se **Google** esta habilitado como provider
- Se nao estiver: habilitar, colocar o email de suporte

Sem isso o botao "Entrar com Google" da pagina de login nao funciona.

---

### 3. Dominio autorizado no Firebase

No Firebase Console → questly-oracle-dev → Authentication → Settings → Authorized domains:
- Adicionar `mcp.oracle.questly.com.br` (pra producao)
- Adicionar `localhost` (ja deve estar la, pra dev)

Sem isso o Firebase bloqueia o login vindo do dominio do MCP server.

---

### 4. Criar o servico no Cloud Run

No GCP Console ou via `gcloud`:

```bash
# Criar o servico (primeira vez)
gcloud run deploy oracle-mcp-server \
  --source . \
  --region southamerica-east1 \
  --allow-unauthenticated \
  --min-instances 1 \
  --max-instances 5 \
  --memory 256Mi \
  --set-env-vars "MCP_BASE_URL=https://mcp.oracle.questly.com.br,FIREBASE_PROJECT_ID=questly-oracle-dev,FIREBASE_AUTH_DOMAIN=questly-oracle-dev.firebaseapp.com,FIREBASE_API_KEY=<API_KEY>,MCP_JWT_SECRET=<gerar com openssl rand -hex 32>,ORACLE_API_URL=https://api.oracle.questly.com.br"
```

**Ou** configurar via questly-infra (Terraform) se preferir manter o padrao.

Custo estimado: ~$0/mes com min-instances=1 no free tier do Cloud Run.

---

### 5. Dominio customizado

Mapear `mcp.oracle.questly.com.br` pro Cloud Run:
- Cloud Run → oracle-mcp-server → Domain Mappings → Add mapping
- DNS: criar CNAME apontando pra `ghs.googlehosted.com`

---

### 6. Service Account pra token exchange

O MCP server precisa de permissao `iam.serviceAccounts.signBlob` pra criar custom tokens do Firebase Admin. No Cloud Run isso ja vem com a SA padrao, mas precisa verificar:

```bash
# Verificar se a SA do Cloud Run tem as permissoes
gcloud projects get-iam-policy maximal-muse-476821-r5 \
  --filter="bindings.members:serviceAccount:*oracle-mcp*"
```

Se nao tiver, adicionar o role `Firebase Authentication Admin` na SA do Cloud Run.

---

## O que falta — Claude (codigo)

### 7. Teste local end-to-end

Assim que a Mar passar a `FIREBASE_API_KEY`:
- [ ] Configurar `.env` local com as variaveis
- [ ] Rodar `npm run start:http`
- [ ] Testar o fluxo OAuth completo no browser (login → token → dados)
- [ ] Testar com Claude Code apontando pra `http://localhost:3002/mcp`

---

### 8. Ajustes pos-teste

Provavelmente vai precisar de ajustes finos depois do teste:
- [ ] Tratamento de erro na pagina de login (UX)
- [ ] Logs estruturados (pino) em vez de console.log
- [ ] Rate limiting nos endpoints de auth
- [ ] Timeout nas sessoes MCP inativas (cleanup)

---

### 9. GitHub Actions (CI/CD)

- [ ] Workflow de build + push pro Artifact Registry
- [ ] Deploy automatico no Cloud Run via push na branch main
- [ ] Seguir o padrao do questly-oracle (mesmo workflow adaptado)

---

### 10. Documentacao pro professor

- [ ] Atualizar o guia de instalacao (`docs/contracts/mcp-server-installation-guide.md` no questly-oracle)
- [ ] Versao simplificada: so a URL, sem token, sem Node.js

---

## Ordem sugerida

```
Mar: (1) API Key  →  (2) Google Sign-In  →  (3) Dominio autorizado
         ↓
Claude: (7) Teste local
         ↓
Mar: (4) Cloud Run  →  (5) Dominio  →  (6) Service Account
         ↓
Claude: (8) Ajustes  →  (9) CI/CD  →  (10) Docs
```

O bloqueio principal agora eh a **Firebase API Key** — sem ela nao rola testar nada.

---

## Config final do professor

Antes (PAT):
```json
{
  "mcpServers": {
    "oracle": {
      "command": "npx",
      "args": ["@questly/oracle-mcp"],
      "env": {
        "ORACLE_API_TOKEN": "orc_xxxxxxxxxxxxxx"
      }
    }
  }
}
```

Depois (OAuth):
```json
{
  "mcpServers": {
    "oracle": {
      "url": "https://mcp.oracle.questly.com.br/mcp"
    }
  }
}
```

**Uma linha. Zero token. Login social.**
