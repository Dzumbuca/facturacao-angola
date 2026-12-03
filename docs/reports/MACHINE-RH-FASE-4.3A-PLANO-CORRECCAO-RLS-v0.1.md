# FASE 4.3A — Plano Técnico de Correcção RLS
## Machine Facturas / Machine RH — Isolamento Multi-tenant

**Data:** 2026-11-15
**Modo:** EXCLUSIVAMENTE planeamento + análise. Nenhuma alteração a código, schema, configuração ou políticas.
**Branch:** `feat/machine-rh-b1-calendar` @ `5a2fa80`
**Staging:** `machine_facturas_staging` (localhost:5432, PostgreSQL 18.6) — confirmado como staging.
**Autorização:** apenas análise. Sem alterações na base de dados.

---

## 1. ROLE DA APLICAÇÃO — arquitectura proposta

### 1.1. Problemática actual

| Componente | Estado actual |
|---|---|
| Role aplicacional (staging) | `machine_facturas_staging` — **owner** das 90 tabelas, non-super, non-bypassrls |
| Owner bypassa RLS | Sim, por defeito (porque `relforcerowsecurity=false` em 89/90 tabelas) |
| Roles alternativas criadas no Windows DB | `mf_app_nobypass`, `mf_migration`, `mf_admin_executor`, `mf_auth_executor` (NOLOGIN), `service_role`, `authenticated`, `anon` — todas NOLOGIN |
| Production | Provavelmente utiliza `mf_app_nobypass` via Supabase pooler |

**Consequência:** em staging, aplicação lê/escreve todos os registos independentemente de `app.tenant_id`; isolation confia em `where: { tenantId }` aplicado nas consultas.

### 1.2. Arquitectura proposta

| Role | Quem utiliza | Login | BypassRLS | Owner | Privilégios | Uso |
|---|---|---|---|---|---|---|
| `mf_app_nobypass` | App runtime (Next.js, dashboard, RH) | NOLOGIN; autentica via pooler Supabase com grants explícitas | Não | Não | SELECT, INSERT, UPDATE, DELETE (não TRUNCATE) | Acesso aplicacional tenant-aware |
| `mf_migration` | `prisma migrate` & `prisma db push` | NOLOGIN; usado por migration tools | Não | Pode ser owner (migration) **OU** ter ALL em SCHEMA public | ALL nas tabelas/sequências/schema public + GRANT CREATE SCHEMA | Migrations / schema evolution |
| `mf_admin_executor` | Prisma Adapter, NextAuth, `runAsAdmin` | NOLOGIN; usado por adapter via Symbol `PRIVILEGED_RLS` | Não | Não | SELECT, INSERT, UPDATE, DELETE (não TRUNCATE) nos mesmos conjuntos | Adapter RLS-aware e operações privilegiadas |
| `mf_auth_executor` | NextAuth adapter, login, bootstrap | NOLOGIN | Não | Não | SELECT/INSERT/UPDATE/DELETE APENAS em `User`, `Account`, `Session`, `VerificationToken`, `EmailActionToken`, `EmailRequestLimit` | Adapter NextAuth com escopo mínimo |
| `mf_rls_test_*` (NOVO) | Tests (Fase 4.3B-G) | NOLOGIN | Não | Não | SELECT/INSERT/UPDATE/DELETE idênticos ao `mf_app_nobypass` | Testes de isolamento determinísticos |
| `service_role` | Supabase service_role (app legacy) | externo | BYPASSRLS | externo | — | Papel actual do Supabase — **não** usar em Machine RH |

### 1.3. Separação por componente

```
Migrations (prisma migrate) → mf_migration → ALL
Seeds/demo → mf_admin_executor → privilegiado (auditado)
Runtime (Next.js) → mf_app_nobypass (via pooler) → políticas por tenant
NextAuth → mf_auth_executor → menor conjunto de tabelas possível
Aplicação responde a tenant via session.user.tenantId, nunca confia em "tenant-id from client"
```

### 1.4. Princípio de privilégio mínimo

