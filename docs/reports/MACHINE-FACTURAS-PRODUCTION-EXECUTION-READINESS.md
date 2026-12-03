# MACHINE FACTURAS — PRODUCTION EXECUTION READINESS

**Version:** 1.0  
**Date:** 2026-11-23  
**Branch:** `fix/a1-migration-ordering-integrity` @ `479ad9a`  
**Local Main:** `e300ca3` | **Origin Main:** `15bb189` (166 commits behind)  
**Status:** TECHNICAL PREPARATION COMPLETE — EXTERNAL AUTHORIZATION REQUIRED

---

## 1. ESTADO TÉCNICO DO PROJECTO

### Código e Schema
| Critério | Estado | Evidência |
|----------|--------|-----------|
| **Código** | ✅ READY | 166 commits, 69 migrations, 582/590 testes PASS |
| **Build/Lint/TypeScript** | ✅ PASS | `npm run build` (198 páginas), `npm run lint`, `npx tsc --noEmit` |
| **Prisma validate** | ✅ PASS | Schema sintaticamente válido (9 avisos `onDelete: SetNull` pré-existentes) |
| **Schema local (69 migrations)** | ✅ READY | Aplicam limpo em PG limpo; A1 security gates VERIFIED |
| **A1–A18 features** | ✅ IMPLEMENTED | Invoice integrity, supplier invoice, GL, reconciliation, audit, approval, lease, crash recovery, idempotency |

### Testes
| Suite | Total | Pass | Skip | Fail |
|-------|-------|------|------|------|
| Unit/Integration | 590 | 582 | 8 (RH seed externo) | 0 |
| A1.1 (emissão) | 3 | 3 | 0 | 0 |
| A8 (100 FTs concorrentes) | 1 | 1 | 0 | 0 |
| A14 (lease) | 1 | 1 | 0 | 0 |
| A16 (crash recovery) | 1 | 1 | 0 | 0 |
| A17 (SIGKILL) | 4 | 4 | 0 | 0 |
| Invoice concurrency | 3 | 3 | 0 | 0 |

### Segurança A1 (VERIFIED)
| Gate | Status | Evidência |
|------|--------|-----------|
| Trigger immutability (NULL→value allowed, tampering blocked) | ✅ PASS | Testes unitários + integração |
| Emission serialization during backfill | ✅ PASS | `InvoiceChainState` FOR UPDATE serialisation point |
| Crash recovery (SIGKILL, 0 partial invoices) | ✅ PASS | A17 harness — 4/4 PASS |
| Distributed idempotency | ✅ PASS | A18 fix — atomic reservation + chain state |

---

## 2. DEPENDÊNCIAS EXTERNAS — INVENTÁRIO COMPLETO

| Dependência | Estado | Necessária Para | Bloqueia Deploy |
|-------------|--------|-----------------|-----------------|
| **Credenciais Supabase produção** | ❌ UNAVAILABLE | Backup, migration audit, RLS/policies, roles | ✅ SIM |
| **Backup produção actualizado + restore validado** | ❌ NOT DONE | Disaster recovery baseline | ✅ SIM |
| **Auditoria `_prisma_migrations` produção** | ❌ NOT DONE | Confirmar estado real (aplicadas/falhadas/pendentes) | ✅ SIM |
| **Verificação RLS, roles, grants, storage** | ❌ NOT DONE | Segurança, isolamento multi-tenant | ✅ SIM |
| **Variáveis Vercel (19+)** | ❌ NOT CONFIGURED | Runtime aplicação, auth, email, storage | ✅ SIM |
| **Secrets GitHub Actions** | ❌ NOT SET | CI/CD automatizado, testes E2E | ⚠️ NÃO (manual possible) |
| **RH staging seed** | ❌ MISSING | Cobertura total testes (8 condicionados) | ❌ NÃO |
| **Owner explicit GO** | ❌ PENDING | Autorização final | ✅ SIM |

---

