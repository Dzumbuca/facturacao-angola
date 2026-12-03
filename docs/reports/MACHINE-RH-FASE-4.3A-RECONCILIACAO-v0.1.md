# FASE 4.3A.1 — Reconciliação e Auditoria do Plano RLS
## Machine Facturas / Machine RH

**Data:** 2026-11-15
**Natureza:** READ-ONLY. Nenhuma alteração a código, schema, roles, policies ou dados.
**Ambiente inspeccionado:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6
**Documento reconciliado:** `MACHINE-RH-FASE-4.3A-PLANO-CORRECCAO-RLS-v0.1.md`
**Fontes:** `MACHINE-RH-FASE-4.1-AUDITORIA-RLS-v0.1.md`, `MACHINE-RH-FASE-4.2-VALIDACAO-RLS-v0.1.md`

---

## 1. Resumo executivo

A reconciliação **confirma** o diagnóstico (o isolamento real não está assegurado pelo PostgreSQL) mas **corrige sete pontos** do plano 4.3A, incluindo a remoção de uma recomendação tecnicamente errada (FORCE RLS generalizado).

### 1.1. Correcções

| # | Plano 4.3A afirmava | Realidade verificada | Correcção |
|---|---|---|---|
| C1 | 90 tabelas em 8 categorias que não fechavam | **90** = 69 tenant + 20 globais + 1 sistema | Fecho: 69+20+1 = 90 |
| C2 | "52 acessos Prisma directos" | **50** chamadores reais + 3 importadores de tipos + 1 provider + 1 provider RLS = 55 referências | 50 chamadores; "52" não corresponde a nenhuma contagem |
| C3 | RhDocumentDraft como "tabela adicional não confirmada" | Confirmada: tem `tenantId`, sem RLS e sem policy | Mantida como lacuna P2, contabilizada |
| C4 | FORCE RLS para "todas as tabelas multi-tenant" | FORCE só afecta o **proprietário**. Se a role deixar de ser owner, é irrelevante e atrapalha migrations | **Removida** a recomendação genérica |
| C5 | 5 roles | Nada usa `mf_admin_executor` / `mf_auth_executor`; `runAsAdmin` usa a mesma ligação com `app.is_admin=true` | **3 roles** |
| C6 | prisma/rls-machine-platform.sql como fonte de verdade | Runtime: **37 policies** em 35 tabelas; o `.sql` declara 39 e não contém 2 tabelas com policy | Migrations são a fonte; o `.sql` está desactualizado |
| C7 | 25 tabelas "sem RLS" | **25 sem RLS + 1 sistema com RLS sem policy** | Contagens reconciliadas |

### 1.2. Veredicto

| Dimensão | Estado |
|---|---|
| Isolamento aplicacional | CONFIRMADO EM CÓDIGO |
| Isolamento PostgreSQL | **NÃO CONFIRMADO / RISCO** — 26 tabelas sem RLS; 16 tenant com RLS activa mas **0 policies** |
| Role de aplicação | **RISCO CRÍTICO** — em staging a role é **proprietária** das 90 tabelas |
| Plano 4.3A | **CORRIGIDO** (§7) |

---

## 2. Identificação do ambiente (read-only)

| Item | Valor |
|---|---|
| Host / porta | `localhost` / `5432` (`inet_server_addr()` = `::1`) |
| Base | `machine_facturas_staging` |
| `current_user` | `machine_facturas_staging` |
| Versão | PostgreSQL 18.6 x86_64-windows (MSVC 19.44) |
| `transaction_read_only` | `off` |
| Tabelas em `public` | 90 (89 Prisma + `_prisma_migrations`) |
| Produção | Nenhuma referência; `.env.staging` distinto de `.env.production.local` e `.env.staging.bak-supabase` |

**Confirmação:** ambiente inequivocamente staging. Nenhum segredo impresso.

---

## 3. Inventário reconciliado das 90 tabelas

### 3.1. Fecho de contas

| Grupo | Tabelas | Com RLS | Com FORCE | Com pelo menos 1 policy |
|---|---|---|---|---|
| Tenant-scoped (com tenantId) | **69** | 50 | 0 | 34 |
| Globais (sem tenantId) | **20** | 14 | 1 | 1 |
| Sistema | **1** | 1 | 0 | 0 |
| **TOTAL** | **90** | **65** | **1** | **35** |

