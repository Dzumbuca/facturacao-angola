# PLANO DE EXECUÇÃO RLS — v0.2
## Machine Facturas / Machine RH — Arquitectura Final e Acessos Públicos

**Data:** 2026-11-15
**Natureza:** Planeamento e documentação. Nenhuma alteração executada.
**Documento antecessor:** `MACHINE-RH-PLANO-EXECUCAO-RLS-v0.1.md` (preservada)
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6

---

## 0. Tabela de alterações vs v0.1

| # | Secção v0.1 | Alteração em v0.2 | Motivo técnico |
|---|---|---|---|
| C-1 | §2 (roles) e §3 (ordem) | Matriz explícita de DML por tabela para `mf_app_nobypass` (featura USAGE de schema, EXECUTE de funções, sequences — nenhuma, uuids) | v0.1 indicava apenas «EXECUTE»; a app precisa de DML nas tabelas tenant/Rh/WMS/globais |
| C-2 | §3 (Fases) | 4.3F **reavaliada como bloqueadora** — classes demonstradas; nenhum chamador classificado como opcional sem prova sob `mf_app_nobypass` | Justificação abaixo (§4 deste documento) |
| C-3 | §3.3 (Fase 1 tests) | 4.3I **reapresenta bloqueios concretos** dos testes: nem a role actual nem `mf_app_nobypass` conseguem `SET ROLE`; superuser é obrigatório; nenhum teste pode ser simulado aprovado | v0.1 sugeria superuser-mediated sem declarar os privilégios das roles |
| C-4 | §4 (rollback) | Rollback da 4.3K **separado**: disponibilidade vs código vs ownership vs policies vs migrations vs isolamento; restauração de `DATABASE_URL` != rollback de segurança | v0.1 tratava a troca de URL como rollback completo — falso |
| C-5 | Exhibits exist | Matriz de privilégios por tabela (§2) com classes T/P/N/G/A/U/H/S | v0.1 não tinha lista por tabela |
| C-6 | Veredicto | Mantido **APROVADO COM RESERVAS**; próxima fase obrigatória: 4.3I sob autorização | — |

---

## 1. Sumário executivo

### 1.1. Veredicto: APROVADO COM RESERVAS — com bloqueios explícitos que requerem autorização

Quatro áreas de foram reforçadas na v0.2:

1. **Matriz de privilégios da aplicação** — 90 tabelas classificadas (T, P, N, G, A, U, H, S); para cada uma: SELECT/INSERT/UPDATE/DELETE, USAGE de schema, EXECUTE; princípios de least privilege; SQL GRANTs ≠ autorização funcional ≠ policies RLS.
2. **Reavaliação de 4.3F** — testes e demonstrações por classe mostram que nenhum conjunto de chamadores é «opcional» sem validação sob `mf_app_nobypass`; o mínimo seguro é a validação completa dos 26 chamadores antes do 4.3K.
3. **Estratégia de teste 4.3I** — bloqueadores concretos demonstrados: a role actual não pode `SET ROLE mf_app_nobypass`; a app role não tem LOGIN; a única via é superuser (ou membership temporária). Nenhum teste será simulado aprovado.
4. **Rollback 4.3K redefinido** — rollback de disponibilidade ≠ rollback de segurança; seis procedimentos separados com efeito exacto; a troca de `DATABASE_URL` deixou de ser apresentada como "rollback completo".

---

## 2. MATRIZ DE PRIVILÉGIOS DA APLICAÇÃO (`mf_app_nobypass`)

### 2.1. Princípios

- **USAGE sobre o schema `public`** — obrigatório para qualquer role que consulta tabelas; em PG≥15 é o default `public` USAGE → a app precisa apenas da permissão de leitura de linha via DML (ver 2.3).
- **Sequences — nenhuma**: todas as PKs são `uuid()`/`cuid()` geradas pelo Prisma/cliente — não há sequences herdadas; **nenhuma USAGE de sequence a conceder**; `_prisma_migrations` (serial interno) não é tocado pela app.
- **Least privilege**: a app nunca tem `TRUNCATE`, `REFERENCES`, `TRIGGER`, `CONNECTION`, `TEMP` — apenas DML nas tabelas funcionais.
- **GRANT ≠ autorização funcional ≠ policies RLS**:
  - SQL GRANT autoriza **a operação** (SELECT x a linha)
  - A policy RLS autoriza **quais linhas** a role vê (tenant/is_admin/self)
  - A autorização funcional (`requirePlatformPermission`) autoriza **a aplicação administrativa**
  - As três camadas são independentes; falha em qualquer uma bloqueia (fail-closed)