## 3. MATRIZ DE VARIÁVEIS DE AMBIENTE

| Variável | Ambiente | Obrigatória | Origem | Estado |
|----------|----------|-------------|--------|--------|
| `DATABASE_URL` | Vercel + CI | ✅ | Supabase pooler (port 6543) | ❌ NOT SET |
| `DIRECT_URL` | Vercel + CI + Local | ✅ | Supabase direct (port 5432) | ❌ NOT SET |
| `NEXTAUTH_SECRET` | Vercel | ✅ | `openssl rand -base64 32` (rotacionar p/ prod) | ❌ NOT SET |
| `NEXTAUTH_URL` | Vercel | ✅ | `https://machinefaturas.shop` | ❌ NOT SET |
| `AUTH_TRUST_HOST` | Vercel | ✅ | `true` | ❌ NOT SET |
| `PRIVATE_KEY` | Vercel | ✅ | PKCS#8 PEM RSA (rotacionar p/ prod) | ❌ NOT SET |
| `PIN_PEPPER` | Vercel | ✅ | 64-char hex (rotacionar invalida PINs RH) | ❌ NOT SET |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel | ✅ | Supabase Dashboard → Settings → API | ❌ NOT SET |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Vercel | ✅ | Supabase Dashboard → Settings → API | ❌ NOT SET |
| `SUPABASE_URL` | Vercel | ✅ | Igual a `NEXT_PUBLIC_SUPABASE_URL` | ❌ NOT SET |
| `SUPABASE_SECRET_KEY` | Vercel | ✅ | Supabase Dashboard → Settings → API (service_role) | ❌ NOT SET |
| `SUPABASE_JWKS_URL` | Vercel | ✅ | `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json` | ❌ NOT SET |
| `SUPABASE_STORAGE_BUCKET_RH` | Vercel | ✅ | Supabase Storage bucket name | ❌ NOT SET |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Vercel | ✅ | Provedor email transacional | ❌ NOT SET |
| `EMAIL_FROM` | Vercel | ✅ | Endereço remetente validado (ex: `noreply@machinefaturas.shop`) | ❌ NOT SET |
| `APP_URL` | Vercel | ✅ | `https://machinefaturas.shop` (= `NEXTAUTH_URL`) | ❌ NOT SET |
| `GROQ_API_KEY` | Vercel | ⚠️ | Groq Cloud (assistente IA RH) | ❌ NOT SET |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Vercel | ⚠️ | Google Cloud Console (OAuth) | ❌ NOT SET |
| `CRON_SECRET` | Vercel | ⚠️ | Random secret (jobs agendados) | ❌ NOT SET |

### Secrets GitHub Actions

| Secret | Obrigatório Para | Estado |
|--------|------------------|--------|
| `E2E_PIN_PEPPER` | Workflow `e2e` (ci.yml:78) | ❌ NOT SET |
| `DATABASE_URL_A1`..`A4` | Testes integração A1–A4 (se usados) | ❌ NOT SET |
| `VERCEL_TOKEN` | Deploy automatizado (opcional) | ❌ NOT SET |
| `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` | Deploy automatizado (opcional) | ❌ NOT SET |

---

## 4. PLANO DE BACKUP E RECUPERAÇÃO DE PRODUÇÃO

### 4.1 Backup Actualizado (Executar APÓS autorização + credenciais)

```bash
# 1. Backup custom format (sem roles/privileges Supabase)
pg_dump -Fc \
  --no-owner \
  --no-privileges \
  --no-comments \
  --no-security-labels \
  --no-tablespaces \
  --no-subscriptions \
  --verbose \
  -d "$DIRECT_URL" \
  -f "machine-facturas-prod-backup-$(date -u +%Y%m%dT%H%M%SZ).dump"

# 2. SHA-256
sha256sum machine-facturas-prod-backup-*.dump > machine-facturas-prod-backup-*.dump.sha256

# 3. Verificar legibilidade
pg_restore --list machine-facturas-prod-backup-*.dump | head -20
```

