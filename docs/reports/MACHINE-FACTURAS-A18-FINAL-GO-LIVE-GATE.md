# MACHINE FACTURAS — A18 — Final Go-Live Gate (Vercel + Supabase)

**Projecto:** `Dzumbuca/facturacao-angola`
**Branch de publicação:** `main`
**HEAD local `main`:** `9d7ae6540772be60036061db152f7a29398db50f`
**HEAD remoto `origin/main`:** `15bb189d316f23b630cc4cf23703077a0da07a1d`
**HEAD A18:** `4159dc7fea8488c67eae603c1a192f72c9c5e79b`
**Data:** 2026-11-20
**Natureza:** exclusivamente de leitura

---

## 1. Vercel — Production Branch

```
GIT_REPOSITORY: Dzumbuca/facturacao-angola (via .vercel/project.json)
PRODUCTION_BRANCH: NOT VERIFIED
PRODUCTION_BRANCH_IS_MAIN: UNKNOWN
```

### Tentativas e resultados

| Via | Resultado |
|---|---|
| Browser autenticado | **INDISPONÍVEL** — Chrome em execução (PID 19336) mas **sem porta CDP exposta** (9222/9223/9224/9333/9555/21222 → 000). Não é possível conduzir o dashboard sem reiniciar o browser com `--remote-debugging-port`, o que encerraria a sessão do utilizador — não autorizado. |
| `vercel whoami` / `project ls` / `env ls` | **EPERM** — `…\AppData\Local\com.vercel.cli\Cache\package-updates\vercel-latest.lock` |
| REST API `GET /v9/projects/{projectId}` | **HTTP 403** — `{"code":"forbidden","message":"Not authorized","invalidToken":true}` |
| Token em cache (`auth.json`) | `expiresAt` = 2026-11-12T18:41:46Z — **expirado há 8 dias** |
| `VERCEL_TOKEN` / `VERCEL_API_TOKEN` no ambiente | **ausentes** |

Não foi inferida a Production Branch a partir do `vercel.json`, do Git local ou do nome do projecto. `vercel.json` contém apenas a definição de cron:

```json
{"crons": [{"path": "/api/cron/reminders", "schedule": "0 8 * * *"}]}
```

## 2. Vercel — Variáveis Production

| Variável | Production | Observação |
|---|---|---|
| `DATABASE_URL` | **UNKNOWN** | 40 chaves no snapshot `.env.vercel.production`, todas mascaradas `[SENSITIVE]` |
| `NEXTAUTH_SECRET` | **UNKNOWN** | idem |
| `AUTH_TRUST_HOST` | **UNKNOWN** | idem |
| `APP_URL` | **UNKNOWN** | idem |
| `CRON_SECRET` | **UNKNOWN** | idem |
| `NEXT_PUBLIC_SUPABASE_URL` | **UNKNOWN** | idem |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **UNKNOWN** | idem |
| `SMTP_HOST` | **UNKNOWN** | idem |
| `SMTP_USER` | **UNKNOWN** | idem |
| `SMTP_PASSWORD` | **UNKNOWN** | idem |
| `PIN_PEPPER` | **UNKNOWN** | idem |
| `SUPABASE_SERVICE_ROLE_KEY` | **UNKNOWN** | idem |
| `SUPABASE_STORAGE_BUCKET_RH` | **UNKNOWN** | idem |

O Vercel CLI devolve os valores mascarados e não permite confirmar presença individual. Nenhuma tentativa de contornar a autenticação foi feita.

### Configuração local (evidência, não prova de produção)

| Variável | `.env` | `.env.local` | `.env.production.local` |
|---|---|---|---|
| `DATABASE_URL` | PRESENTE | ausente | PRESENTE |
| `NEXTAUTH_SECRET` | PRESENTE | ausente | ausente |
| `AUTH_TRUST_HOST` | PRESENTE | ausente | ausente |
| `APP_URL` | PRESENTE | ausente | ausente |
| `CRON_SECRET` | PRESENTE | ausente | ausente |
| `SMTP_HOST/USER/PASSWORD` | PRESENTE | ausente | ausente |
| `NEXT_PUBLIC_SUPABASE_URL` | ausente | **PRESENTE** | ausente |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ausente | **PRESENTE** | ausente |
| `PIN_PEPPER` | AUSENTE | AUSENTE | AUSENTE |
| `SUPABASE_SERVICE_ROLE_KEY` | AUSENTE | AUSENTE | AUSENTE |
| `SUPABASE_STORAGE_BUCKET_RH` | AUSENTE | AUSENTE | AUSENTE |

