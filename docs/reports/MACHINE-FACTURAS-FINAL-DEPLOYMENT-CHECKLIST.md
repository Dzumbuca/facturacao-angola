# MACHINE FACTURAS — FINAL DEPLOYMENT CHECKLIST

**Version:** 1.0  
**Date:** 2026-11-23  
**Branch:** `fix/a1-migration-ordering-integrity` @ `479ad9a`  
**Status:** PRE-DEPLOYMENT — External dependencies pending

---

## A. PRÉ-REQUISITOS EXTERNOS (MANDATÓRIOS)

### 1. Acesso Supabase Produção
| Item | Status | Verificação |
|------|--------|-------------|
| Credenciais de acesso autorizadas | ❌ PENDENTE | Owner/DBA deve fornecer |
| Backup de produção actualizado (`pg_dump` via `DIRECT_URL`) | ❌ NÃO EXISTE | Executar após acesso autorizado |
| Recuperação validada em staging isolado | ❌ NÃO TESTADA | `pg_restore --clean --if-exists` em DB temporário |
| `_prisma_migrations` = 69 entries, sem failed | ❌ NÃO VERIFICADO | `SELECT * FROM _prisma_migrations ORDER BY started_at;` |
| Roles existentes: `mf_app_nobypass`, `mf_migration`, `mf_admin_executor` | ❌ NÃO VERIFICADO | `psql -c "\du"` |
| RLS enabled em `Invoice`, `InvoiceItem`, `Tenant`, tabelas RH | ❌ NÃO VERIFICADO | `SELECT relname, relrowsecurity FROM pg_class WHERE relname IN (...)` |
| Políticas RLS aplicadas (`pg_policies`) | ❌ NÃO VERIFICADO | `SELECT * FROM pg_policies WHERE schemaname='public'` |
| Storage bucket RH existe com RLS | ❌ NÃO VERIFICADO | Supabase Dashboard → Storage |
| PostgreSQL version ≥ 14 | ❌ NÃO VERIFICADO | `SELECT version();` |

### 2. Acesso Vercel Produção
| Item | Status | Verificação |
|------|--------|-------------|
| Projeto vinculado ao repositório | ❌ PENDENTE | Vercel Dashboard |
| Build command: `prisma generate && next build` | ❌ PENDENTE | Vercel Dashboard → Settings → Build |
| Output directory: `.next` | ❌ PENDENTE | Vercel Dashboard |
| Domínio configurado (`machinefaturas.shop` + www) | ❌ PENDENTE | Vercel Dashboard → Domains |
| Preview deployments habilitados | ❌ PENDENTE | Vercel Dashboard |
| Function timeout ≥ 30s | ❌ PENDENTE | Vercel Dashboard → Functions |

### 3. Variáveis de Ambiente Obrigatórias (Vercel + Supabase)
| Variável | Origem | Descrição |
|----------|--------|-----------|
| `DATABASE_URL` | Supabase (pooler 6543) | Conexão principal da aplicação |
| `DIRECT_URL` | Supabase (direct 5432) | Migrations, `pg_dump`, `pg_restore` |
| `NEXTAUTH_SECRET` | Gerado (`openssl rand -base64 32`) | Encriptação sessão, assinatura JWT |
| `NEXTAUTH_URL` | Domínio produção | Callback OAuth, URL canónica |
| `AUTH_TRUST_HOST` | `true` | Confiança host header para OAuth |
| `PRIVATE_KEY` | PKCS#8 PEM (RSA) | Assinatura hash factura |
| `PIN_PEPPER` | 64-char hex | HMAC-SHA256 lookup PIN RH |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard | URL cliente Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase Dashboard | Chave anon cliente |
| `SUPABASE_URL` | Supabase Dashboard | URL servidor Supabase |
| `SUPABASE_SECRET_KEY` | Supabase Dashboard | Service role key (bypass RLS) |
| `SUPABASE_JWKS_URL` | Supabase Dashboard | Endpoint verificação JWT |
| `SUPABASE_STORAGE_BUCKET_RH` | Supabase Storage | Bucket documentos RH |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Provedor email | Entrega email |
| `EMAIL_FROM` | Domínio validado | Endereço remetente |
| `APP_URL` | = `NEXTAUTH_URL` | URL canónica aplicação |
| `GROQ_API_KEY` | Opcional | Assistente IA RH |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Opcional | OAuth Google |
| `CRON_SECRET` | Opcional | Autenticação jobs agendados |

### 4. Secrets GitHub Actions
| Secret | Necessário Para | Status |
|--------|---------------|--------|
| `E2E_PIN_PEPPER` | Testes E2E (CI) | ❌ NÃO CONFIGURADO |
| `DATABASE_URL_A1`..`DATABASE_URL_A4` | Testes integração A1-A4 (se usados) | ❌ NÃO CONFIGURADOS |
| `VERCEL_TOKEN` | Deploy automatizado | ❌ NÃO CONFIGURADO |
| `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` | Deploy automatizado | ❌ NÃO CONFIGURADOS |