### 4.2 Restore de Validação (Base Descartável)

```bash
# Criar DB isolado
createdb -U postgres mf_prod_restore_validation_$(date +%s)

# Restore
pg_restore -U postgres -d mf_prod_restore_validation_XXX \
  machine-facturas-prod-backup-*.dump 2>&1 | grep -E "(ERROR|WARNING)" | head -50

# Verificações críticas
psql -U postgres -d mf_prod_restore_validation_XXX -c "
SELECT count(*) FROM _prisma_migrations;
SELECT count(*) FROM information_schema.tables WHERE table_schema='public';
SELECT count(*) FROM \"Invoice\";
SELECT count(*) FROM \"Tenant\";
SELECT count(*) FROM \"User\";
"
```

### 4.3 Critérios de Validação do Backup

| Critério | PASS | FAIL |
|----------|------|------|
| Tamanho > 0 MB | ✅ | ❌ |
| `pg_restore --list` sem erros fatais | ✅ | ❌ |
| SHA-256 confere | ✅ | ❌ |
| `_prisma_migrations` populado | ✅ | ❌ |
| Tabelas core presentes (Invoice, Tenant, User, InvoiceItem, Customer, Product) | ✅ | ❌ |
| A1-A18 tabelas presentes (InvoiceChainState, InvoiceSeries, JournalEntry, etc.) | ✅ | ❌ |
| Restore completo sem erros de schema | ✅ | ❌ |

**Só classificar como VERIFIED após restore real bem-sucedido com todos critérios PASS.**

### 4.4 Alternativas se Supabase Não Permitir Exportação Adequada

1. **Supabase Dashboard → Database → Backups** — Point-in-time recovery (PITR)
2. **Supabase CLI** — `supabase db dump` com flags `--data-only` / `--schema-only`
3. **Replication slot + pg_basebackup** — Requer acesso direto (port 5432)
4. **Supabase Support** — Solicitar backup manual se plano enterprise

**Não inventar funcionalidades. Usar apenas métodos oficialmente suportados pelo plano actual.**

---

## 5. PLANO DE MIGRATIONS PARA PRODUÇÃO

### 5.1 Pré-Condições Obrigatórias

- [ ] Backup produção VERIFIED (restore testado)
- [ ] Auditoria `_prisma_migrations` completa
- [ ] Owner GO explícito
- [ ] Janela de manutenção acordada

### 5.2 Auditoria do Histórico Real

```sql
-- Executar em produção via DIRECT_URL
SELECT migration_name, finished_at, rolled_back_at, 
       applied_steps_count, logs
FROM _prisma_migrations
ORDER BY started_at;
```

### 5.3 Classificação Esperada das Migrations

| Categoria | Migrations | Acção |
|-----------|------------|-------|
| **Já aplicadas (finished_at NOT NULL, rolled_back_at NULL)** | 0–69 | Nenhuma |
| **Falhadas (logs contém erro, rolled_back_at NULL)** | 0–N | Investigar + forward-fix |
| **Rollback parciais (rolled_back_at NOT NULL)** | 0–N | Re-aplicar se necessário |
| **Pendentes (não existem na tabela)** | 57–69 (A1–A18) | Aplicar em ordem |

### 5.4 Ordem Obrigatória (A1–A18)