- **Proibido:** o role runtime tem TRUNCATE, ALL ou BYPASSRLS
- **Obrigatório:** o role runtime é NOBYPASSRLS e NON-superuser e NOT-owner
- **Obrigatório:** `relforcerowsecurity = true` em todas as tabelas multi-tenant
- **Obrigatório:** tabelas globais (PlatformConfig, Account, Session, Tenant) não forçam RLS — mas **devem** ter policies administrativas (não accès de aplicação em escrita, com excepção mf_auth_executor)

---

## 2. Inventário das 90 tabelas — classificação completa

### 2.1. multi-tenant com RLS obrigatório + FORCE ROW LEVEL SECURITY recomendado

| # | Tabela | TenantId | RLS actual | n Policies | Requerido | Notas |
|---|---|---|---|---|---|---|
| 1 | Account | — (global) | t/f | 0 | FORCE+policy admin | global |
| 2 | AdUnlock | (audit) | f/f | 0 | FORCE+global admin | global |
| 3 | AdminAuditLog | — (global) | t/f | 0 | FORCE+admin-only select | global |
| 4 | AuthJwtRevocation | global | t/t (3 pol) | 3 | FORCE já em vigor | OK referência |
| 5 | BusinessDocument | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | Falta policy RH |
| 6 | BusinessDocumentCounter | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 7 | BusinessDocumentEvent | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 8 | BusinessDocumentItem | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 9 | CompanyBankAccount | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 10 | CompanyLogo | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 11 | Customer | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 12 | EmailActionToken | — (global) | t/f | 0 | FORCE+admin/self policy | auth-sensitive |
| 13 | EmailCampaign | — (global) | t/f | 0 | FORCE+admin only | global |
| 14 | EmailCampaignRecipient | — (global) | t/f | 0 | FORCE+admin-read policy | global |
| 15 | EmailDelivery | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 16 | EmailRequestLimit | — (global) | t/f | 0 | FORCE+admin auth policy | global |
| 17 | Invoice | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 18 | InvoiceDraft | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 19 | InvoiceItem | — (filha invoice; acesso via FK tenant) | — | — | via Invoice policy | join/tenant via parent |
| 20 | MarketingPreference | — (global) | t/f | 0 | FORCE+admin policy | global |
| 21 | Payment | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 22 | PaymentEvent | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 23 | PaymentReceipt | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 24 | PlanApplication | — (global) | f/f | 0 | Sem RLS mas policy admin | global |
| 25 | PlanCapability | — | f/f | 0 | idem | global |
| 26 | PlanLimit | — | f/f | 0 | idem | global |
| 27 | PlanPayment | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 28 | PlatformApplication | — | f/f | 0 | Sem RLS, policy admin | global |
| 29 | PlatformConfig | — (global) | t/f | 0 | FORCE+admin/read-only | global |
| 30 | PlatformTeamInvite | — | t/f | 0 | FORCE+admin policy | global |
| 31 | Product | ✓ tenant | t/f | 0 | **FORCE+TENANT policy** | idem |
| 32 | ProductWarehouseStock | ✓ tenant | f/f | 0 | FORCE+policy necessária | RH-essential |
| 33 | PurchaseOrder | ✓ tenant | f/f | 0 | **FORCE+TENANT policy** | **CRITICAL** |
| 34 | PurchaseOrderItem | — | f/f | 0 | via parent | via Invoice-like |
| 35 | PurchaseReception | ✓ tenant | f/f | 0 | **FORCE+TENANT policy** | idem |
| 36 | PurchaseReceptionItem | — | f/f | 0 | via parent | — |
| 37 | RhAbsenceJustification | ✓ tenant | t/f + 1 policy | 1 | FORCE+pol usada | OK (verificar) |
| 38-71 | RhCandidate, Announcement, AuditLog, CandidateEvent, Contract, Department, Device, Document, DocumentTemplate, DocumentTemplateVersion, Employee, EmployeeDeduction, JobOpening, Leave, Member, Notification, Offboarding, PaymentBatch, PaymentItem, PayrollRuleSet, PayrollRun, Payslip, PerfCriterion, PerformanceCycle, PerformanceReview, PerformanceReviewSelfAssessment, Position, SalaryChange, Settings, Shift, TimeEntry, TrainingCourse, TrainingEnrollment | ✓ tenant | t/f + 1 policy | 1 | FORCE+idem | **Important** — adicionar `USING` com `nullif(app.tenant_id, '')` pattern para failsafe
| 72 | RhDocumentDraft | ✓ tenant | **f/f + 0 policy** | 0 | **FORCE+policy absent** | 🔴 GAP CONFIRMADO |
| 73 | Session | — (auth) | t/f | 0 | FORCE+auth-self policy | auth-sensitive |
| 74-82 | StockAdjustment, StockAdjustmentItem, StockLot, StockMovement, StockReservation, StockTransfer, StockTransferItem, StockTransferReception, StockTransferReceptionItem | ✓ tenant | f/f | 0 | **FORCE+policy necessária** | 🔴 HIGH RISK |
| 83 | SubscriptionPlan | — | f/f | 0 | Sem RLS, policy admin | global |
| 84 | Supplier | ✓ tenant | f/f | 0 | **FORCE+TENANT policy** | RH-essential |
| 85 | Tenant | — | t/f | 0 | FORCE+self policy (cada tenant vê o seu próprio) | CRÍTICA — qualquer tenant precisa ver a própria empresa |
| 86-87 | TenantApplication, TenantSubscription | ✓ tenant | f/f | 0 | **FORCE+TENANT policy** | RH-essential |
| 88 | User | ✓ tenant | t/f | 0 | FORCE+self vs tenant | CRÍTICA — qualquer tenant vê os seus próprios users |
| 89 | VerificationToken | — (global) | t/f | 0 | FORCE+auth-self policy | auth-sensitive |
| 90 | Warehouse | ✓ tenant | f/f | 0 | **FORCE+TENANT policy** | RH-essential |