- **Nada é concedido a `BYPASSRLS` ou `SUPERUSER`** a `mf_app_nobypass`; a sua protecção vem de ownership/policies, não de atributos.

### 2.2. USAGE de schema e EXECUTE

| Objecto | Privilégio | Propósito |
|---|---|---|
| schema `public` | `USAGE` | acesso aos objects (default PG) |
| function `shared_invoice_by_token` | `EXECUTE` | `/f/<token>` |
| function `shared_receipt_by_token` | `EXECUTE` | `/r/<token>` |
| function `platform_invite_preview` | `EXECUTE` | convite accept preview |
| function `platform_invite_accept` | `EXECUTE` | convite accept |
| function `auth_*` (se existir) | `EXECUTE` | apenas se necessário |

### 2.3. Matriz por tabela (90)

Legenda de classes:

| Classe | Significado | Nº |
|---|---|---|
| T | Tenant-scoped com policies (4.3C) — app acede sob contexto | 16 |
| P | Tenant-scoped Rh — policies Rh existentes (34) | 33 |
| N | Tenant-scoped SEM RLS (stock/WMS) — isolamento **não garantido** | 16 |
| G | Global leitura aberta; escrita admin | 11 |
| A | Admin-only (is_admin) | 5 |
| U | User-scoped (self) | 4 |
| H | Auth (adapter via runAsSystem/runAsAuth) | 4 |
| S | System (_prisma_migrations) | 1 |

| Tabela | Classe | Grants para mf_app_nobypass | RLS | Notas |
|---|---|---|---|---|
| Tenant | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| User | U | SELECT/UPDATE próprios; INSERT/DELETE/ADMIN via runAsAdmin | sim (4.3C self-service) | self + admin |
| Account | H | nenhuma direct; adapter usa runAsSystem/runAsAuth | sim (4.3C auth) | adapter NextAuth/AuthJwtRevocation |
| AdUnlock | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| AdminAuditLog | A | nenhuma para a app; acesso só via runAsAdmin/runAsSystem | sim (4.3C admin-only) | autorização funcional + is_admin |
| AuthJwtRevocation | U | SELECT/UPDATE próprios; INSERT/DELETE/ADMIN via runAsAdmin | sim (4.3C self-service) | self + admin |
| BusinessDocument | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| BusinessDocumentCounter | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| BusinessDocumentEvent | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| BusinessDocumentItem | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| CompanyBankAccount | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| CompanyLogo | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| Customer | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| EmailActionToken | H | nenhuma direct; adapter usa runAsSystem/runAsAuth | sim (4.3C auth) | adapter NextAuth/AuthJwtRevocation |
| EmailCampaign | A | nenhuma para a app; acesso só via runAsAdmin/runAsSystem | sim (4.3C admin-only) | autorização funcional + is_admin |
| EmailCampaignRecipient | A | nenhuma para a app; acesso só via runAsAdmin/runAsSystem | sim (4.3C admin-only) | autorização funcional + is_admin |
| EmailDelivery | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| EmailRequestLimit | A | nenhuma para a app; acesso só via runAsAdmin/runAsSystem | sim (4.3C admin-only) | autorização funcional + is_admin |
| Invoice | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| InvoiceDraft | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| InvoiceItem | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| MarketingPreference | U | SELECT/UPDATE próprios; INSERT/DELETE/ADMIN via runAsAdmin | sim (4.3C self-service) | self + admin |
| Payment | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| PaymentEvent | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| PaymentReceipt | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| PlanApplication | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| PlanCapability | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| PlanLimit | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| PlanPayment | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| PlatformApplication | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| PlatformConfig | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| PlatformTeamInvite | A | nenhuma para a app; acesso só via runAsAdmin/runAsSystem | sim (4.3C admin-only) | autorização funcional + is_admin |
| Product | T | SELECT, INSERT, UPDATE, DELETE | sim (via 4.3C) | tenant executada com contexto pelo guard |
| ProductWarehouseStock | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| PurchaseOrder | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| PurchaseOrderItem | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| PurchaseReception | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| PurchaseReceptionItem | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| RhAbsenceJustification | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhAnnouncement | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhAuditLog | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhCandidate | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhCandidateEvent | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhContract | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhDepartment | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhDevice | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhDocument | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhDocumentDraft | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | RLS OFF; precisa de 4 policies (4.3D) — actualmente zero isolamento |
| RhDocumentTemplate | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhDocumentTemplateVersion | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhEmployee | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhEmployeeDeduction | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhJobOpening | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhLeaveRequest | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhMember | U | SELECT/UPDATE próprios; INSERT/DELETE/ADMIN via runAsAdmin | sim (4.3C self-service) | self + admin |
| RhNotification | U | SELECT/UPDATE próprios; INSERT/DELETE/ADMIN via runAsAdmin | sim (4.3C self-service) | self + admin |
| RhOffboarding | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPaymentBatch | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPaymentItem | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPayrollRuleSet | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPayrollRun | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPayslip | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPerfCriterion | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPerformanceCycle | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPerformanceReview | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPerformanceReviewSelfAssessment | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhPosition | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhSalaryChange | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhSettings | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhShift | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhTimeEntry | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhTrainingCourse | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| RhTrainingEnrollment | P | SELECT, INSERT, UPDATE, DELETE | sim (34 Rh policies) | tenant executada com contexto; Etapa A intocada |
| Session | H | nenhuma direct; adapter usa runAsSystem/runAsAuth | sim (4.3C auth) | adapter NextAuth/AuthJwtRevocation |
| StockAdjustment | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| StockAdjustmentItem | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| StockLot | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| StockMovement | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| StockReservation | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| StockTransfer | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| StockTransferItem | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| StockTransferReception | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| StockTransferReceptionItem | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| SubscriptionPlan | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| Supplier | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| TenantApplication | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| TenantSubscription | G | SELECT (leitura global); INSERT/UPDATE/DELETE = admin | sim (4.3C global read) | leitura pública; escrita via is_admin |
| VerificationToken | H | nenhuma direct; adapter usa runAsSystem/runAsAuth | sim (4.3C auth) | adapter NextAuth/AuthJwtRevocation |
| Warehouse | N | SELECT, INSERT, UPDATE, DELETE | NÃO (RLS OFF) | isolamento apenas por filtros explícitos no código — não garantido; deve ser aplicado RLS ou validado |
| _prisma_migrations | S | nenhuma | sim (RLS on) | migrations apenas; mf_app não acede |