| # | Migration | Risco | Backfill | Duração Estimada |
|---|-----------|-------|----------|------------------|
| 57 | `20261117001000_a1_integrity_documental` | **ALTO** | Não | < 2 min |
| 58 | `20261130000000_a1b_chainsequence_backfill` | MÉDIO | **SIM** (InvoiceChainState) | 2–5 min |
| 59 | `20261130000001_fix_deferrable_check` | **ALTO** | Não (valida CHECK) | < 1 min |
| 60 | `20261118000000_a2_supplier_invoice` | BAIXO | Não | < 1 min |
| 61 | `20261119000000_a3_general_ledger` | MÉDIO | Não | < 1 min |
| 62 | `20261120000000_a4_accounting_core` | BAIXO | Não | < 1 min |
| 63 | `20261121000000_a6_reconciliation` | BAIXO | Não | < 1 min |
| 64 | `20261122000000_a11_je_unique_source` | BAIXO | Não | < 1 min |
| 65 | `20261123000000_a11_customer_indexes` | BAIXO | Não | < 1 min |
| 66 | `20261124000000_a12_audit_log` | BAIXO | Não | < 1 min |
| 67 | `20261126000000_a12_audit_hash_chain` | BAIXO | Não | < 1 min |
| 68 | `20261128000000_a13_approval_workflow` | BAIXO | Não | < 1 min |
| 69 | `20261129000000_a14_emission_lease_sync` | BAIXO | Não | < 1 min |

**A15–A18 incluídos em merges (sem migrations separadas).**

### 5.5 Critérios de Interrupção

| Condição | Acção |
|----------|-------|
| Migration falha (exit code ≠ 0) | **PARAR** — não continuar. Forward-fix apenas. |
| Lock > 30s em tabela core | Investigar `pg_stat_activity`, considerar `pg_cancel_backend` |
| Erro de constraint/trigger | Não fazer DROP. Forward-fix via nova migration. |
| `_prisma_migrations` divergente (checksum mismatch) | PARAR — não marcar manualmente. Investigar. |

### 5.6 Rollback / Recuperação

| Cenário | Procedimento |
|---------|--------------|
| Migration falha | Restore backup produção → replay migrations aplicadas com sucesso → forward-fix |
| Schema drift irrecuperável | Restore backup completo → re-aplicar migrations validadas |
| Data corruption pós-migration | Point-in-time recovery (Supabase PITR) ou restore `pg_dump` |

**NUNCA:** `DROP TABLE/COLUMN/CONSTRAINT` em produção. Não marcar migrations como aplicadas manualmente.

---

## 6. PLANO VERCEL

### 6.1 Configuração Projeto

| Item | Valor Esperado | Verificação |
|------|----------------|-------------|
| Framework | Next.js | Auto-detectado |
| Build Command | `prisma generate && next build` | Settings → Build |
| Output Directory | `.next` | Settings → Build |
| Install Command | `npm ci` | Settings → Build |
| Node Version | 22.x | Settings → Functions |
| Function Timeout | ≥ 60s (migrations) | Settings → Functions |

### 6.2 Variáveis de Ambiente (19 obrigatórias + 5 opcionais)

**Todas devem ser configuradas no Vercel Dashboard → Settings → Environment Variables → Production.**

| Variável | Target | Sensível |
|----------|--------|----------|
| `DATABASE_URL` | Production | ✅ |
| `DIRECT_URL` | Production | ✅ |
| `NEXTAUTH_SECRET` | Production | ✅ |
| `NEXTAUTH_URL` | Production | ❌ |
| `AUTH_TRUST_HOST` | Production | ❌ |
| `PRIVATE_KEY` | Production | ✅ |
| `PIN_PEPPER` | Production | ✅ |
| `NEXT_PUBLIC_SUPABASE_URL` | Production + Preview | ❌ |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production + Preview | ❌ |
| `SUPABASE_URL` | Production | ❌ |
| `SUPABASE_SECRET_KEY` | Production | ✅ |
| `SUPABASE_JWKS_URL` | Production | ❌ |
| `SUPABASE_STORAGE_BUCKET_RH` | Production | ❌ |
| `SMTP_HOST` | Production | ❌ |
| `SMTP_PORT` | Production | ❌ |
| `SMTP_USER` | Production | ✅ |
| `SMTP_PASS` | Production | ✅ |
| `EMAIL_FROM` | Production | ❌ |
| `APP_URL` | Production | ❌ |
| `GROQ_API_KEY` | Production | ✅ |
| `GOOGLE_CLIENT_ID` | Production + Preview | ❌ |
| `GOOGLE_CLIENT_SECRET` | Production | ✅ |
| `CRON_SECRET` | Production | ✅ |