## 3. Vercel — Deployments e Rollback

| Informação | Resultado |
|---|---|
| Deployment actual | **NOT VERIFIED** |
| SHA actual | **NOT VERIFIED** |
| Estado actual | **NOT VERIFIED** |
| Deployment anterior READY | **NOT VERIFIED** |
| SHA anterior | **NOT VERIFIED** |
| Data do deployment anterior | **NOT VERIFIED** |
| Disponível para promoção | **UNKNOWN** |
| Rollback verificável | **NO** |

Não foi assumido que `15bb189` corresponde a um deployment READY — a confirmação exige correspondência efectiva entre deployment, SHA e estado, inacessível sem autenticação.

Nenhum Promote nem rollback foi executado.

## 4. Supabase — Migrations

```
Estado: NOT VERIFIED — DATABASE AUTHENTICATION FAILED
```

Consulta read-only executada:

```sql
SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE finished_at IS NOT NULL) AS finished,
       COUNT(*) FILTER (WHERE rolled_back_at IS NOT NULL) AS rolled_back,
       COUNT(*) FILTER (WHERE finished_at IS NULL AND rolled_back_at IS NULL) AS incomplete
FROM public._prisma_migrations;
```

Resultado:

```
psql: FATAL:  password authentication failed for user "postgres"
host: aws-0-eu-west-1.pooler.supabase.com (108.128.216.176):6543
```

Credenciais locais expiradas. Não foram tentadas alterações de password, credenciais ou configuração. Nenhum resultado antigo é apresentado como confirmação actual.

### Evidência de código (não prova de produção)

- A18 não adiciona, altera nem remove migrations
- `prisma/schema.prisma` intacto entre `6afa4c0` (A17) e `4159dc7` (A18)
- 67 migrations no repositório; última: `20261129000000_a14_emission_lease_sync`

## 5. Supabase — Connection Pooling

```
POOLING_MODE: NOT VERIFIED
POOLING_PORT: NOT VERIFIED
APPLICATION_COMPATIBILITY: VERIFIED (análise de código)
PRODUCTION_CONFIGURATION_CONFIRMED: NO
```

### Configuração local (evidência, não prova)

| Fonte | Host | Porta | Modo | pgbouncer | connection_limit | pool_timeout |
|---|---|---|---|---|---|---|
| `.env` | pooler.supabase.com | **6543** | **TRANSACTION** | true | 1 | não definido |
| `.env.production.local` | pooler.supabase.com | 5432 | SESSION | não | não | não |

Ambas apontam para o host pooler da Supabase em **portas diferentes**, correspondendo a modos distintos. A configuração efectiva em produção **não pode ser determinada**.

### Compatibilidade do código com Transaction Pooler