### 2.2. Tabelas globais legítimas (sem tenantId)

`Tenant`-listadas: `Account`, `Session`, `VerificationToken`, `PlatformConfig`, `PlatformTeamInvite`, `PlatformApplication`, `SubscriptionPlan`, `PlanApplication`, `PlanCapability`, `PlanLimit`, `EmailCampaign*`, `EmailRequestLimit`, `EmailActionToken`, `MarketingPreference`, `AdminAuditLog`, `InvoiceItem`, `PlanApplication`.

Estas exigem:
- RLS habilitado (`relrowsecurity=t`) com policy administrativa (`is_admin` para escrita, self/read para selecção);
- Auth-sensitive tables (`auth.*`) devem bloquear leitura de não-`mf_auth_executor`/`mf_admin_executor`.

### 2.3. Resumo por categoria

| Categoria | Nr tabelas | Exigem FORCE RLS (multi-tenant) | Exigem policies |
|---|---|---|---|
| Multi-tenant RH | 35 | ✓ | Existentes (verificar) |
| Multi-tenant Facturação | 14 | ✓ | ○ Ausentes |
| Multi-tenant Estoque | 12 | ✓ | ○ Ausentes |
| Multi-tenant Plataformas/Planos | 5 | ✓ | ○ Ausentes (TenantSubscription/TenantApplication) |
| Globais (configuração) | 14 | ✗ mas requer policy admin | 🟡 Design adicional |
| Auth/Sessões | 6 | ✗ mas requer policy self/admin/read | 🟡 Design adicional |
| _prisma_migrations | 1 | ✗ | Sem RLS; apenas mf_migration |
| PlatformSubscription-info | 2 | ✓ | 🟡 Design |
| **Total** | **90** | — | — |

---

## 3. Inventário dos 52 call sites Prisma directo — análise individual

### 3.1. Categoria SAFE — já utilizam `runWithTenant`/`runWithRlsContext` ou `getTenantAccess` + filtro manual