### 6.3 Domínios

| Domínio | Tipo | Status |
|---------|------|--------|
| `machinefaturas.shop` | Primary | ❌ NOT CONFIGURED |
| `www.machinefaturas.shop` | Alias | ❌ NOT CONFIGURED |

### 6.4 Preview Deployments

- **Habilitado:** Sim
- **Branch:** `fix/a1-migration-ordering-integrity` (ou `main` após merge)
- **Auto-deploy:** On push

---

## 7. PLANO CI/CD (GITHUB ACTIONS)

### 7.1 Workflow Atual (`ci.yml`)

| Job | Trigger | Variáveis Necessárias |
|-----|---------|----------------------|
| `test-and-build` | push/PR to main | `DATABASE_URL` (CI), `NEXTAUTH_SECRET` (CI) |
| `lint` | push/PR to main | — |
| `e2e` | manual / schedule | `E2E_PIN_PEPPER`, `DATABASE_URL` (PostgreSQL service) |

### 7.2 Secrets a Configurar

| Secret | Descrição | Obrigatório |
|--------|-----------|-------------|
| `E2E_PIN_PEPPER` | PIN pepper para testes E2E (NÃO produção) | ✅ para job `e2e` |
| `DATABASE_URL_A1`..`A4` | URLs para testes integração A1–A4 | ⚠️ se jobs existirem |
| `VERCEL_TOKEN` | Deploy automatizado via Vercel CLI | ⚠️ opcional |
| `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` | Deploy automatizado | ⚠️ opcional |

### 7.3 Testes RH Condicionados (8)

Os seguintes testes requerem seed RH em staging e estão actualmente **skipped**:

```typescript
// Exemplo: src/lib/rh-reports.integration.test.ts
describe('RH Reports', () => {
  beforeAll(async () => {
    if (!process.env.RH_INTEGRATION_TEST) {
      return console.log('SKIPPED: RH_INTEGRATION_TEST not set');
    }
    // ... seed RH ...
  });
});
```

**Não desactivar.** Manter skipped até seed RH staging estar disponível.

---

## 8. SEQUÊNCIA DE LANÇAMENTO — PASSO A PASSO