Verificação: 50+19 = 69 | 14+6 = 20 | 34+16+19 = 69 | **69+20+1 = 90**

### 3.2. Tenant-scoped COM RLS e COM policy — 34 tabelas

Todas Rh*. Cada uma tem **exactamente 1** policy `FOR ALL` `PERMISSIVE`:

```
USING ("tenantId" = current_setting('app.tenant_id', true))
WITH CHECK ("tenantId" = current_setting('app.tenant_id', true))
```

| # | Tabela | Owner | RLS | FORCE | Policy |
|---|---|---|---|---|---|
| 1 | RhAbsenceJustification | machine_facturas_staging | t | f | rh_absence_justification_isolation:ALL |
| 2 | RhAnnouncement | idem | t | f | rh_announcement_isolation:ALL |
| 3 | RhAuditLog | idem | t | f | rh_audit_isolation:ALL |
| 4 | RhCandidate | idem | t | f | rh_candidate_isolation:ALL |
| 5 | RhCandidateEvent | idem | t | f | rh_candidate_event_isolation:ALL |
| 6 | RhContract | idem | t | f | rh_contract_isolation:ALL |
| 7 | RhDepartment | idem | t | f | rh_department_isolation:ALL |
| 8 | RhDevice | idem | t | f | rh_device_isolation:ALL |
| 9 | RhDocument | idem | t | f | rh_document_isolation:ALL |
| 10 | RhDocumentTemplate | idem | t | f | rh_doc_template_isolation:ALL |
| 11 | RhDocumentTemplateVersion | idem | t | f | rh_doc_template_version_isolation:ALL |
| 12 | RhEmployee | idem | t | f | rh_employee_isolation:ALL |
| 13 | RhEmployeeDeduction | idem | t | f | rh_employee_deduction_isolation:ALL |
| 14 | RhJobOpening | idem | t | f | rh_job_opening_isolation:ALL |
| 15 | RhLeaveRequest | idem | t | f | rh_leave_isolation:ALL |
| 16 | RhMember | idem | t | f | rh_member_isolation:ALL |
| 17 | RhNotification | idem | t | f | rh_notification_isolation:ALL |
| 18 | RhOffboarding | idem | t | f | rh_offboarding_isolation:ALL |
| 19 | RhPaymentBatch | idem | t | f | rh_payment_batch_isolation:ALL |
| 20 | RhPaymentItem | idem | t | f | rh_payment_item_isolation:ALL |
| 21 | RhPayrollRuleSet | idem | t | f | rh_payroll_ruleset_isolation:ALL |
| 22 | RhPayrollRun | idem | t | f | rh_payroll_run_isolation:ALL |
| 23 | RhPayslip | idem | t | f | rh_payslip_isolation:ALL |
| 24 | RhPerfCriterion | idem | t | f | rh_perf_criterion_isolation:ALL |
| 25 | RhPerformanceCycle | idem | t | f | rh_performance_cycle_isolation:ALL |
| 26 | RhPerformanceReview | idem | t | f | rh_performance_review_isolation:ALL |
| 27 | RhPerformanceReviewSelfAssessment | idem | t | f | rh_performance_self_assessment_isolation:ALL |
| 28 | RhPosition | idem | t | f | rh_position_isolation:ALL |
| 29 | RhSalaryChange | idem | t | f | rh_salary_change_isolation:ALL |
| 30 | RhSettings | idem | t | f | rh_settings_isolation:ALL |
| 31 | RhShift | idem | t | f | rh_shift_isolation:ALL |
| 32 | RhTimeEntry | idem | t | f | rh_time_entry_isolation:ALL |
| 33 | RhTrainingCourse | idem | t | f | rh_training_course_isolation:ALL |
| 34 | RhTrainingEnrollment | idem | t | f | rh_training_enrollment_isolation:ALL |

**Justificação:** dados RH nucleares, cada linha com dono. RLS obrigatória; **FORCE desnecessário**.
**Risco de regressão:** baixo (já operacional em staging).### 3.3. Tenant-scoped com RLS activa mas SEM policy — 16 tabelas