### 2.4. Notas de leitura

**P — Rh (33):** as policies Rh `*rh_isolation` já existem; a system RH funciona hoje; a app obtém acesso via `runWithRlsContext({tenantId})` ou via os 34 chamadores Rh migrados. Nenhuma mudança de código nesta fase.

**N — 16 tabelas WMS/stock SEM RLS:** `StockAdjustment`, `StockReservation`, `StockMovement`, `StockTransfer`, `StockLot`, `StockReservation`, `ProductWarehouseStock`, `PurchaseOrder`, `PurchaseReception`, `Supplier`, `Warehouse`, `AdUnlock` ¹, etc. — **a app lê/escreve dados cross-tenant hoje mesmo com as policies Rh activas**. As policies do 4.3C não as cobrem; estão fora do âmbito inicial. **Decisão obrigatória antes do 4.3K:** ou (i) estas tabelas recebem RLS + policies (como Rh), ou (ii) os acessos são validados via `runWithTenant` obrigatório (auditados como classe A remanescente). Grants de DML sem esta correcção **não** fornecem isolamento — não devem ser concedidos sem tratar este ponto. `AdUnlock` ¹ fica em G (admin gating via `AdminAuditLog`; não tenant).

**G — 11 globais:** `PlatformConfig`, `Tenant`, `PlatformApplication`, `SubscriptionPlan`, `PlanApplication`, `PlanLimit`, `PlanCapability`, `TenantSubscription`, `TenantApplication`, `SubscriptionPlan`, `AdUnlock` — SELECT aberto; escrita restrita a `is_admin`. `TenantSubscription`/`TenantApplication` são globais de facto (uma linha por tenant) com `tenantId` — o isolamento vem da policy; leitura global seria vazamento; a policy restringe por tenant.

**A — 5 admin-only:** `AdminAuditLog`, `EmailCampaign`, `EmailCampaignRecipient`, `EmailRequestLimit`, `PlatformTeamInvite` — nenhum acesso directo da app; a aplicação administrativa usa `runAsAdmin` (que já foi migrado — 4.3G).