| # | Passo | Responsável | Pré-Condições | Acção | Evidência PASS | Critério FAIL/STOP |
|---|-------|-------------|---------------|-------|----------------|-------------------|
| **1** | **Autorização Owner** | Product Owner | Relatório readiness entregue | GO explícito por escrito (email/Slack) | Confirmação registada | Sem GO → NÃO PROSSEGUIR |
| **2** | **Credenciais Produção** | DBA / DevOps | GO owner | Entregar `DATABASE_URL`, `DIRECT_URL` Supabase prod | Conexão `psql` OK | Sem credenciais → NÃO PROSSEGUIR |
| **3** | **Backup Produção** | DBA | Credenciais | `pg_dump -Fc --no-owner --no-privileges $DIRECT_URL > backup.dump` | Arquivo > 0 MB, `pg_restore --list` OK | Backup vazio/falha → NÃO PROSSEGUIR |
| **4** | **Restore Validação** | DBA | Backup | Restore em DB descartável + verificações Secção 4.2 | Tabelas core + `_prisma_migrations` OK | Schema incompleto → NÃO PROSSEGUIR |
| **5** | **Auditoria Migrations** | DBA | Restore validado | `SELECT * FROM _prisma_migrations ORDER BY started_at` | Lista completa, sem failed | Divergência não explicada → INVESTIGAR |
| **6** | **Verificação RLS/Roles/Storage** | DBA | Auditoria OK | `\du`, `pg_policies`, Supabase Storage | Roles + policies + bucket RH OK | RLS faltando → CORRIGIR ANTES |
| **7** | **Variáveis Vercel** | DevOps | Credenciais | Configurar 19+ vars em Production | `vercel env ls` mostra todas | Variável faltando → NÃO DEPLOY |
| **8** | **Secrets GitHub Actions** | DevOps | — | `E2E_PIN_PEPPER` + opcionais | Workflow `e2e` passa | Secret faltando → job falha (não bloqueia deploy) |
| **9** | **Revisão Diff Git** | Tech Lead | Branch `479ad9a` | `git diff origin/main..main --stat` | 166 commits, sem secrets | Secrets no diff → REMOVER ANTES |
| **10** | **Tag Release** | DevOps | Diff aprovado | `git tag -a v1.0.0-rc.1 -m "Release candidate"` | Tag criada | — |
| **11** | **Deploy Preview** | DevOps | Tag / branch | Push branch → Vercel preview build | Preview URL acessível, build PASS | Build FAIL → CORRIGIR CÓDIGO |
| **12** | **Smoke Tests Preview** | QA | Preview URL | Executar Secção 9 (15 testes) | Todos 15 PASS | Qualquer crítico FAIL → NÃO PROMOVER |
| **13** | **Aprovação Owner Preview** | Product Owner | Smoke tests PASS | GO explícito para produção | Confirmação registada | Sem GO → NÃO PROMOVER |
| **14** | **Migrations Produção** | DBA | Owner GO + backup validado | `DATABASE_URL=$DIRECT_URL npx prisma migrate deploy` | 0 falhas, migrations 57–69 aplicadas | Qualquer FAIL → PARAR + FORWARD-FIX |
| **15** | **Promote to Production** | DevOps | Migrations OK | `vercel promote <preview-url>` | Domínio production ativo | Promote FAIL → INVESTIGAR |
| **16** | **Smoke Tests Produção** | QA | Production live | Executar Secção 9 em production | Todos 15 PASS | Crítico FAIL → ROLLBACK IMEDIATO |
| **17** | **Monitorização 30 min** | DevOps | Smoke tests PASS | Logs, error rate, latency p95 | Error rate < 0.1%, p95 < 2s | Alerta crítico → ROLLBACK |
| **18** | **Rollback Plan Ready** | DevOps | Durante todo processo | `vercel rollback` testado, backup recovery documentado | Rollback < 5 min | Rollback falha → ESCALAR |

---

## 9. SMOKE TESTS FUNCIONAIS (PÓS-DEPLOY)

| # | Área | Teste | Esperado | Crítico | Dados de Teste |
|---|------|-------|----------|---------|----------------|
| 1 | **Auth** | Login + session refresh | JWT válido, redirect dashboard | ✅ | User de teste |
| 2 | **Empresa** | Registo + config inicial | Tenant criado, plan FREE, NIF opcional | ✅ | Nova empresa |
| 3 | **Clientes** | CRUD completo | Create/Read/Update/Delete, validação NIF | ✅ | Cliente teste |
| 4 | **Produtos** | CRUD + stock toggle | Serviço/produto, stock tracking | ✅ | Produto teste |
| 5 | **Armazéns** | CRUD + movimentos | Warehouse, StockMovement, Reservation | ⚠️ | Armazém teste |
| 6 | **FT Emissão** | Emissão factura | Response `status: 'ISSUED'`, DB `ISSUED`, `chainSequence++` | ✅ | FT válida |
| 7 | **FT Sequência** | Numeração | `FT YYYY/NNNN`, sem gaps por tenant/ano | ✅ | Múltiplas FTs |
| 8 | **NC Emissão** | Nota crédito | Original `ANULADA`, NC `ISSUED`, chain continua | ✅ | NC sobre FT |
| 9 | **Hash Chain** | Integridade documental | `previousHash` liga, `hash` V2 válido | ✅ | Verificar 3 docs |
| 10 | **Idempotência** | Replay mesma chave | Mesmo invoice; payload diferente → 409 | ✅ | Mesmo idempotency key |
| 11 | **Recibos** | Factura-recibo | Payment + Receipt linked, `status: 'PAID'` | ✅ | Pagamento FT |
| 12 | **Contas Receber** | Aging + overdue | Relatórios aging, flags overdue | ⚠️ | Invoices vencidas |
| 13 | **Contas Pagar** | Fornecedores + pagamentos | SupplierInvoice, Payment tracking | ⚠️ | Facturas fornecedor |
| 14 | **RH** | Employees, shifts, leave | CRUD, calendar, leave requests | ⚠️ | Employee teste |
| 15 | **Admin/RLS** | Isolamento multi-tenant | Zero data leakage entre tenants | ✅ | 2 tenants paralelos |

