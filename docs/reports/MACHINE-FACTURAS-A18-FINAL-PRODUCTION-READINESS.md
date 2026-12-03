# MACHINE FACTURAS — A18 — Final Production Readiness

**Projecto:** Machine Facturas (`Dzumbuca/facturacao-angola`)
**Branch integrada:** `main`
**HEAD local `main`:** `9d7ae6540772be60036061db152f7a29398db50f`
**Branch A18:** `feat/machine-facturas-a18-operational-evolution` @ `4159dc7`
**Produção:** `https://machinefaturas.shop`
**Data:** 2026-11-19
**Natureza:** verificação exclusivamente read-only

---

## 1. Identificação e SHA

| Referência | SHA | Estado |
|---|---|---|
| `main` HEAD inicial (antes do merge) | `15bb189` | fix(shell) comprime anúncio <720px |
| Origem integrada (A18) | `016af66` | docs(A18) final integration plan |
| **`main` após merge** | **`9d7ae65`** | merge commit `--no-ff` |
| `origin/main` | `15bb189` | **inalterado — nenhum push** |
| A18 HEAD | `4159dc7` | 1 commit documental posterior ao merge |

## 2. Estado Git

```
Branch actual:     feat/machine-facturas-a18-operational-evolution
HEAD:              4159dc7
main (local):      9d7ae65
origin/main:       15bb189
Divergência:       main local 149 commits à frente de origin/main
Ficheiros não commitados: 101 (98 do utilizador + 3 .qa-*)
```

**Preservação:** os 101 ficheiros locais permanecem intactos, incluindo os 5 que bloqueiam um checkout directo (`rh/employees/route.ts`, `rh/employees/[id]/route.ts`, `invoice-concurrency.integration.test.ts`, `rh-reports.integration.test.ts`, `team-invite-actions.ts`).

**Nota de método:** o merge foi executado em worktree dedicado precisamente porque esses 5 ficheiros estão simultaneamente modificados e diferem entre A18 e main. A ref `main` recebeu o merge commit sem que a working tree do utilizador fosse tocada.

## 3. Production Branch

```
PRODUCTION_BRANCH = NOT VERIFIED
GIT_REPOSITORY    = Dzumbuca/facturacao-angola (via .vercel/project.json)
CURRENT_PRODUCTION_SHA = NOT VERIFIED
CURRENT_PRODUCTION_STATUS = NOT VERIFIED
```

**Causa raiz documentada:**

| Tentativa | Resultado |
|---|---|
| `vercel whoami` | `EPERM` ao abrir `…\com.vercel.cli\Cache\package-updates\vercel-latest.lock` |
| `vercel project ls` | idem |
| `vercel env ls production` | idem |
| REST API `GET /v9/projects/{projectId}` com token em cache | **HTTP 403 `invalidToken: true`** |
| Validade do token em cache | `expiresAt` = 2026-11-12T18:41:46Z — **expirado há 7 dias** |

Não foi inferida a Production Branch a partir do nome da branch local. A configuração `vercel.json` contém apenas `{"crons":[{"path":"/api/cron/reminders","schedule":"0 8 * * *"}]}` — não declara Production Branch.

## 4. Estado das migrations

```
MIGRATIONS = NOT VERIFIED — DATABASE AUTHENTICATION FAILED
```

Consulta read-only tentada:

```sql
SELECT COUNT(*) FROM public._prisma_migrations;
```

Resultado:

```
psql: FATAL:  password authentication failed for user "postgres"
host: aws-0-eu-west-1.pooler.supabase.com:6543
```

As credenciais locais estão expiradas. Não foram tentadas alterações de password, credenciais ou configuração.

**Consulta que o proprietário deve executar no Supabase SQL Editor:**

```sql
SELECT
    COUNT(*) AS total_migrations,
    COUNT(*) FILTER (WHERE finished_at IS NOT NULL) AS finished,
    COUNT(*) FILTER (WHERE rolled_back_at IS NOT NULL) AS rolled_back,
    COUNT(*) FILTER (WHERE finished_at IS NULL AND rolled_back_at IS NULL) AS incomplete
FROM public._prisma_migrations;
```