### 5. Seed RH Staging
| Item | Status | Nota |
|------|--------|------|
| Dados RH mínimos para `rh-reports` tests | ❌ FALTANDO | 8 testes condicionados (skipped) |
| Seed separada pós-deploy | Planeado | Não bloqueia deploy inicial |

---

## B. SEGURANÇA — VARIÁVEIS SENSÍVEIS

**Nomes das variáveis (valores NUNCA expostos):**

| Categoria | Variáveis |
|-----------|-----------|
| **Base de Dados** | `DATABASE_URL`, `DIRECT_URL` |
| **Autenticação** | `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `AUTH_TRUST_HOST`, `GOOGLE_CLIENT_SECRET` |
| **Assinatura Factura** | `PRIVATE_KEY` (PKCS#8 PEM) |
| **RH / PIN** | `PIN_PEPPER` (64-char hex, rotação invalida todos PINs) |
| **Supabase** | `SUPABASE_SECRET_KEY` (service_role), `SUPABASE_JWKS_URL` |
| **Storage** | `SUPABASE_STORAGE_BUCKET_RH` |
| **Email** | `SMTP_PASS`, `SMTP_USER` |
| **CI/CD** | `E2E_PIN_PEPPER`, `DATABASE_URL_A*`, `VERCEL_TOKEN` |
| **IA** | `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `MACHINE_AI_BASE_URL`, `RH_AI_BASE_URL` |

**Procedimento de Rotação:**
1. `PRIVATE_KEY`: Gerar novo par RSA, actualizar Vercel + Supabase, re-assinar facturas existentes se necessário
2. `PIN_PEPPER`: Gerar novo 64-char hex, actualizar Vercel, **todos PINs RH tornam-se inválidos** — comunicar utilizadores
3. `NEXTAUTH_SECRET`: Rotacionar, invalida sessões activas
4. `SUPABASE_SECRET_KEY`: Rotacionar no Supabase Dashboard, actualizar Vercel

---

## C. SEQUÊNCIA DE LANÇAMENTO

| Passo | Acção | Responsável | Critério GO/NO-GO |
|-------|-------|-------------|-------------------|
| **1** | **Confirmação de autorização** | Product Owner | GO explícito por escrito |
| **2** | **Backup produção** | DBA | `pg_dump -Fc --no-owner --no-privileges $DIRECT_URL > backup_prod_$(date).dump` — tamanho > 0, `pg_restore --list` OK |
| **3** | **Validação recuperação** | DBA | Restore em DB isolado staging → row counts conferem, `_prisma_migrations` íntegro |
| **4** | **Verificação migrations** | DBA | 69 entries em `_prisma_migrations`, ordem correta, A1/A1B/Fix aplicados |
| **5** | **Plano migrations pendentes** | DBA/Tech Lead | Se produção < 69: `DATABASE_URL=$DIRECT_URL npx prisma migrate deploy` — monitor `pg_stat_activity` |
| **6** | **Verificação variáveis/secrets** | DevOps | Todas 19+ vars em Vercel, secrets em GitHub Actions |
| **7** | **Revisão diff Git** | Tech Lead | `git diff origin/main..main` — 166 commits, sem ficheiros sensíveis |
| **8** | **Preparação release** | DevOps | Tag `v1.0.0-release-candidate` ou similar |
| **9** | **Deploy preview Vercel** | DevOps | Build passa, preview URL acessível |
| **10** | **Smoke tests preview** | QA | Critérios Secção D todos PASS |
| **11** | **Aprovação owner preview** | Product Owner | GO explícito para produção |
| **12** | **Migrations produção (se passo 5)** | DBA | Zero falhas, rollback plan pronto |
| **13** | **Promote to production** | DevOps | `vercel promote <preview-url>` |
| **14** | **Smoke tests produção** | QA | Critérios Secção D todos PASS em produção |
| **15** | **Monitorização 30 min** | DevOps | Error rate < 0.1%, latency p95 < 2s, zero alertas críticos |
| **16** | **Rollback plan pronto** | DevOps | `vercel rollback` testado, backup recovery documentado |

---

## D. SMOKE TESTS CRÍTICOS (PÓS-DEPLOY)