| # | Tabela | RLS | Policies | Criticidade |
|---|---|---|---|---|
| 1 | BusinessDocument | t | **0** | alta |
| 2 | BusinessDocumentCounter | t | **0** | alta |
| 3 | BusinessDocumentEvent | t | **0** | alta |
| 4 | BusinessDocumentItem | t | **0** | alta |
| 5 | CompanyBankAccount | t | **0** | alta |
| 6 | CompanyLogo | t | **0** | média |
| 7 | **Customer** | t | **0** | **crítica** |
| 8 | EmailDelivery | t | **0** | média |
| 9 | **Invoice** | t | **0** | **crítica** |
| 10 | **InvoiceDraft** | t | **0** | **crítica** |
| 11 | **Payment** | t | **0** | **crítica** |
| 12 | PaymentEvent | t | **0** | alta |
| 13 | PaymentReceipt | t | **0** | alta |
| 14 | PlanPayment | t | **0** | média |
| 15 | **Product** | t | **0** | **crítica** |
| 16 | **User** | t | **0** | **crítica** (login) |

**Justificação técnica:** RLS ligada e **nenhuma** policy. Para role NOBYPASSRLS o resultado é **default-deny → 0 linhas**. Hoje funcionam apenas porque a role de staging é owner. **Dependência bloqueante da Fase 4.3C.**

### 3.4. Tenant-scoped SEM RLS — 19 tabelas

| # | Tabela | Domínio | Nota |
|---|---|---|---|
| 1 | ProductWarehouseStock | WMS | stock por armazém |
| 2 | PurchaseOrder | Compras | |
| 3 | PurchaseOrderItem | Compras | |
| 4 | PurchaseReception | Compras | |
| 5 | PurchaseReceptionItem | Compras | |
| 6 | **RhDocumentDraft** | **RH** | **única lacuna RH** |
| 7 | StockAdjustment | WMS | |
| 8 | StockAdjustmentItem | WMS | |
| 9 | StockLot | WMS | |
| 10 | StockMovement | WMS | |
| 11 | StockReservation | WMS | |
| 12 | StockTransfer | WMS | |
| 13 | StockTransferItem | WMS | |
| 14 | StockTransferReception | WMS | |
| 15 | StockTransferReceptionItem | WMS | |
| 16 | Supplier | Compras | |
| 17 | TenantApplication | Plataforma | |
| 18 | TenantSubscription | Plataforma | |
| 19 | Warehouse | WMS | |

**Justificação:** todas têm `tenantId`. RLS obrigatória. `RhDocumentDraft` está **dentro** do perímetro RH e é prioridade.

### 3.5. Globais com RLS e policy — 1 tabela (referência)

| Tabela | FORCE | Policies | Justificação |
|---|---|---|---|
| AuthJwtRevocation | **t** | `ajr_admin_all:ALL` (is_admin) · `ajr_self_select:SELECT` (userId) · `ajr_self_insert:INSERT` (userId) | Tabela de segurança; FORCE adequado porque mesmo o owner deve ser policiado. **Modelo a seguir.** |

### 3.6. Globais com RLS activa mas SEM policy — 13 tabelas

| # | Tabela | Categoria | Acesso legítimo |
|---|---|---|---|
| 1 | Account | Autenticação | mf_app_nobypass |
| 2 | AdminAuditLog | Administração | mf_app_nobypass com is_admin |
| 3 | EmailActionToken | Autenticação | mf_app_nobypass |
| 4 | EmailCampaign | Plataforma | admin |
| 5 | EmailCampaignRecipient | Plataforma | admin |
| 6 | EmailRequestLimit | Autenticação | mf_app_nobypass |
| 7 | **InvoiceItem** | Faturação filha | via invoiceId (sem tenantId próprio) |
| 8 | MarketingPreference | Plataforma | público/admin |
| 9 | **PlatformConfig** | Plataforma | **todos** |
| 10 | PlatformTeamInvite | Plataforma | admin |
| 11 | Session | Autenticação | mf_app_nobypass |
| 12 | **Tenant** | Plataforma | **todos** |
| 13 | VerificationToken | Autenticação | mf_app_nobypass |