**Regra:** Testes usam dados de teste identificáveis (prefixo `TEST_`), limpos após validação. Não gerar documentos fiscais reais em produção.

---

## 10. PLANO DE INTERRUPÇÃO E ROLLBACK

### 10.1 Gatilhos de Interrupção Imediata

| Evento | Acção | Responsável |
|--------|-------|-------------|
| Migration FAIL | `STOP` — não continuar. Forward-fix. | DBA |
| Smoke test crítico FAIL em produção | `vercel rollback` imediato | DevOps |
| Error rate > 1% ou p95 > 5s | `vercel rollback` + investigar | DevOps |
| Data corruption detectada | Restore backup + PITR | DBA |
| RLS bloqueando operações legítimas | `vercel rollback` + corrigir policies | DBA |

### 10.2 Rollback de Código

```bash
# Instantâneo
vercel rollback
# Ou promover preview anterior
vercel promote <previous-preview-url>
```

### 10.3 Rollback de Schema (Forward-Fix Only)

```bash
# NUNCA: DROP TABLE/COLUMN/CONSTRAINT
# SEMPRE: Nova migration corretiva
npx prisma migrate dev --name fix_<issue>
DATABASE_URL=$DIRECT_URL npx prisma migrate deploy
```

### 10.4 Recuperação por Backup

```bash
# 1. Restaurar backup validado
pg_restore --clean --if-exists -U postgres -d <prod_db> backup.dump

# 2. Re-aplicar migrations que estavam OK antes do problema
DATABASE_URL=$DIRECT_URL npx prisma migrate deploy
```

---

## 11. RISCOS RESIDUAIS

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| Produção tem schema divergente (drift) | Média | Alto | Backup + restore validation obrigatórios antes de migrations |
| RLS policies em produção bloqueiam app | Média | Alto | Verificar `pg_policies` ANTES de promote |
| `PRIVATE_KEY`/`PIN_PEPPER` não rotacionados | Baixa | Crítico | Rotacionar OBRIGATORIAMENTE para produção |
| Seed RH faltando → 8 testes skipped | Alta | Médio | Aceitar limitação; seed pós-deploy |
| `DATABASE_URL_A*` secrets faltando | Média | Baixo | Configurar ou desabilitar jobs dependentes |
| Supabase plano limita exportação | Baixa | Alto | Usar PITR / Supabase CLI / Support ticket |
| Lock contention durante A1 backfill | Baixa | Médio | Janela baixa concorrência; monitor `pg_stat_activity` |

---

## 12. MATRIZ FINAL DE DECISÃO

| Área | Estado | Observação |
|------|--------|------------|
| **Código** | ✅ READY | 166 commits, 69 migrations, 582/590 testes PASS |
| **Schema local** | ✅ READY | 69 migrations aplicam limpo; A1 gates VERIFIED |
| **Backup produção** | ❌ UNAVAILABLE | Requer credenciais Supabase |
| **Recuperação produção** | ❌ NOT VERIFIED | Requer backup + restore testado |
| **Migrations produção** | ❌ NOT VERIFIED | Requer auditoria `_prisma_migrations` |
| **Vercel** | ❌ NOT VERIFIED | 19+ vars não configuradas |
| **CI/CD** | ❌ NOT VERIFIED | Secrets `E2E_PIN_PEPPER` etc. não configurados |
| **Smoke tests** | ✅ PREPARED | 15 testes definidos, prontos para execução |
| **Autorização owner** | ❌ PENDING | GO explícito necessário |
| **Deployment** | ⚠️ NOT AUTHORIZED | **Todas as dependências externas pendentes** |