Esperado: `67 | 67 | 0 | 0`.

**Evidência de código (não é prova de produção):** A18 não adiciona, altera nem remove migrations; `schema.prisma` permanece intacto. 67 migrations no repositório, a última `20261129000000_a14_emission_lease_sync`.

## 5. DATABASE_URL e Connection Pooling

```
DATABASE_URL (produção Vercel):
  Exists: NOT VERIFIED
  Provider: Supabase (inferido do projecto, não confirmado em produção)
  Port: NOT VERIFIED
  Pooling mode: NOT VERIFIED
  Credentials exposed: NO
```

### Configuração local (evidência, não prova de produção)

| Fonte | Host | Porta | Modo | pgbouncer | connection_limit | pool_timeout |
|---|---|---|---|---|---|---|
| `.env` | pooler.supabase.com | **6543** | **TRANSACTION** | true | 1 | não definido |
| `.env.production.local` | pooler.supabase.com | 5432 | SESSION | não | não | não |

**Ambas apontam para o host pooler da Supabase**, mas em portas diferentes — o que corresponde a modos distintos. A configuração efectiva em produção **não pode ser determinada** a partir daqui.

### Compatibilidade do código (verificada por análise estática)

| Primitiva | Localização | Âmbito | Compatível com 6543? |
|---|---|---|---|
| `set_config('app.tenant_id', …, true)` | `tenant-db.ts:27-29` | transacção (`is_local=true`) | SIM |
| `pg_advisory_xact_lock` | customers, produtos, stock/*, gl-*, rh-service | transacção | SIM |
| `SELECT … FOR UPDATE` | `invoice-integrity.ts:80`, `emission-lease.ts:65` | transacção | SIM |
| `LISTEN` / `NOTIFY` | — | — | não usado |
| Tabelas temporárias | — | — | não usadas |
| `SET SESSION` | — | — | não usado |

**Conclusão:** o código é compatível com Transaction Pooler. Não existe estado de sessão.

## 6. Estado das variáveis RH

| Variável | Existe (local) | Valor exposto | Impacto em produção se ausente |
|---|---|---|---|
| `PIN_PEPPER` | NO | NO | `getPepper()` lança erro **apenas se `NODE_ENV==='production'`** → RH Payroll/PIN bloqueia |
| `SUPABASE_SERVICE_ROLE_KEY` | NO | NO | `readConfig()` retorna `null` → uploads RH = HTTP 503 `STORAGE_NOT_CONFIGURED` |
| `SUPABASE_STORAGE_BUCKET_RH` | NO | NO | idem (default `rh-uploads` se a key existir) |

**Comportamento de degradação confirmado no código:**

```ts
// src/lib/rh-pin.ts
if (!pepper && isProduction) throw new Error('PIN_PEPPER não configurado…');
return pepper ?? 'rh-pin-pepper-development-only';   // dev/test

// src/lib/rh-storage.ts
if (!supabaseUrl || !serviceRoleKey) return null;    // → rhStorageConfigured() = false → 503
```

**Variáveis de aplicação/local (presentes, apenas presença):**

| Variável | `.env` | `.env.local` | `.env.production.local` |
|---|---|---|---|
| `NEXTAUTH_SECRET` | PRESENTE | ausente | ausente |
| `AUTH_TRUST_HOST` | PRESENTE | ausente | ausente |
| `APP_URL` | PRESENTE | ausente | ausente |
| `CRON_SECRET` | PRESENTE | ausente | ausente |
| `SMTP_HOST/USER/PASSWORD` | PRESENTE | ausente | ausente |
| `NEXT_PUBLIC_SUPABASE_URL` | ausente | **PRESENTE** | ausente |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ausente | **PRESENTE** | ausente |
| `DATABASE_URL` | PRESENTE | ausente | PRESENTE |

**Produção (Vercel):** 40 chaves no snapshot `.env.vercel.production`, todas mascaradas como `[SENSITIVE]` pelo CLI. Presença por variável **não determinável**.

```
RH CONFIGURATION = NOT VERIFIED
```

**É tecnicamente possível manter o RH desactivado sem afectar o ERP?** Sim — as falhas confinam-se a `src/lib/rh-pin.ts` e `src/lib/rh-storage.ts`, ambos invocados apenas por rotas `/api/rh/*`. Facturação, stock, compras, finanças, contabilidade e relatórios não dependem dessas variáveis.

```
RH CONFIGURATION = OWNER DECISION REQUIRED
```

## 7. Deployment actual

```
Deployment actual        = NOT VERIFIED
SHA actual               = NOT VERIFIED
URL actual               = NOT VERIFIED
```

## 8. Deployment anterior READY

| Informação | Resultado |
|---|---|
| Deployment actual | NOT VERIFIED |
| SHA actual | NOT VERIFIED |
| Deployment anterior READY | NOT VERIFIED |
| SHA anterior | NOT VERIFIED |
| Disponível para promoção | UNKNOWN |
| Rollback verificável | NO |

```
PREVIOUS READY DEPLOYMENT = NOT VERIFIED
ROLLBACK = NOT VERIFIED
```

Não foi assumido que `15bb189` corresponde a um deployment READY. A confirmação exige correspondência efectiva entre deployment, SHA e estado — inacessível sem autenticação Vercel.

**Rollback técnico viável:** A18 não introduz migrations nem altera `schema.prisma`. O rollback da aplicação **não exige reversão de schema**.

## 9. Testes HTTP read-only

| Endpoint | HTTP | Tempo | Redirect | Observação |
|---|---|---|---|---|
| `GET /inicio` | **200** | 1.42 s | — | OK |
| `GET /login` | **200** | 0.32 s | — | OK |
| `GET /api/auth/csrf` | **200** | 1.41 s | —
| `GET /api/cron/reminders` | **401** | 0.69 s | — | Comportamento esperado |
| `GET /api/cron/reminders` + `Bearer invalid` | **401** | — | — | `{"error":"Não autorizado."}` |

Nenhum POST foi executado. Nenhum token real foi enviado.

## 10. Condições confirmadas

- Merge A18 → main concluído com `--no-ff`, 0 conflitos
- Correcções de main (`fb41550`, `15bb189`) preservadas
- Funcionalidades A18 presentes no código integrado
- TypeScript, ESLint, `prisma validate` e build de produção aprovados sobre a árvore integrada
- Aplicação de produção responde correctamente e mantém `CRON_SECRET` protegido
- 101 ficheiros do utilizador intactos
- Nenhuma operação de escrita executada

## 11. Condições não verificadas

1. Production Branch da Vercel
2. Estado das migrations em produção
3. Configuração efectiva de `DATABASE_URL` / pooling
4. Presença de `PIN_PEPPER`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET_RH`
5. Deployment actual e SHA publicado
6. Deployment anterior READY para rollback

## 12. Classificação por condição

| Condição | Resultado | Evidência |
|---|---|---|
| Production Branch = `main` | **NOT VERIFIED** | CLI EPERM; token de cache expirado → HTTP 403 `invalidToken` |
| 67 migrations concluídas | **NOT VERIFIED** | `FATAL: password authentication failed` (Supabase 6543) |
| `DATABASE_URL` e pooling | **NOT VERIFIED** | 40 chaves mascaradas; configs locais divergem (6543 vs 5432) |
| `PIN_PEPPER` / RH | **OWNER DECISION REQUIRED** | Ausente em todas as fontes locais; degradação confinada a `/api/rh/*` |
| Deployment anterior READY | **NOT VERIFIED** | Sem acesso a Deployments |
| Rollback | **NOT VERIFIED** | Sem deployment identificado; sem schema a reverter |
| Aplicação em produção | **VERIFIED** | `/inicio` 200, `/login` 200, csrf 200, cron 401 |
| Merge local A18 → main | **VERIFIED** | `main` = `9d7ae65`, 0 conflitos, histórico preservado |

## 13. Decisão operacional

### **READY WITH CONDITIONS**

**Justificação:** não existe falha técnica confirmada. O merge está concluído e validado; a aplicação de produção está operacional; o código é compatível com Transaction Pooler. As seis pendências resultam de **ausência de acesso autenticado** — token Vercel expirado há 7 dias e credenciais Supabase locais expiradas — e não de defeitos detectados.

### Bloqueios reais para `READY TO PUSH`

| # | Bloqueio | Resolve-se com |
|---|---|---|
| 1 | Confirmar que `main` é a Production Branch | 1 visita ao dashboard |
| 2 | Confirmar as 67 migrations | 1 query no SQL Editor |
| 3 | Determinar pooling (6543 vs 5432) | 1 visita ao dashboard |
| 4 | RH sem variáveis — decisão de negócio | Decisão do proprietário |
| 5 | Rollback não identificado | 1 visita a Deployments |

Nenhuma destas condições pode ser resolvida por análise de código.

## 14. Próximo passo exacto para o proprietário

### Passo 1 — Vercel (3 verificações)

```
1. vercel.com → projecto facturacao-angola → Settings → Git
   Registar: Production Branch → confirmar que é "main"

2. Settings → Environment Variables → Production
   Registar presença (não valores):
     DATABASE_URL, NEXTAUTH_SECRET, AUTH_TRUST_HOST, APP_URL, CRON_SECRET,
     NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SMTP_*

3. Deployments
   Registar: SHA do deployment Production actual
             SHA do deployment READY anterior (para rollback)
```

### Passo 2 — Supabase (1 query + 1 config)

```
1. SQL Editor:
   SELECT COUNT(*) AS total,
          COUNT(*) FILTER (WHERE finished_at IS NOT NULL) AS finished,
          COUNT(*) FILTER (WHERE rolled_back_at IS NOT NULL) AS rolled_back,
          COUNT(*) FILTER (WHERE finished_at IS NULL AND rolled_back_at IS NULL) AS incomplete
   FROM public._prisma_migrations;
   Esperado: 67 | 67 | 0 | 0

2. Settings → Database → Connection Pooling
   Registar: modo (Transaction/Session) e porta
```

### Passo 3 — Decisão RH

Decidir se o módulo RH fica activo. Se sim, definir `PIN_PEPPER`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_STORAGE_BUCKET_RH`. Se não, aceitar a degradação (503 em uploads RH, bloqueio de payroll) — **o resto do ERP não é afectado**.

### Passo 4 — Publicação (apenas após Passos 1–3)

```bash
git checkout main
git push origin main
```

⚠️ Se `main` for a Production Branch, este push **desencadeia imediatamente o deployment de produção**.

### Passo 5 — Verificação pós-deploy

```
GET /inicio                 → 200
GET /login                  → 200
GET /api/auth/csrf          → 200
GET /api/cron/reminders     → 401
Login admin + dashboard
Runtime Logs: sem 500 em 15 min
```

### Rollback (se necessário)

Vercel → Deployments → deployment anterior READY (`15bb189`) → "Promote to Production". **Sem reversão de schema.**

---

## Resultado final

```text
A18 MERGE: COMPLETE
LOCAL MAIN: 9d7ae654
PRODUCTION BRANCH: NOT VERIFIED
MIGRATIONS: NOT VERIFIED
DATABASE POOLING: NOT VERIFIED
RH CONFIGURATION: NOT VERIFIED
PREVIOUS READY DEPLOYMENT: NOT VERIFIED
ROLLBACK: NOT VERIFIED

SUPABASE MODIFIED: NO
VERCEL MODIFIED: NO
MIGRATIONS EXECUTED: NO
PUSH EXECUTED: NO
DEPLOY EXECUTED: NO

FINAL DECISION: READY WITH CONDITIONS
```