**Bloqueante:** `PlatformConfig` e `Tenant` são lidos por todo o tráfego (layout, ferramentas, guias, início). Sem policy de leitura, qualquer role NOBYPASSRLS deixa de os ver → **quebra total do site**.

### 3.7. Globais SEM RLS — 6 tabelas (catálogos)

| # | Tabela | Justificação |
|---|---|---|
| 1 | AdUnlock | catálogo de anúncios |
| 2 | PlanApplication | catálogo de planos |
| 3 | PlanCapability | catálogo de capacidades |
| 4 | PlanLimit | catálogo de limites |
| 5 | PlatformApplication | catálogo de aplicações |
| 6 | SubscriptionPlan | catálogo de planos |

**Justificação técnica:** dados de referência globais, não dados de tenant. Podem ficar sem RLS **desde que** a escrita seja revogada à role de aplicação (hoje não está — risco).

### 3.8. Sistema — 1 tabela

| Tabela | RLS | Policies | Nota |
|---|---|---|---|
| _prisma_migrations | t | 0 | Só mf_migration |

---

## 4. Matriz RLS / FORCE reconciliada

### 4.1. Princípio corrigido

> **FORCE ROW LEVEL SECURITY não é a solução.** FORCE apenas faz a RLS aplicar-se ao **proprietário** da tabela. Se a role de aplicação **deixar de ser proprietária** e passar a NOBYPASSRLS, a RLS aplica-se automaticamente — sem FORCE.

### 4.2. Decisão por grupo

| Grupo | RLS | FORCE | Policy | Justificação |
|---|---|---|---|---|
| 34 Rh com policy | manter | **não** | manter | já correcto |
| 16 tenant sem policy | manter | **não** | **criar** | bloqueante |
| 19 tenant sem RLS | **activar** | **não** | **criar** | lacuna real |
| AuthJwtRevocation | manter | manter | manter | referência |
| 13 globais sem policy | manter | **não** | **criar mínimas** | bloqueante (PlatformConfig/Tenant) |
| 6 catálogos | **não activar** | não | negar escrita | read-only |
| _prisma_migrations | manter | não | nenhuma | só mf_migration |

### 4.3. Padrões de policy (desenho — não aplicado)

**A. Isolamento tenant (69 tabelas com tenantId)** — com correção de robustez:

```sql
CREATE POLICY "<t>_tenant_isolation" ON "<T>" FOR ALL
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), ''));
```

Δ face ao existente: `NULLIF(...,'')` para que contexto ausente devolva 0 linhas em vez de coincidir com `tenantId` vazio.

**B. Catálogos globais (read-only)**

```sql
CREATE POLICY "<t>_read" ON "<T>" FOR SELECT USING (true);
-- escrita revogada à role de aplicação
```

**C. PlatformConfig / Tenant**

```sql
CREATE POLICY "platform_config_read" ON "PlatformConfig" FOR SELECT USING (true);
CREATE POLICY "platform_config_write" ON "PlatformConfig" FOR ALL
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
```

**D. Autenticação (Account, Session, VerificationToken, EmailActionToken, EmailRequestLimit)**

```sql
CREATE POLICY "<t>_auth_all" ON "<T>" FOR ALL
  USING (current_setting('app.is_admin', true) = 'true'
         OR "userId" = NULLIF(current_setting('app.user_id', true), ''))
  WITH CHECK (current_setting('app.is_admin', true) = 'true'
              OR "userId" = NULLIF(current_setting('app.user_id', true), ''));
```

**E. InvoiceItem (sem tenantId)**

- **E1** EXISTS sobre `Invoice` (custo de planner);
- **E2** adicionar `tenantId` (exige migration — fora do âmbito 4.3);
- **E3 (recomendada)** revogar acesso directo e expor só via `include` em `Invoice`; registar risco residual.

**F. Tokens públicos (f/[token], r/[token])**

```sql
CREATE POLICY "invoice_public_share" ON "Invoice" FOR SELECT
  USING (shareToken IS NOT NULL
         AND shareToken = NULLIF(current_setting('app.share_token', true), ''));
```

Ou função `SECURITY DEFINER`. **Sem isto os links públicos quebram** quando a role for NOBYPASSRLS.---

## 5. Auditoria dos acessos Prisma