---

## 13. GIT E INTEGRIDADE DO PROJECTO — CONFIRMAÇÃO FINAL

```bash
$ git log -1 --oneline
479ad9a fix(a1b): correct chainSequence backfill to 1-based with tenant continuation

$ git log -1 --oneline main
e300ca3 Merge branch 'fix/a1-migration-ordering-integrity'

$ git log -1 --oneline origin/main
15bb189 fix(shell): keep ad visible but compressed below 720px; menu always usable

$ git log --oneline origin/main..main | Measure-Object -Line
Lines: 166

$ git status --short | wc -l (modified + untracked)
Modified: 26 files
Untracked: 113 files (QA artifacts, reports, RH docs, temp files)
```

**Nenhuma operação destrutiva executada.** Todos os 26 ficheiros modificados e 113 não rastreados preservados. Nenhum commit criado. Nenhum push/merge.

---

## 14. DOCUMENTOS DE REFERÊNCIA (ENTREGUES)

| Documento | Localização | Estado |
|-----------|-------------|--------|
| **Production Execution Readiness** (este) | `docs/reports/MACHINE-FACTURAS-PRODUCTION-EXECUTION-READINESS.md` | **NOVO** |
| Deployment Checklist | `docs/reports/MACHINE-FACTURAS-FINAL-DEPLOYMENT-CHECKLIST.md` | v1.0 |
| Operational Closure | `docs/reports/MACHINE-FACTURAS-FINAL-OPERATIONAL-CLOSURE.md` | v2.0 |
| Go-Live Plan | `docs/reports/MACHINE-FACTURAS-FINAL-GO-LIVE-PLAN.md` | v2.0 (corrigido PRE-A1) |
| Release Closure | `docs/reports/MACHINE-FACTURAS-FINAL-RELEASE-CLOSURE.md` | v1.0 |
| Local Backup Recovery | `C:\Users\Administrador\Desktop\machine-facturas-backups\MACHINE-FACTURAS-LOCAL-BACKUP-RECOVERY.md` | v2.0 |
| Backup Script | `C:\Users\Administrador\Desktop\machine-facturas-backups\backup-machine-facturas.ps1` | v2.0 |

---

## 15. DECISÃO FINAL

### **GO WITH CONDITIONS — TECHNICAL PREPARATION COMPLETE**

**O projecto está tecnicamente pronto para lançamento controlado.**

| ✅ Concluído Localmente | ⚠️ Pendente Externamente |
|-------------------------|---------------------------|
| Código validado (166 commits) | Credenciais Supabase produção |
| Schema 69 migrations validado | Backup produção + restore testado |
| A1 security gates VERIFIED | Auditoria `_prisma_migrations` |
| Backup local script operacional (v2) | Variáveis Vercel (19+) |
| Recuperação local testada (2 restores) | Secrets CI/CD (`E2E_PIN_PEPPER`) |
| Documentação completa (6 relatórios) | Owner GO explícito |
| Smoke tests definidos (15) | — |
| Plano migrations detalhado (57–69) | — |
| Rollback procedures documentados | — |

**Próxima acção exclusiva do Owner/DevOps:**
1. Fornecer credenciais Supabase produção
2. Executar passos 2–6 da sequência (backup → auditoria → RLS)
3. Configurar Vercel + GitHub Actions secrets
4. Owner GO → Executar passos 11–18

**Nenhuma acção de desenvolvimento, auditoria ou nova fase necessária.** A preparação técnica local está encerrada.

---

*Document generated: 2026-11-23 | Machine Facturas — Production Execution Readiness v1.0 | Technical preparation complete, external authorization pending*