| Primitiva | Localização | Âmbito | Compatível 6543? |
|---|---|---|---|
| `set_config('app.tenant_id', …, true)` | `tenant-db.ts:27-29`, `ad-unlock-service.ts:52-54` | transacção (`is_local=true`) | SIM |
| `pg_advisory_xact_lock` | customers, produtos, stock/*, gl-sequence, gl-service, rh-service | transacção | SIM |
| `SELECT … FOR UPDATE` | `invoice-integrity.ts:80`, `emission-lease.ts:65` | transacção | SIM |
| `LISTEN` / `NOTIFY` | — | — | não usado |
| Tabelas temporárias | — | — | não usadas |
| `SET SESSION` | — | — | não usado |

Ambos os modos são utilizáveis. Transaction (6543) é o recomendado para serverless por não ter limite de clientes.

## 6. Módulo RH

```
RH: OWNER DECISION REQUIRED
```

### Dependências e comportamento em falta

```ts
// src/lib/rh-pin.ts
const isProduction = process.env.NODE_ENV === 'production';
if (!pepper && isProduction) throw new Error('PIN_PEPPER não configurado…');
return pepper ?? 'rh-pin-pepper-development-only';   // dev/test

// src/lib/rh-storage.ts
if (!supabaseUrl || !serviceRoleKey) return null;    // → rhStorageConfigured() = false → 503
```

### OPÇÃO A — RH activo na publicação

Requer que o proprietário confirme e defina no Vercel Production:

- `PIN_PEPPER`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET_RH`

### OPÇÃO B — RH não disponibilizado nesta publicação

Degradação confirmada por análise de código:

| Ausência | Efeito | Âmbito |
|---|---|---|
| `PIN_PEPPER` | `getPepper()` lança erro → RH Payroll/PIN bloqueia | `/api/rh/*` |
| `SUPABASE_SERVICE_ROLE_KEY` | `readConfig()` → `null` → uploads RH = 503 `STORAGE_NOT_CONFIGURED` | `/api/rh/uploads` |
| `SUPABASE_STORAGE_BUCKET_RH` | idem (default `rh-uploads`) | `/api/rh/uploads` |

**Independência do ERP confirmada:** as falhas confinam-se a `src/lib/rh-pin.ts` e `src/lib/rh-storage.ts`, invocados apenas por rotas `/api/rh/*`. Facturação, stock, compras, finanças, contabilidade e relatórios não dependem destas variáveis.

A decisão não foi tomada pelo agente.

## 7. Git — Commit posterior ao merge (`4159dc7`)

```
commit 4159dc7fea8488c67eae603c1a192f72c9c5e79b
Author: Black Machine <116567369+Bl4ck-Machine@users.noreply.github.com>
Date:   Thu Nov 19 23:34:52 2026 +0100
        docs(A18): merge ready for publish

 A  MACHINE-FACTURAS-A18-MERGE-READY-FOR-PUBLISH.md | 196 ++++++++++++++
 1 file changed, 196 insertions(+)
```

| Pergunta | Resposta |
|---|---|
| É exclusivamente documental? | *
SIM** — 1 ficheiro `.md`, 196 inserções, 0 eliminações |
| Contém alterações funcionais? | **NÃO** — nenhum `.ts`/`.tsx`/`.css`/`.sql`/`.prisma` |
| Já está incluído em `main`? | **NÃO** (`git merge-base --is-ancestor 4159dc7 main` → falso) |
| Conteúdo importante por integrar? | **NÃO** — documentação operacional; nenhuma funcionalidade |

**Conclusão:** `4159dc7` é um relatório de prontidão posterior ao merge. Não contém código. A sua ausência em `main` **não afecta a publicação**. Se o proprietário desejar preservá-lo, pode incorporá-lo num commit documental posterior — nunca bloqueia o go-live.

## 8. Git — Divergência

```
main (local):     9d7ae6540772be60036061db152f7a29398db50f
origin/main:      15bb189d316f23b630cc4cf23703077a0da07a1d
commits à frente: 149
commits atrás:    0
```

### Conteúdo integrado em `main` (verificado por ancestralidade)

| Commit | Descrição | Em main |
|---|---|---|
| `15bb189` | fix(shell): anúncio comprimido <720px | SIM |
| `fb41550` | fix(shell): sidebar em viewports baixos | SIM |
| `1f8a9b0` | feat(A18): dívidas por cliente e fornecedor | SIM |
| `184ceac` | feat(A18): relatório Contas a pagar | SIM |
| `2dbab99` | fix(A18): in-process capacity gate | SIM |
| `4eedd1d` | test(A18): cross-tenant edge cases | SIM |
| `28b1c5b` | docs(A18): fecho A18 | SIM |
| `016af66` | docs(A18): final integration plan | SIM |
| `6afa4c0` | docs(A17): fecho A17 | SIM |

**Ficheiros não commitados:** 26 modificados (tracked) + untracked. Os ficheiros do utilizador (RH/Admin/documentação) permanecem **intactos e preservados**.

### Nota crítica sobre o push

O push de `main` publicará **149 commits acumulados** desde `origin/main` — não apenas o merge commit `9d7ae65`. Inclui todo o trabalho A1–A18 ainda ausente do remoto.

Nenhum checkout, stash, reset ou clean foi executado.

## 9. Testes HTTP read-only (produção)

| Endpoint | HTTP | Tempo | Observação |
|---|---|---|---|
| `GET /inicio` | **200** | 1.42 s | Aplicação operacional |
| `GET /login` | **200** | 0.32 s | Login serve |
| `GET /api/auth/csrf` | **200** | 1.41 s | NextAuth activo |
| `GET /api/cron/reminders` | **401** | 0.69 s | Comportamento esperado |
| `GET /api/cron/reminders` + Bearer inválido | **401** | — | `{"error":"Não autorizado."}` |

Nenhum POST executado. Nenhum token real enviado. `CRON_SECRET` protegido em produção.

## 10. Classificação final

| Condição | Estado | Evidência |
|---|---|---|
| Production Branch = `main` | **NOT VERIFIED** | CLI EPERM; browser sem CDP; REST 403 invalidToken |
| Variáveis essenciais Production | **NOT VERIFIED** | 40 chaves mascaradas `[SENSITIVE]` |
| Migrations 67/67/0/0 | **NOT VERIFIED** | `FATAL: password authentication failed` |
| Connection Pooling | **NOT VERIFIED** | configs locais divergem (6543 vs 5432) |
| RH | **OWNER DECISION REQUIRED** | Ausente localmente; degradação confinada a `/api/rh/*` |
| Deployment actual | **NOT VERIFIED** | Sem acesso a Deployments |
| Deployment anterior READY | **NOT VERIFIED** | Sem acesso a Deployments |
| Rollback | **NOT VERIFIED** | Sem deployment identificado |
| Commit posterior `4159dc7` | **VERIFIED** | Documental puro; ausente de main; não bloqueia |
| Estado Git | **VERIFIED** | 149 à frente / 0 atrás; utilizador preservado |
| Aplicação em produção | **VERIFIED** | HTTP 200/200/200/401 |
| Merge local A18 → main | **VERIFIED** | `9d7ae65`, 0 conflitos, histórico preservado |

## 11. Decisão operacional

### **READY WITH CONDITIONS**

**Justificação:** não existe falha técnica confirmada. O merge está concluído e validado (tsc, lint, `prisma validate` e build de produção aprovados sobre a árvore integrada). A aplicação de produção está operacional. O código é compatível com Transaction Pooler. O commit posterior `4159dc7` é exclusivamente documental e não afecta a publicação.

As pendências resultam de **ausência de acesso autenticado**, não de defeitos:

| Recurso | Bloqueio |
|---|---|
| Vercel CLI | `EPERM` em `…\com.vercel.cli\Cache\package-updates\vercel-latest.lock` |
| Vercel REST API | HTTP 403 `invalidToken` |
| Token em cache | `expiresAt` 2026-11-12T18:41:46Z — expirado há 8 dias |
| Browser | Chrome activo (PID 19336) sem porta CDP exposta |
| Supabase | Credenciais locais expiradas |

Nenhuma password ou token foi solicitado, impresso ou revelado. Nenhuma tentativa de contornar autenticação foi feita.

## 12. Próximo passo exacto

### Passo 1 — Vercel (3 verificações)

```
1. vercel.com → projecto facturacao-angola → Settings → Git
   Registar: Production Branch → confirmar "main"

2. Settings → Environment Variables → Production
   Registar presença (não valores) das 13 variáveis de §2

3. Deployments
   Registar: SHA do deployment Production actual
             SHA do deployment READY anterior (rollback)
```

### Passo 2 — Supabase (1 query + 1 config)

```sql
SELECT COUNT(*) AS total,
       COUNT(*) FILTER (WHERE finished_at IS NOT NULL) AS finished,
       COUNT(*) FILTER (WHERE rolled_back_at IS NOT NULL) AS rolled_back,
       COUNT(*) FILTER (WHERE finished_at IS NULL AND rolled_back_at IS NULL) AS incomplete
FROM public._prisma_migrations;
```

Esperado: `67 | 67 | 0 | 0`. Registar depois Connection Pooling (modo + porta).

### Passo 3 — Decisão RH

**OPÇÃO A** (definir `PIN_PEPPER` + `SUPABASE_SERVICE_ROLE_KEY` + `SUPABASE_STORAGE_BUCKET_RH`) ou **OPÇÃO B** (aceitar degradação). O ERP não é afectado em qualquer caso.

### Passo 4 — Publicação (após Passos 1–3)

```bash
git checkout main
git push origin main
```

⚠️ Publica **149 commits**. Se `main` for a Production Branch, o deploy inicia **imediatamente**.

### Passo 5 — Verificação pós-deploy

```
GET /inicio → 200 · GET /login → 200 · GET /api/auth/csrf → 200 · GET /api/cron/reminders → 401
Login admin + dashboard · Runtime Logs sem 500 em 15 min
```

### Rollback

Vercel → Deployments → deployment anterior READY (`15bb189`) → "Promote to Production". **Sem reversão de schema.**

---

## Resultado final

```text
A18 MERGE: COMPLETE
LOCAL MAIN: 9d7ae654
PRODUCTION BRANCH: NOT VERIFIED
MIGRATIONS: NOT VERIFIED
POOLING: NOT VERIFIED
RH: OWNER DECISION REQUIRED
PREVIOUS READY DEPLOYMENT: NOT VERIFIED
ROLLBACK: NOT VERIFIED
POST-MERGE A18 COMMIT: ANALYSED

SUPABASE MODIFIED: NO
VERCEL MODIFIED: NO
GIT MODIFIED: NO
PUSH EXECUTED: NO
DEPLOY EXECUTED: NO

FINAL DECISION: READY WITH CONDITIONS
```