### 5.1. Reconciliação do número

| Categoria | Ficheiros | É bypass? |
|---|---|---|
| Chamadores externos `@/lib/prisma` | **50** | **Sim** |
| Importam só tipos de `@prisma/client` | 3 | **Não** — `business-document-repository.ts`, `invoice-service.ts`, `payment-service.ts` (apenas `import { Prisma }`) |
| Provider do cliente | 1 | infra — `src/lib/prisma.ts` |
| Provider de contexto RLS | 1 | infra — `src/lib/tenant-db.ts` |
| **Total de referências** | **55** | — |

**"52" não corresponde a nenhuma contagem real. O valor correcto é 50 chamadores.**

### 5.2. Resumo por classe

| Classe | Nº |
|---|---|
| A — tenant com filtro explícito | 17 |
| A+C — tenant + configuração global | 3 |
| C — global legítimo | 20 |
| D — administração de plataforma | 6 |
| E — token público | 3 |
| F — autenticação | 1 |
| **Total** | **50** |

**B — tenant sem filtro: 0 casos.** O risco não é query aberta; é **ausência de segunda barreira**.

### 5.3. Matriz individual dos 50 chamadores

| # | Ficheiro | Modelos | Operações | Classe | Correcção |
|---|---|---|---|---|---|
| 1 | src/app/(dashboard)/documentos/[id]/editar/page.tsx | businessDocument, customer, product | findFirst, findMany | A | runWithTenant |
| 2 | src/app/(dashboard)/documentos/novo/page.tsx | customer, product | findMany | A | runWithTenant |
| 3 | src/app/(dashboard)/documentos/page.tsx | businessDocument, paymentReceipt | count, findMany | A | runWithTenant |
| 4 | src/app/(dashboard)/empresa/page.tsx | tenant | findUnique | A | runWithTenant |
| 5 | src/app/(dashboard)/invoices/[id]/page.tsx | invoice | findFirst | A | runWithTenant |
| 6 | src/app/(dashboard)/invoices/drafts/[id]/edit/page.tsx | companyBankAccount, customer, invoiceDraft, product, tenant | findFirst, findMany, findUnique | A | runWithTenant |
| 7 | src/app/(dashboard)/invoices/new/page.tsx | companyBankAccount, customer, product, tenant | findMany, findUnique | A | runWithTenant |
| 8 | src/app/(dashboard)/invoices/page.tsx | invoice, invoiceDraft | findMany | A | runWithTenant |
| 9 | src/app/(dashboard)/layout.tsx | platformConfig, tenant | findUnique | A+C | runWithTenant + manter |
| 10 | src/app/(dashboard)/pagamento/page.tsx | planPayment, subscriptionPlan | findMany | A+C | runWithTenant + manter |
| 11 | src/app/(dashboard)/page.tsx | customer, invoiceDraft, product, tenant | count, findUnique | A | runWithTenant |
| 12 | src/app/(dashboard)/reports/page.tsx | customer, product, warehouse | findMany | A | runWithTenant |
| 13 | src/app/(dashboard)/stock/compras/[id]/page.tsx | product, purchaseOrder, warehouse | findFirst, findMany | A | runWithTenant |
| 14 | src/app/(dashboard)/stock/compras/page.tsx | purchaseOrder | findMany | A | runWithTenant |
| 15 | src/app/(dashboard)/stock/page.tsx | product, stockMovement, warehouse | findMany | A | runWithTenant |
| 16 | src/app/(dashboard)/warehouses/page.tsx | product, stockMovement, warehouse | findMany | A | runWithTenant |
| 17 | src/app/academia/[slug]/page.tsx | platformConfig | findUnique | C | manter |
| 18 | src/app/academia/page.tsx | platformConfig | findUnique | C | manter |
| 19 | src/app/admin/emails/actions.ts | adminAuditLog, emailCampaign, emailCampaignRecipient, marketingPreference | count, create, findMany, findUnique, update, updateMany | D | runAsAdmin |
| 20 | src/app/admin/emails/page.tsx | emailCampaign, emailCampaignRecipient, emailDelivery, marketingPreference, platformTeamInvite, user | count, findMany | D | runAsAdmin |
| 21 | src/app/admin/equipa/page.tsx | platformTeamInvite | findMany | D | runAsAdmin |
| 22 | src/app/admin/layout.tsx | platformConfig | findUnique | D | runAsAdmin |
| 23 | src/app/api/notifications/badge/route.ts | invoice, invoiceDraft, rhContract | count | A | runWithTenant |
| 24 | src/app/api/plan/payment/route.ts | subscriptionPlan | findUnique | A | **manter** (já usa runWithTenant) |
| 25 | src/app/api/search/route.ts | customer, invoice, product, rhEmployee | findMany | A | runWithTenant |
| 26 | src/app/f/[token]/page.tsx | invoice | findUnique (shareToken) | E | policy pública |
| 27 | src/app/ferramentas/conversor-iva/page.tsx | platformConfig | findUnique | C | manter |
| 28 | src/app/ferramentas/factura-proforma/page.tsx | platformConfig | findUnique | C | manter |
| 29 | src/app/ferramentas/iva/page.tsx | platformConfig | findUnique | C | manter |
| 30 | src/app/ferramentas/lucro/page.tsx | platformConfig | findUnique | C | manter |
| 31 | src/app/ferramentas/mapa-despesas/page.tsx | platformConfig | findUnique | C | manter |
| 32 | src/app/ferramentas/nif/page.tsx | platformConfig | findUnique | C | manter |
| 33 | src/app/ferramentas/orcamento-pdf/page.tsx | platformConfig | findUnique | C | manter |
| 34 | src/app/ferramentas/page.tsx | platformConfig | findUnique | C | manter |
| 35 | src/app/ferramentas/preco-venda/page.tsx | platformConfig | findUnique | C | manter |
| 36 | src/app/ferramentas/recibos/page.tsx | platformConfig | findUnique | C | manter |
| 37 | src/app/ferramentas/salario/page.tsx | platformConfig | findUnique | C | manter |
| 38 | src/app/guias/emitir-facturas/page.tsx | platformConfig | findUnique | C | manter |
| 39 | src/app/guias/registar-empresa/page.tsx | platformConfig | findUnique | C | manter |
| 40 | src/app/guias/saft/page.tsx | platformConfig | findUnique | C | manter |
| 41 | src/app/inicio/page.tsx | platformConfig | findUnique | C | manter |
| 42 | src/app/r/[token]/page.tsx | paymentReceipt | findUnique (shareToken) | E | policy pública |
| 43 | src/components/platform-ad.tsx | platformConfig | findUnique | C | manter |
| 44 | src/components/tool-page.tsx | platformConfig, tenant | findUnique | A+C | runWithTenant + manter |
| 45 | src/lib/admin-actions.ts | adminAuditLog, planApplication, planPayment, platformApplication, platformConfig, subscriptionPlan, tenant, tenantApplication, tenantSubscription, user | create, findMany, findUnique, update, deleteMany, upsert, count | D | runAsAdmin |
| 46 | src/lib/admin-data.ts | adminAuditLog, invoice, payment, planPayment, platformConfig, tenant, tenantSubscription, user | count, findFirst, findMany, findUnique, groupBy | D | runAsAdmin |
| 47 | src/lib/admin-planos.ts | adminAuditLog, platformApplication, subscriptionPlan | create, findMany, findUnique | D | runAsAdmin |
| 48 | src/lib/auth.ts | user (via runWithRlsContext) | findUnique | F | **manter** |
| 49 | src/lib/invoice-share.ts | invoice | findFirst, update | E | runWithTenant + policy |
| 50 | src/lib/team-invite-actions.ts | adminAuditLog, platformTeamInvite, user | create, findUnique, update, updateMany | D | runAsAdmin |