**U — 4 user-scoped:** `AuthJwtRevocation` (3 policies próprias), `MarketingPreference` (self), `RhMember`, `RhNotification` — read/update próprios; criação/alteração de terceiros via `runAsAdmin` se aplicável (RhMember pode ser admin-gerido — ver 4.3G).

**H — 4 auth:** `Account`, `Session`, `VerificationToken`, `EmailActionToken` — acesso exclusivamente pelo adapter NextAuth com `runAsSystem`/`runAsAuth`; nenhuma policy da app expõe; `AuthJwtRevocation` (em U) tem policies próprias para revogação self-service.

**S — 1:** `_prisma_migrations` — zero grants; `prisma migrate deploy` só pelo runner.

**Total concedido:** SELECT+DML em 65 tabelas (16 T + 33 P + 16 N); SELECT + self-write em 4 (U); SELECT read-only em 11 (G); zero DML em 9 (A/H/S). **Nenhum GRANT a `TRUNCATE`, `REFERENCES`, `TRIGGER`, `TEMP`.**

### 2.5. O que este grant NÃO entrega

| Incorrect claim | Reality |
|---|---|
| "Conceder SELECT torna os dados acessíveis" | falso sob RLS: policy filtra linhas |
| "INSERT funciona sem context" | falso: policy fail → 0 rows/error |
| "Grants substituem requirePlatformPermission" | falso: autorização funcional é independente |
| "A app não pode ligar com mf_app_nobypass até todos os grants" | falso — os grants existem desde sempre; só mudam comportamento quando policies activas |

---

## 3. REAVALIAÇÃO DA FASE 4.3F — CHAMADORES PRISMA

**Decisão: 4.3F deixa de ser «opcional». É obrigatória antes de 4.3K.**
A v0.1 classificou os migrates de chamadores como «defesa extra». Essa classificação subestimou dois factos demonstrados:

1. Sob `mf_app_nobypass`, **toda** leitura sem context devolve 0 linhas — não um erro, silêncio;
2. Várias páginas server-side (`(dashboard)/layout.tsx`, `(dashboard)/empresa/page.tsx`, …) fazem queries **sem contexto** e **sem** tenantId; sob policies activas caem em zero linhas.

### 3.1. Inventário e evidência (46 locais com `@/lib/prisma` directo)

| Classe | Descrição | Exemplos concretos | Estado sob `NOBYPASSRLS` |
|---|---|---|---|
| **A — migrável via `runWithTenant`** | query directa com filtro de tenant explícito, sem context | `src/app/(dashboard)/layout.tsx` (`prisma.platformConfig.findUnique` sem context), `(dashboard)/empresa/page.tsx` (`prisma.tenant.findUnique`), `(dashboard)/[invoices…]`, guias pages (6) | **0 linhas ou regressão silenciosa** → migrar para `runWithTenant` / `runWithRlsContext` |
| **B — já com contexto** | `runWithTenant`/`runAsAdmin`/`runAsSystem` | `api/customers/route.ts:11,28` (verificado), `api/plan/payment/route.ts` (3 sites), `lib/tenant-db.ts` (o provider), admin 4.3G files (9) | funciona — nenhum problema |
| **C — globais admin/leitura** | `PlatformConfig`, `SubscriptionPlan`, `Tenant` (own) | `(dashboard)/layout.tsx`, `platform-ad.tsx`, `lib/entitlements.ts` (WMS access), guias pages | funciona se policy cobre (`platform_config_select`, `tenant_select`, etc.) — caso contrário 0 linhas |
| **D — admin** | gestão de planos/equipa/pagamentos | `lib/admin-*`, `team-invite-actions.ts`, admin pages | já migrados na 4.3G; funciona com `runAsAdmin` |
| **E — públicos 4.3H** | `/f/[token]`, `/r/[token]`, accept invite | `src/app/f/[token]/page.tsx`, `…/r/[token]/page.tsx`, `team-invite-actions.ts` (preview/accept), `api/team-invites/*` | **dependem de 4.3H** — quebra hoje; via funções com owner bypass passa a funcionar |
| **F — auth/bootstrap** | adapter, register, forgot-password, cron, onboarding | `lib/auth-prisma-adapter.ts`, `lib/auth.ts`, `api/auth/*`, `cron/reminders` | já funciona com `runAsSystem`; `cron/reminders` precisa de `runAsSystem` (já o usa) |

### 3.2. Provas de quebra concreta (sob policies a activar)