| # | Teste | Esperado | Crítico |
|---|-------|----------|---------|
| 1 | Login + session refresh | JWT válido, redirect dashboard | ✅ |
| 2 | Registo empresa | Tenant criado, plan FREE, NIF opcional | ✅ |
| 3 | Customer CRUD | CRUD funcional, validação NIF | ✅ |
| 4 | Product/Service CRUD | Stock toggle funcional | ✅ |
| 5 | **FT emissão** | Response `status: 'ISSUED'`, DB `status='ISSUED'`, `chainSequence` incrementa | ✅ |
| 6 | **NC emissão** | Original `status='ANULADA'`, NC `status='ISSUED'`, chain continua | ✅ |
| 7 | Numeração sequência | `FT YYYY/NNNN`, `NC YYYY/NNNN`, sem gaps por tenant/ano | ✅ |
| 8 | Hash chain integridade | `previousHash` liga correctamente, `hash` válido V2 | ✅ |
| 9 | Idempotência | Mesmo key+payload = mesma factura; payload diferente = 409 | ✅ |
| 10 | Contas a receber/pagar | Aging reports, overdue flags | ⚠️ |
| 11 | Warehouse management | Stock movements, reservations | ⚠️ |
| 12 | RH: employees, shifts, leave | CRUD, calendar integration | ⚠️ |
| 13 | Document upload/access | RH docs, PDF generation | ⚠️ |
| 14 | Multi-tenant isolation | Zero data leakage entre tenants | ✅ |
| 15 | Mobile/PWA | Offline bootstrap, install prompt | ⚠️ |

---

## E. PROCEDIMENTO DE ROLLBACK

| Cenário | Acção |
|---------|-------|
| **Code deploy falha (pré-migration)** | `vercel rollback` — instantâneo |
| **Migration falha** | **Forward-fix only** — criar migration corretiva; NÃO reverter código (schema drift) |
| **Bug crítico pós-deploy** | `vercel rollback` para código anterior + avaliar se migration forward-fix necessária |
| **Corrupção dados** | Restore `pg_dump` backup + replay migrations |

**NUNCA** fazer `DROP TABLE/COLUMN/CONSTRAINT` em produção. Todas correções via forward migrations.

---

## F. MATRIZ DE DECISÃO GO/NO-GO

| Critério | Estado | Evidência |
|----------|--------|-----------|
| **Código** | ✅ READY | 166 commits, 69 migrations, 582/590 testes PASS, Build/Lint/TS/Prisma PASS |
| **Schema local** | ✅ READY | 69 migrations aplicam limpo em PG limpo, A1 security gates VERIFIED |
| **Backup Outubro** | ✅ VERIFIED (pré-A1) | 26 tabelas core, 17 migrations, legível, 3 invoices/12 tenants/13 users |
| **Backup Novembro** | ✅ VERIFIED (pré-A1 + RH) | 90 tabelas (incl. RH), 56 migrations, legível, 0 invoices/2 tenants/2 users |
| **Compatibilidade código/schema** | ⚠️ COMPATÍVEL COM LIMITAÇÕES | Schema Prisma tem 69 migrations de modelos; **backups são pré-A1** — produção precisa migrations A1-A18 aplicadas |
| **Recuperação local** | ✅ PASS | Dois restores independentes validados (Out + Nov) |
| **Backup produção** | ❌ UNAVAILABLE | Sem credenciais Supabase produção |
| **Supabase produção** | ❌ NOT VERIFIED | Estado migrations, RLS, roles, storage desconhecidos |
| **Vercel** | ❌ NOT VERIFIED | 19+ vars não confirmadas no dashboard |
| **CI/CD secrets** | ❌ NOT VERIFIED | `E2E_PIN_PEPPER`, `DATABASE_URL_A*`, `VERCEL_*` não configurados |
| **Deployment** | ⚠️ NOT AUTHORIZED | **Dependências externas não satisfeitas** |

---

## G. RISCOS RESIDUAIS

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| Produção Supabase tem schema diferente do esperado | Média | Alto | Backup + recovery test obrigatório antes de migrations |
| RLS policies em produção bloqueiam aplicação | Média | Alto | Verificar `pg_policies` antes de promote |
| `PRIVATE_KEY`/`PIN_PEPPER` não rotacionados | Baixa | Crítico | Rotacionar obrigatoriamente para produção |
| Seed RH faltando quebra testes pós-deploy | Alta | Médio | Seed separada, não bloqueia launch |
| `DATABASE_URL_A*` secrets faltando quebra CI | Média | Baixo | Configurar secrets ou desabilitar jobs dependentes |

---

## H. FICHEIROS DE REFERÊNCIA

- `docs/reports/MACHINE-FACTURAS-FINAL-GO-LIVE-PLAN.md` — Plano detalhado
- `docs/reports/MACHINE-FACTURAS-FINAL-RELEASE-CLOSURE.md` — Decisão GO WITH CONDITIONS
- `docs/reports/MACHINE-FACTURAS-FINAL-OPERATIONAL-CLOSURE.md` — Relatório técnico final
- `C:\Users\Administrador\Desktop\machine-facturas-backups\MACHINE-FACTURAS-LOCAL-BACKUP-RECOVERY.md` — Procedimento recuperação local
- `C:\Users\Administrador\Desktop\machine-facturas-backups\backup-machine-facturas.ps1` — Script backup automatizado v2

---

**PRÓXIMA ACÇÃO:** Owner approval → Execução passos 1-16 acima. Nenhum passo executado até autorização explícita.