### 5.4. Conclusão

- **B = 0**: nenhum acesso tenant sem filtro. O risco é falta de RLS, não query aberta.
- 20 acessos a `PlatformConfig` são legítimos e devem manter-se.
- 6 acessos administrativos são cross-tenant por desenho e já exigem `requirePlatformPermission`.
- 3 acessos por token público são o **maior risco de regressão** da migração.

---

## 6. Arquitectura de roles corrigida

### 6.1. Três roles

| Role | Login | SUPERUSER | BYPASSRLS | Owner | Privilégios | Uso |
|---|---|---|---|---|---|---|
| **mf_app_nobypass** | NOLOGIN (via pooler) | não | não | não | SELECT/INSERT/UPDATE/DELETE nas operacionais; SELECT nos catálogos; **sem** TRUNCATE nem DDL | Runtime, autenticação, administração |
| **mf_migration** | NOLOGIN | não | não | **sim** | ALL em schema public + sequences + CREATE | prisma migrate / db push |
| **mf_rls_test** | NOLOGIN | não | não | não | idêntico a mf_app_nobypass | Testes de isolamento |

### 6.2. Justificação das decisões

| Decisão | Justificação |
|---|---|
| Eliminar `mf_admin_executor` | **Não é usada por nada.** `runAsAdmin`/`runAsSystem` usam a mesma ligação Prisma; a distinção é o GUC `app.is_admin=true`. Uma role extra só acrescenta superfície de erro sem benefício. |
| Eliminar `mf_auth_executor` | O adapter NextAuth (`createRlsPrismaAdapter(prisma)`) usa **o mesmo** cliente Prisma. Uma role separada exigiria segundo pool e configuração dupla; as tabelas de auth protegem-se por policy `userId`/`is_admin`. |
| `mf_app_nobypass` sem TRUNCATE | TRUNCATE não é usado pela aplicação e é destrutivo; negá-lo limita o raio de acidente. |
| `mf_migration` como owner | Migrations precisam de DDL; a aplicação nunca a usa. |
| `mf_rls_test` | Necessária para executar `SET ROLE` nos testes sem conceder login à role de aplicação. |
| `service_role` (Supabase) | **Não usar** para Machine RH: tem BYPASSRLS e anularia todo o isolamento. |