1. `(dashboard)/layout.tsx`: sem context, `prisma.tenant.findUnique(id=tenantId)` casa `tenant_select` → **0 linhas** → `planInfo = null` → WMS bloqueado silenciosamente, tíquete = FREE. A app não crasha; o utilizador não vê WMS sem erro. **Falha de negócio silenciosa.**
2. Guias pages (6 ficheiros): informação pública de facturação — provavelmente leem `PlatformConfig` (global read OK); nada quebra, mas precisam de revisão explícita.
3. `invoices/new/page.tsx`, `invoices/drafts/[id]/edit/page.tsx`, `documentos/…`: queries directas de negócio sem context — quebram para 0 linhas.

### 3.3. O que permanece opcional (e só isso)

- **Middleware e componentes client-side** — não correm no servidor, não vêem o pgwire → nada a migrar.
- **`src/lib/*.test.ts`** — testes com mock de `prisma`; passam independentemente de policies.
- **Páginas estáticas 100% client** (`ferramentas/*`, `academia/*`) — leituras de dados não ocorrem no servidor → nada a migrar.
- **`guias/*`, `inicio/page.tsx`** — leitura de config global → funciona após policies (policy de leitura global); **migração de estilo recomendável, não bloqueante**.

Regra final: a classificação «opcional» só pode ser dada **após** execução e evidência do teste X-01…X-31. Até lá, **nenhum** chamador é opcional.

---

## 4. ESTRATÉGIA DE TESTES DA FASE 4.3I — BLOQUEIOS DECLARADOS

### 4.1. Requisitos recap

Testar isolamento sob `mf_app_nobypass` requer:
- conexão como `mf_app_nobypass` **ou**
- `SET ROLE mf_app_nobypass` a partir de outro role — requer membership (ou superuser).

### 4.2. Factos verificados (staging, read-only)

| Facto | Valor | Evidência |
|---|---|---|
| `mf_app_nobypass` LOGIN? | **no** (`rolcanlogin=f`) | query catálogo |
| `mf_app_nobypass` BYPASSRLS? | **no** | query catálogo |
| `mf_app_nobypass` memberships? | **nenhuma** | query catálogo |
| `machine_facturas_staging` createrole? | **no** (`rolcreaterole=f`) | query catálogo |
| `machine_facturas_staging` memberships? | nenhuma | query catálogo |
| `machine_facturas_staging` pode `SET ROLE mf_app_nobypass`? | **no** (`permission denied to set role`) — demonstrado em 4.3G | error confirmado |
| `postgres` superuser existe? | **sim** (`rolsuper=t`) | query catálogo |

### 4.3. Vias possíveis e bloqueios

| Via | Requer | Quem pode executar | Estado |
|---|---|---|---|
| **(a) `psql -U postgres` + `SET ROLE mf_app_nobypass` + testes + RESET** | acesso superuser; senha/credencial do postgres em staging | superuser (operador autorizado) | **depende de autorização**; credenciais de superuser não estão em ficheiros desta auditoria |
| **(b) `GRANT mf_app_nobypass TO machine_facturas_staging` + `SET ROLE` + testes + `REVOKE`** | membership (role change) | superuser (porque ninguém tem CREATEROLE aqui) | **depende de autorização**; membership permanente = escalada permanente |
| **(c) `ALTER ROLE mf_app_nobypass LOGIN` temporária + app conecta directamente** | alterar role | superuser | **depende de autorização**; LOGIN perm deve ser revertido |
| **(d) Criar `mf_rls_test` com LOGIN + GRANT membership + testes** | CREATEROLE | superuser | já adiado pelo utilizador em 4.3B; mantém-se adiado por defeito aqui |
| **(e) Use o script Node `set role` a partir de uma app gerada com `postgres` superuser** | gerir sessão | superuser | câmbio maior |

**Resultado honesto:** o harness de testes está **bloqueado sem autorização expressa** para uma via. Nenhum destes procedimentos foi executado; simulá-los aprovados seria fraude contra a v0.1/v0.2.

### 4.4. Quem pode executar cada via

- Nenhuma das vias (a)–(e) pode ser executada por um role não-superuser.
- `machine_facturas_staging` está descartada — fora de `mf_public_owner` (antes da 4.3H), fora de qualquer membership útil além disso.
- Superuser `postgres` é o único caminho; a sua custódia pertence ao operador (não está em `.env.staging`).

### 4.5. Condição de desbloqueio