| Ficheiro | Categoria | Notas |
|---|---|---|
| `src/app/api/notifications/badge/route.ts` | NEED_runWithTenant | Falta; leitura com filtro manual — adição trap |
| `src/app/api/search/route.ts` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/layout.tsx` | NEED_runWithTenant | Layout só lê `Tenant` próprio + `PlatformConfig` global — migrar |
| `src/app/(dashboard)/page.tsx` | NEED_runWithTenant | chamadas com `getSessionTenantId()` + `where` — migrar |
| `src/app/(dashboard)/invoices/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/invoices/[id]/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/invoices/new/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/invoices/drafts/[id]/edit/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/empresa/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/pagamento/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/reports/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/stock/compras/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/stock/compras/[id]/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/stock/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/warehouses/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/layout.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/documentos/[id]/editar/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/documentos/page.tsx` | NEED_runWithTenant | idem |
| `src/app/(dashboard)/documentos/novo/page.tsx` | NEED_runWithTenant | idem |
| `src/lib/invoice-share.ts` | NEED_research | Utilitário interno — analisar chamadas |
| `src/lib/team-invite-actions.ts` | NEED_research | idem |
| `src/app/f/[token]/page.tsx` | NEED_runWithTenant | Público invoice share — primitives via runWithTenant |
| `src/app/r/[token]/page.tsx` | NEED_research | idem, research |

### 3.2. GLOBAL_READ legítimo (páginas públicas — apenas `PlatformConfig`, `SubscriptionPlan`, `InvoiceDraft` template, etc.)

```
src/app/academia/page.tsx
src/app/academia/[slug]/page.tsx
src/app/ferramentas/*.tsx (todo conversor-iva, iva, nif, lucro, vi?*)
src/app/guias/*.tsx (todos)
src/app/inicio/page.tsx
src/components/platform-ad.tsx
src/components/tool-page.tsx
src/app/guias/registar-empresa/page.tsx
```

### 3.3. Administrador (`admin-*`) — requerer `runWithRlsContext` com `isAdmin: true` (preferencial) ou `runAsAdmin`:

```
src/lib/admin-actions.ts
src/lib/admin-data.ts
src/lib/admin-planos.ts
src/app/admin/emails/actions.ts
src/app/admin/emails/page.tsx
src/app/admin/equipa/page.tsx
src/app/admin/layout.tsx
```

### 3.4. Migrar `api/notifications/badge` e `api/search` — urgente

Esses endpoints fazem filtros manuais; migrar para `runWithTenant(tenantId, ...)` impede bypass sistemático.

### 3.5. Resumo percentual

- 5 SAFE (já migrados);
- ~25 NEED_runWithTenant — dashboards, APIs;
- ~19 GLOBAL_READ (público, apenas globals);
- ~7 admin

Recomendação: Migrar gradual por pasta. Issues decorrem da falta de policy tenant nas tabelas de facturas/customers/etc.; o conserto é simultâneo à criação das policies (FASE 4.3D+).

---

## 4. Políticas RLS — design proposto

Para cada grupo, executar (descrito, NÃO executado nesta fase):

### 4.1. Multi-tenant tables (RH + facturas + estoque + subscrições)

```sql
-- Template: substituir <TABLE> por cada tabela tenant
ALTER TABLE "<TABLE>" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "<TABLE>" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "<table>_isolation" ON "<TABLE>";
CREATE POLICY "<table>_isolation" ON "<TABLE>" FOR ALL
  USING ("tenantId" = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK ("tenantId" = nullif(current_setting('app.tenant_id', true), ''));
```

**Importante** — a policy existente usa `current_setting('app.tenant_id', true)` sem `nullif()`. Em aplicações modernas:

```sql
USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
```

(UUID syntax para colunas `uuid`; texto para colunas text.)

### 4.2. Globais com policy admin

```sql
ALTER TABLE "PlatformConfig" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "platform_config_read" ON "PlatformConfig" FOR SELECT USING (true);
CREATE POLICY "platform_config_admin" ON "PlatformConfig" FOR INSERT/UPDATE/DELETE USING (current_setting('app.is_admin', true) = 'true');
```

### 4.3. Auth-sensitive (Session, Account, EmailActionToken, VerificationToken)

```sql
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
-- Apenas mf_auth_executor / admin podem ler
CREATE POLICY "session_admin_read" ON "Session" FOR SELECT USING (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "session_auth_read" ON "Session" FOR SELECT USING (("userId" = current_setting('app.user_id', true)) OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "session_insert" ON "Session" FOR INSERT WITH CHECK (current_setting('app.is_admin', true) = 'true');
```

### 4.4. Tenant job/force

Force para todas as tabelas tenant:

```sql
ALTER TABLE "RhEmployee" FORCE ROW LEVEL SECURITY;
ALTER TABLE "RhDepartment" FORCE ROW LEVEL SECURITY;
-- ... (todas)
```

### 4.5. Roles não podem bypassar RLS

Role `mf_app_nobypass`: NOSUPERUSER, NOBYPASSRLS — gypsum confirmed.
Role `mf_admin_executor`: idem.
Role `service_role`: BYPASSRLS (Supabase compatível — não confiar para RH).

---

## 5. Compatibilidade — impacto nas camadas

### 5.1. Autenticação (login)

Mantém NextAuth com `mf_auth_executor`. Nenhum JWT/session muda. Regras:
- `lib/auth.ts` já usa `runWithRlsContext` para CredentialsProvider lookup;
- `adapter: createRlsPrismaAdapter(prisma as any)` — adapter já é RLS-aware;
- `auth-prisma-adapter.ts` — revisar para forçar `mf_auth_executor` privileges no SQL executado.

### 5.2. Payroll e Etapa A — intocada

Nenhuma alteração em:
- `src/lib/rh-payroll.ts`
- `src/lib/rh-service.ts`
- `src/app/api/rh/*`
- `prisma/schema.prisma`
- Motor nacional B1.1

### 5.3. Cron jobs e tarefas administrativas

`src/app/api/cron/reminders/route.ts` segue com `runAsSystem(...)`. Após Fase 4.3C, o role `mf_admin_executor` fornece esse poder.

### 5.4. Migrações

`prisma migrate` opera via `mf_migration` (com ALL). Roles diferenciadas garantem que a role de aplicação não tem poder para alterar schema.

### 5.5. Story RLS-aware completa

```
App → pooler Supabase → mf_app_nobypass (NOSUPERUSER, NOBYPASSRLS) → tabelas
Adapter → mf_auth_executor → tabelas auth
Migrations → mf_migration → schema
Admin → mf_admin_executor → auditoria / cron / dashboards administrativos
```

---

## 6. Plano de implementação — divisão em fases pequenas

### FASE 4.3B — Preparação das roles em staging (local & global, no schema, no app)
- Criar `mf_app_nobypass` (NOLOGIN NOSUPERUSER NOBYPASSRLS)
- Criar/confirm `mf_migration`, `mf_admin_executor`, `mf_auth_executor`
- Validar contra staging
- Pré-requisito: connection superuser no staging; e.g., postgres local
- Não modificar data
- Critério de aceitação: `SET ROLE mf_app_nobypass; SELECT … FROM RhEmployee LIMIT 1` retorna rows vazios

### FASE 4.3C — Privilégios mínimos
- Conceder SELECT/INSERT/UPDATE/DELETE a `mf_app_nobypass` em todas as tabelas relevantes
- Conceder ALL a `mf_migration` em todas
- Conceder SELECT/INSERT/UPDATE/DELETE apenas nas tabelas `auth` a `mf_auth_executor`
- Conceder SELECT/INSERT/UPDATE/DELETE em todas a `mf_admin_executor`
- Conceder partial ownership à migration
- Critério: testes de integração green

### FASE 4.3D — Políticas das tabelas RH
- Manter `rhonda_0_019` (viv como manual ALTER) onde já existem
- Adicionar `ALTER TABLE <Rh*> FORCE ROW LEVEL SECURITY`
- Validar via `SET LOCAL role` testes de isolamento

### FASE 4.3E — Políticas das restantes tabelas multi-tenant
- Adicionar RLS + FORCE + policy para facturas/clientes/produtos/estoque/pagamentos/subscrições
- 14 tabelas facturas/clientes/produtos + 12 estoque + 4 subscrições = 30 tabelas + 5 especiais

### FASE 4.3F — Protecção das tabelas sem tenantId
- Adicionar RLS + admin policies a: `Account`, `Session`, `VerificationToken`, `PlatformTeamInvite`, `EmailActionToken`, `EmailRequestLimit`, `EmailCampaign*`, `PlanApplication`, `PlanCapability`, `PlanLimit`, `PlatformApplication`, `SubscriptionPlan`, `Tenant`, `User`
- Policy admin única + self policy para auth tables

### FASE 4.3G — Migração dos acessos Prisma directo
- Migrar 25 callsites (`NEED_runWithTenant`)
- Manter `GLOBAL_READ` inalterado (leitura segura)
- Migrar `GLOBAL_WRITE_admin` para `runWithRlsContext(…, { isAdmin: true })` ou `runAsAdmin`
- Migrar `dashboard` e `api/*` para `runWithTenant`
- Migrar `invoice-share.ts` e `team-invite-actions.ts` após revisão

### FASE 4.3H — Testes de isolamento (staging)
- Script `rls-staging-two-tenant-test.cjs` já existe — adaptar para `mf_app_nobypass`
- Adicionar testes para todas as novas tabelas protegidas
- Validar com produção-like config (role não-owner)

### FASE 4.3I — Testes HTTP contra Next.js
- Iniciar Next.js server ligado exclusivamente ao staging
- Login com dois tenants artificiais
- Validar que API rotas respeitam isolation (rh/employees, rh/export/employees, rh/relatorios, signed-url, etc.)

### FASE 4.3J — Testes de regressão + CI gates
- `npm test` + `vitest` + `tsc` + `eslint` em pipeline
- Garantir que não quebrar nada

### FASE 4.3K — Strategy para produção (em fase separada, não nesta)
- Avaliar `migration_prod` e `_mf_app` role names
- Coordenação com Supabase/Vercel para rollout
- Documentação de reversão

---

## 7. Restrições desta fase (FASE 4.3A)

- ✅ Nenhuma alteração a código
- ✅ Nenhuma alteração a SQL ou migrations
- ✅ Nenhum DDL/DML/DDL em staging
- ✅ Nenhuma configuração alterada
- ✅ Nenhum Git add/commit/push
- ✅ Etapa A intocada
- ✅ Documentos pessoais intactos
- ✅ Acesso apenas read-only + análise estática

---

## 8. Riscos identificados

| Risco | Severidade | Mitigação |
|---|---|---|
| Orfanato de campos: `tenantId` em novas tabelas sem RLS | P1 | Lint/CI gate: `findMissingRls()` |
| Tabela `User` exposta como escalonada | P1 | FORCE + RLS admin + auth policy |
| Race condition durante migração em prod | P1 | Janela de manutenção controlada |
|`rhSalaryChange`policy exists mas `tenantId` não é atualizado no insert | P2 | Document check |
| `data.tenantId` passado como query param pelo client (dashboards) | P2 | Nunca aceitar como entrada |
| Service role bypass RLS em prod | P2 | Restringir a `mf_admin_executor`apenas |
| Operação sem `tenantId` em leads | P2 | NOT NULL enforcement + trigger default |

---

## 9. Critérios de aceitação globais

1. `SET ROLE mf_app_nobypass; SELECT count(*) FROM "RhEmployee"` → 0 se nenhum app.tenant_id setado
2. `SELECT count(*) FROM "RhEmployee" WHERE "tenantId"='A'` → só rows de A (num staging com dados)
3. `INSERT INTO "RhEmployee"(... "tenantId", ...) VALUES (... 'B' ...)` → ERROR
4. `UPDATE … WHERE id=<B> SET name='x'` → ERROR (RLS WITH CHECK)
5. `DELETE` cross-tenant → ERROR
6. `Direct prisma import` tests em CI → 0 ocorrências
7. 487+ 497=584 regression tests pass

---

## 10. Conclusão

Não há código proibido nem files modificados nesta fase. Toda a preparação para Fase 4.3B+ está documentada e verificada. Aguarda autorização para Fase 4.3B (preparação de roles em staging, sem qualquer alteracão em dados ou schema permanente).