### 6.3. Fluxo

```
Navegador → Next.js → pooler → mf_app_nobypass (NOBYPASSRLS) → RLS por tenant
                                 ↳ app.is_admin=true → tabelas globais/admin
Migrations (prisma) → mf_migration (owner, DDL)
Testes → mf_rls_test (SET ROLE)
```

### 6.4. Condição de segurança

A protecção só existe se **nenhuma** das seguintes condições se verificar na role de aplicação:

- `rolsuper = true`
- `rolbypassrls = true`
- `relowner` da tabela = role de aplicação
- `relforcerowsecurity` irrelevante (não é usado)

Hoje, em staging, **verifica-se a terceira**: `machine_facturas_staging` é owner das 90 tabelas. É a causa raiz.---

## 7. Plano de implementação corrigido

### 7.1. Sequência corrigida com dependências explícitas

| Fase | Objecto | Pré-requisitos | Riscos | Validação | Critério de aceitação |
|---|---|---|---|---|---|
| **4.3B** | Criar 3 roles em staging + grants mínimos | Acesso owner/superuser ao staging | Bloquear a app se grants incompletos | `\du` + teste de login | Roles existem, NOLOGIN, NOSUPERUSER, NOBYPASSRLS |
| **4.3C** | Policies nas 13 globais sem policy e nas 16 tenant sem policy | 4.3B | **Quebra total** de PlatformConfig/Tenant se faltar read | SELECT com a role nova em cada tabela | 0 erros; contagens iguais às do owner |
| **4.3D** | RLS + policies nas 19 tenant sem RLS (incl. RhDocumentDraft) | 4.3C | Regressão WMS/compras | Testes por módulo | Só linhas do próprio tenant |
| **4.3E** | Robustez das 34 Rh (NULLIF) + revogar escrita nos 6 catálogos | 4.3C | Nenhuma | Reexecutar testes 4.2 | Policies alteradas sem quebra |
| **4.3F** | Migrar 20 chamadores A/A+C para `runWithTenant` | 4.3C–E | Regressão de UI | tsc + testes + smoke manual | 0 chamadas directas em páginas tenant |
| **4.3G** | Migrar 6 chamadores D para `runAsAdmin` | 4.3F | Bloqueio do admin | Testes de admin | `requirePlatformPermission` antes de cada |
| **4.3H** | Tokens públicos (E) — policy ou função SECURITY DEFINER | 4.3C | Links públicos quebram | GET `/f/<token>` e `/r/<token>` | 200 com token válido; 404 com inválido |
| **4.3I** | Testes de isolamento automatizados (2 tenants) | 4.3B–H | — | Adaptar `scripts/rls-staging-two-tenant-test.cjs` | 100% PASS |
| **4.3J** | Regressão completa + CI | 4.3I | — | vitest, tsc, eslint, next build | 505+ testes, 0 erros |
| **4.3K** | Estratégia de produção (documento) | 4.3J | — | Revisão humana | Aprovação explícita; **sem execução** |