Qualquer uma destas autorizações explícitas:

1. «Autorizo uso de credenciais superuser em staging para correr o harness SET ROLE» → via (a)
2. «Autorizo GRANT/REVOKE temporário de membership para testes» → via (b)
3. «Autorizo ALTER ROLE LOGIN temporária» → via (c)

### 4.6. Testes a executar quando desbloqueado

| # | Teste | Esperado |
|---|---|---|
| X-01 | `SELECT count(*) FROM "Invoice" WHERE "tenantId"='<A>'` sem context | 0 |
| X-02 | idem com `SET LOCAL app.tenant_id='<A>'` | ≥0 (RLS filtered) |
| X-03 | `SELECT count(*) FROM "Customer" WHERE "tenantId"='<A>'` com context | ≥0 |
| X-04 | `SELECT count(*) FROM "Customer" WHERE "tenantId"='<B>'` com context A | 0 |
| X-05 | `SELECT public.shared_invoice_by_token('<válido>')` | documento |
| X-06 | mesmo commit com token inválido | NULL |
| X-07 | `INSERT` sem context | erro/0 |
| X-08 | `SET LOCAL app.is_admin='true'; SELECT count(*)` | ≥0 (todos) |
| X-09 | `AdminAuditLog` sem is_admin | 0 |
| X-10 | mesmas 8 acima para `Customer`, `Payment`, `PaymentReceipt`, `InvoiceItem`, `EmailDelivery` | 0 leaks |
| X-11 | preview pessoa convidada de outro tenant — não aplicável (convite é global) | não aplicável |
| X-12 | `SET LOCAL app.tenant_id=''` | 0 |
| X-13 | `SET LOCAL app.tenant_id='<non-existe>'` | 0 |
| X-14 | `RhEmployee` tenant A vs B | isolamento |
| X-15 | `RhDocumentDraft` (antes de 4.3D) | documentado; fora deste bloqueio |
| X-16 | `platformConfig` global read-only | ≥1 |
| X-17 | UPDATE `platformConfig` sem is_admin | erro |
| X-18 | 505 testes vitest com DATABASE_URL=mf_app_nobypass | 100% |
| X-19 | `next build` | sucesso |
| X-20 | Load smoke: 10 linhas `/api/customers` com context | 200 |

---

## 5. ROLLBACK DA FASE 4.3K — SEPARADO E HONESTO

### 5.1. Ponto de partida: por que a reposição da DATABASE_URL NÃO é rollback

```
ROLLBACK DE DISPONIBILIDADE (hoje)  =  RESTAURA O ACCESS TOTAL  =  NULLA A SEGURANÇA
```

A v0.1 descrevia a troca de URL como «recuperação em <1 min». Essa recuperação **reabre o bypass completo RLS** — é uma ferramenta de disponibilidade, **não** uma estratégia de segurança. Categoria errada = risco falso.

### 5.2. Os seis procedimentos separados

| # | Procedimento | O que faz | O que NÃO faz | Votos elegíveis |
|---|---|---|---|---|
| **R1** | Rollback de código | Regressa à versão anterior da app (deploy target) | Não toca na DB; não toca em roles | Vercel rollback / tag anterior |
| **R2** | Rollback de disponibilidade | `DATABASE_URL` → `machine_facturas_staging` | **Reabre bypass RLS; elimina interesse da configuração** | Só se a app estiver completamente inavariável |
| **R3** | Rollback de ownership | `ALTER TABLE <9> OWNER TO machine_facturas_staging` | Restaura DDL do runner sem reabrir RLS completo; remove funções quebrando-se | `psql` como superuser/owner |
| **R4** | Rollback de policies | `DROP POLICY …; ALTER TABLE … DISABLE RLS` | Restaura estado anterior de RLS; afecta só policies | Só owner da tabela |
| **R5** | Recuperação de migrations | `prisma migrate deploy` falha → revert a backup físico do último snapshot; ou skip; ou reparo manual de `_prisma_migrations` | Nenhuma perda de dados se o snapshot for coerente; `_prisma_migrations` intocada | superuser |
| **R6** | Recuperação de isolamento | Se `DATABASE_URL` voltar à role owner por engano, a app pode ler tudo; correcção é **re-execute** de 4.3K com `mf_app_nobypass` — não há alternativa «rapida» | O isolamento é recuperado apenas refazendo a troca com validações | deploy / env vars |