### 7.2. Alterações face ao plano 4.3A

| Aspecto | 4.3A | 4.3A.1 |
|---|---|---|
| FORCE RLS | recomendado para todas | **removido** (excepto AuthJwtRevocation) |
| Nº de roles | 5 | **3** |
| Ordem das fases | policies RH primeiro | **globais primeiro** (bloqueio) |
| Dependências | implícitas | explícitas por fase |
| Tokens públicos | não previsto | **fase dedicada 4.3H** |
| RhDocumentDraft | mencionado sem detalhe | **fase 4.3D, priorizada** |
| Nº de chamadores | 52 | **50** |

---

## 8. Riscos remanescentes

| # | Risco | Severidade | Mitigação |
|---|---|---|---|---|
| R1 | 16 tabelas tenant com RLS activa e 0 policies → inacessíveis após troca de role | **P1** | Fase 4.3C obrigatória antes de qualquer troca |
| R2 | PlatformConfig/Tenant sem policy → site inteiro abaixo | **P1** | Fase 4.3C, primeiro item |
| R3 | Tokens públicos (f/, r/) quebram | **P1** | Fase 4.3H |
| R4 | InvoiceItem sem tenantId | **P2** | E3 + risco aceite |
| R5 | 19 tabelas sem RLS (WMS/compras/RhDocumentDraft) | **P1** | Fase 4.3D |
| R6 | 6 catálogos com escrita permitida à app | **P2** | Revogar INSERT/UPDATE/DELETE |
| R7 | 50 chamadores sem contexto RLS (falta defesa em profundidade) | **P2** | Fases 4.3F/G |
| R8 | Staging ≠ produção (owner vs NOBYPASSRLS) | **P2** | Validar configuração de produção antes de 4.3K |
| R9 | prisma/rls-machine-platform.sql desactualizado (39 vs 37) | **P3** | Documentar; usar migrations |
| R10 | Sem testes HTTP de isolamento | **P2** | Fases 4.3I/J |

---

## 9. Confirmação de conformidade

| Restrição | Estado |
|---|---|
| Sem CREATE ROLE / GRANT / REVOKE | CUMPRIDO |
| Sem ALTER TABLE nem alteração de policies | CUMPRIDO |
| Sem INSERT / UPDATE / DELETE | CUMPRIDO |
| Sem alteração de código, schema ou migrations | CUMPRIDO |
| Sem operações Git | CUMPRIDO |
| Sem acesso a produção | CUMPRIDO |
| Etapa A do payroll intocada | CUMPRIDO |
| Documentos pessoais DOCX/PDF preservados | CUMPRIDO |
| Alterações locais preservadas | CUMPRIDO |

**Comandos read-only executados:** SELECT sobre `pg_class`, `pg_policies`, `pg_roles`, `pg_auth_members`, `information_schema.columns`, `information_schema.role_table_grants`; `current_database()`, `current_user`, `inet_server_addr()`, `inet_server_port()`, `current_setting('transaction_read_only')`, `version()`.

---

## 10. Conclusão

O plano 4.3A estava **direccionalmente correcto mas operacionalmente inseguro**: recomendava FORCE RLS (que não resolve o problema real), previa 5 roles (2 das quais sem qualquer uso) e ordenava as fases de forma a que a troca de role aconteceria antes de existirem policies — o que **deixaria a aplicação sem acesso a `PlatformConfig`, `Tenant`, `Invoice`, `Customer`, `Product`, `Payment` e `User`**.

A sequência corrigida inverte a ordem: **primeiro as policies, depois a role**. E remove FORCE, porque a protecção vem de a role deixar de ser proprietária.

**Nada foi executado.** Aguarda autorização para a Fase 4.3B.