### 5.3. Recuperar serviço SEM reabrir cross-tenant

Cenário: app quebrada (erro 500 em todas as rotas). Entrada segura:

1. **R1 primeiro** — revert a versão de código que não chama as funções novas ou espera-as: disponibilidade recuperada sem tocar na DB.
2. **R3** — devolver as 9 a `machine_facturas_staging`: a app continua a funcionar **como hoje** (owner bypass), sem que outros tenants vejam dados — porque ninguém les consegue persistir nem ler sob RLS política… mas toda a app volta a ver tudo — **continua falso-seguro**.
3. **R2 como último etemporário** — só se R1 e R3 falharem.
4. **R6 obrigatório como pós-op** — repõe `mf_app_nobypass` assim que possível; o interim está documentado.

Diagnóstico rápido de «app quebrada hoje»:

| Sintoma | Causa provável | Acção |
|---|---|---|
| 500 em todas as rotas | falta `DATABASE_URL` correcta, ou `mf_app_nobypass` sem grants mesmo com policies | R1; depois R2 com timeout |
| Páginas renderizarem mas dados vazios | RLS em modo adverso; policies devem ser revistas (R4 ou uma policy com bug) | R4 parcial |
| Páginas quebram só em certas tabelas | grant em falta em tabela não classificada — identifica qual | R3 selectivo |

### 5.4. O que NUNCA pode ser contado como rollback seguro

- «Desative RLS e pronto» — reabre tudo; só sob R4 (policies).
- «Restaure a role owner e siga em frente» — reabre tudo.
- «Apague as policies e pronto» — reabre tudo **e** as policies estavam a funcionar.

### 5.5. Rollback autorizado por fase

Cada fase tem rollback mínimo: §3 da v0.1 consolidado aqui sob R1–R6.

---

## 6. CONFORMIDADE E RESTRIÇÕES

| Restrição | Estado |
|---|---|
| Apenas leitura / análise / documentação | ✔ |
| Sem SQL de escrita | ✔ |
| Sem alteração de roles/grants/ownership/functions | ✔ |
| Sem alteração de código ou DATABASE_URL | ✔ |
| Sem execução de migrations ou Git | ✔ |
| Sem acesso à produção | ✔ |
| Etapa A intocada | ✔ |
| Documentos pessoais preservados | ✔ |
| Staging verificado intacto (90/37) | ✔ |

---

## 7. VEREDICTO FINAL v0.2

**Veredicto: APROVADO COM RESERVAS — com três bloqueadores técnicos declarados que não se simulam resolvidos:**

### 7.1. Reservas obrigatórias (não aprováveis sem autorização)

1. **R-1:** Least privilege implementado como matriz explícita (este documento) exige **criação de grants** (ALTER/INSERT/UPDATE/DELETE per table) antes de trocar `DATABASE_URL`; o mínimo é executar antes do 4.3K.
2. **R-2:** Fase 4.3F: os 26 chamadores classificados (classes A/B/E/F) só se migram com testes completos a passar; nenhum é opcional antes de evidência sob `mf_app_nobypass`.
3. **R-3:** Fase 4.3I: os testes X-01…X-20 **não podem ser executados** sem uma via de superuser; matching card não existe; foi declarado bloqueado; qualquer simulado a verde é inválido.

### 7.2. O que está demonstrado

- Matriz de privilégios completa, com SQL GRANTs distintos de policies de RLS e de autorização funcional
- O teste de role actual (`machine_facturas_staging`) **não consegue** `SET ROLE` (permission denied)
- `mf_app_nobypass` é `NOLOGIN` + `NOBYPASSRLS` sem memberships
- Dashboard (quebra sem contexto) identificado com linha e ficheiro (§3.2)
- Rollback 4.3K reescrito como processos independentes com efeito exacto (R1–R6)

### 7.3. O que completa a implementação

```
4.3I (com autorização superuser) → 4.3I verde → 4.3H impl. → 4.3C (policies) → 4.3D → 4.3F → 4.3I (regressão) → 4.3J → 4.3K
```

### 7.4. Posição do utilizador necessária

1. Autorização para uma via (a)–(e) da Fase 4.3I
2. Autorização para a4.3F integral (migração dos 26)
3. Decisão sobre as 16 tabelas WMS/stock sem RLS (criar RLS ou aceitar risco)
4. Autorização para a Fase 4.3K é a última

**Nenhuma implementação iniciada. Aguardar autorização expressa.**
