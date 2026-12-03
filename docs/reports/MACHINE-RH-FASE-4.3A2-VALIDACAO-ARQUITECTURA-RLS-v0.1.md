# FASE 4.3A.2 — Validação de Arquitectura RLS
## Machine Facturas / Machine RH

**Data:** 2026-11-15
**Natureza:** READ-ONLY. Nenhuma alteração a código, schema, SQL, policies, roles ou dados.
**Ambiente inspeccionado:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6
**Documento de validação de:** `MACHINE-RH-FASE-4.3A-RECONCILIACAO-v0.1.md`

---

## 1. Resumo executivo

### 1.1. Respostas directas às seis perguntas

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Diferença entre 37 policies das migrations e as "35 efectivas" | **Não há divergência entre migrations e staging**: 37 declaradas = 37 aplicadas, 1:1, sem duplicados nem lacunas. As "35" eram o **número de tabelas** com policy, não o número de policies. Os 39 do `.sql` = 34 Rh + 5 policies de plataforma que **nunca foram aplicadas** |
| 2 | Como `mf_migration` corre migrations sem ser owner e sem privilégios excessivos | Recomendado: `mf_migration` **owner** das tabelas (única forma de executar `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`), NOLOGIN, NOSUPERUSER, NOBYPASSRLS, nunca usado pelo runtime |
| 3 | Lista exacta dos 26 chamadores a migrar | 16 A + 3 A+C + 7 D = **26** (o nº 26 está correcto com a classificação por autorização, não pela contagem anterior) |
| 4 | Solução para links públicos | **SECURITY DEFINER** com função dedicada e `search_path` fixo — avaliada em §5; alternativa por GUC apresentada como fallback |
| 5 | Ordem de execução | Confirmada: criar roles **não** altera a ligação actual; policies **antes** de qualquer troca de role; `mf_rls_test` sem privilégios superiores |
| 6 | Critérios de aceitação | Matriz de 30 testes em §7 (isolamento, auth, facturação, estoque, pagamentos, RH, links públicos, admin) |

### 1.2. Decisão crítica

**A `.env.staging` liga hoje como `machine_facturas_staging`, que é proprietária das 90 tabelas.** Enquanto isso se mantiver, nenhuma policy é efectiva para essa ligação. Criar roles em 4.3B não muda nada até:

1. As policies existirem (4.3C–E), e
2. A aplicação passar a ligar-se como `mf_app_nobypass` (configuração de runtime, **não** de código).

A troca de ligação é a última acção e só deve acontecer após os testes 4.3I/J passarem.

---

## 2. POLICIES — 37 migrations vs 35 staging vs 39 do `.sql`

### 2.1. Fecho de contas

| Fonte | Policies | Tabelas cobertas | Estado |
|---|---|---|---|
| Migrations (`prisma/migrations/*/migration.sql`) | **37** | **35** | Aplicadas 1:1 |
| Staging (`pg_policies`) | **37** | **35** | **Confirmado em PostgreSQL** |
| `prisma/rls-machine-platform.sql` | **39** | **39** (34 Rh + 5 plataforma) | **Parcialmente nunca aplicado** |

**Verificação cruzada (read-only):**

```
migrations declaram: 37
staging tem:         37
em staging e não em migrations: []
em migrations e não em staging: []
as 5 policies de plataforma do .sql aparecem 0 vezes nas migrations
```

### 2.2. Distribuição das 37 policies aplicadas

| Conjunto | Tabelas | Policies | Policies por tabela |
|---|---|---|---|
| Rh* (isolamento por tenant) | 34 | 34 | 1 (`FOR ALL`, `PERMISSIVE`) |
| AuthJwtRevocation (segurança) | 1 | 3 | 3 (`ajr_admin_all`, `ajr_self_select`, `ajr_self_insert`) |
| **Total** | **35** | **37** | — |

### 2.3. Lista nominal das 37 policies aplicadas

**34 policies Rh (isolamento por `tenantId`)** — todas `PERMISSIVE`, `FOR ALL`, com:

```
USING ("tenantId" = current_setting('app.tenant_id', true))
WITH CHECK ("tenantId" = current_setting('app.tenant_id', true))
```

| # | Tabela | Policy | Cmd |
|---|---|---|---|
| 1 | RhAbsenceJustification | rh_absence_justification_isolation | ALL |
| 2 | RhAnnouncement | rh_announcement_isolation | ALL |
| 3 | RhAuditLog | rh_audit_isolation | ALL |
| 4 | RhCandidate | rh_candidate_isolation | ALL |
| 5 | RhCandidateEvent | rh_candidate_event_isolation | ALL |
| 6 | RhContract | rh_contract_isolation | ALL |
| 7 | RhDepartment | rh_department_isolation | ALL |
| 8 | RhDevice | rh_device_isolation | ALL |
| 9 | RhDocument | rh_document_isolation | ALL |
| 10 | RhDocumentTemplate | rh_doc_template_isolation | ALL |
| 11 | RhDocumentTemplateVersion | rh_doc_template_version_isolation | ALL |
| 12 | RhEmployee | rh_employee_isolation | ALL |
| 13 | RhEmployeeDeduction | rh_employee_deduction_isolation | ALL |
| 14 | RhJobOpening | rh_job_opening_isolation | ALL |
| 15 | RhLeaveRequest | rh_leave_isolation | ALL |
| 16 | RhMember | rh_member_isolation | ALL |
| 17 | RhNotification | rh_notification_isolation | ALL |
| 18 | RhOffboarding | rh_offboarding_isolation | ALL |
| 19 | RhPaymentBatch | rh_payment_batch_isolation | ALL |
| 20 | RhPaymentItem | rh_payment_item_isolation | ALL |
| 21 | RhPayrollRuleSet | rh_payroll_ruleset_isolation | ALL |
| 22 | RhPayrollRun | rh_payroll_run_isolation | ALL |
| 23 | RhPayslip | rh_payslip_isolation | ALL |
| 24 | RhPerfCriterion | rh_perf_criterion_isolation | ALL |
| 25 | RhPerformanceCycle | rh_performance_cycle_isolation | ALL |
| 26 | RhPerformanceReview | rh_performance_review_isolation | ALL |
| 27 | RhPerformanceReviewSelfAssessment | rh_performance_self_assessment_isolation | ALL |
| 28 | RhPosition | rh_position_isolation | ALL |
| 29 | RhSalaryChange | rh_salary_change_isolation | ALL |
| 30 | RhSettings | rh_settings_isolation | ALL |
| 31 | RhShift | rh_shift_isolation | ALL |
| 32 | RhTimeEntry | rh_time_entry_isolation | ALL |
| 33 | RhTrainingCourse | rh_training_course_isolation | ALL |
| 34 | RhTrainingEnrollment | rh_training_enrollment_isolation | ALL |

**3 policies AuthJwtRevocation** (exemplo de desenho correcto):

```
ajr_admin_all   ALL     PERMISSIVE  USING (current_setting('app.is_admin', true) = 'true')
ajr_self_select SELECT  PERMISSIVE  USING ("userId" = NULLIF(current_setting('app.user_id', true), ''))
ajr_self_insert INSERT  PERMISSIVE  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), ''))
```

### 2.4. Policies ausentes, duplicadas ou não aplicadas

| Situação | Quantidade | Detalhe |
|---|---|---|
| **Não aplicadas (existem só no `.sql`)** | **5** | `plan_application_read`, `platform_app_read`, `subscription_plan_read`, `tenant_application_isolation`, `tenant_subscription_isolation` — aparecem 0 vezes nas migrations; as 5 tabelas correspondentes (`PlanApplication`, `PlatformApplication`, `SubscriptionPlan`, `TenantApplication`, `TenantSubscription`) têm **RLS desligada** em staging |
| **Não aplicadas / não existentes no `.sql`** | **3** | `ajr_admin_all`, `ajr_self_select`, `ajr_self_insert` — existem nas migrations e em staging, mas **faltam no `.sql`** |
| **Duplicadas** | **0** | Nomes únicos; nenhuma tabela tem policy duplicada |
| **Migrations sem correspondência em staging** | **0** | 37 = 37 |
| **Policies inválidas / não compiláveis** | **0** | Todas `PERMISSIVE`; nenhuma com `cmd` inválido |
| **Tabelas com RLS e 0 policies** | **29** | 16 tenant + 13 globais (ver 4.3A.1 §3.3 e §3.6) |

### 2.5. Conclusão sobre o `prisma/rls-machine-platform.sql`

O ficheiro é um **rascunho desactualizado**, não a fonte de verdade:

- Está **incompleto**: não contém as 3 policies de `AuthJwtRevocation`.
- Está **desaplicado**: as 5 policies de plataforma nunca foram aplicadas.
- Está **em desacordo** com as migrations aplicadas (que são o mecanismo efectivo).

**Recomendação:** tratar as migrations como a única fonte de verdade; documentar o `.sql` como obsoleto; **não** alterá-lo nem executá-lo sem uma fase dedicada.

---

## 3. Role de migrations (`mf_migration`)

### 3.1. O problema

`prisma migrate` executa DDL: `CREATE TABLE`, `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`, `CREATE POLICY`, `DROP`, `ALTER TYPE`, etc.

Em PostgreSQL, **só o proprietário da tabela (ou um superuser) pode executar `ALTER TABLE`**. Portanto `mf_migration` tem de ser owner das tabelas — não há forma de contornar isso de forma limpa.

### 3.2. Distinção obrigatória

| Conceito | Significado | Implicação |
|---|---|---|
| **OWNER** (`relowner`) | Dono lógico da tabela | Pode ALTER/DROP/ENABLE RLS; **bypassa RLS se FORCE off** |
| **Membership** (`pg_auth_members`) | Um role é membro de outro | Herda privilégios; **não herda ownership** (só permite `SET ROLE`) |
| **LOGIN** | Pode abrir sessão | Necessário se a migration corre como ligação directa |
| **NOLOGIN** | Não abre sessão | Só via `SET ROLE` por outra role |
| **SUPERUSER** | Bypassa tudo | **Proibido** para este caso |
| **BYPASSRLS** | Bypassa RLS | **Proibido** para a app; irrelevante para migrations |

### 3.3. Opções avaliadas

| Opção | Descrição | Prós | Contras | Recomendação |
|---|---|---|---|---|
| **A — `mf_migration` owner, LOGIN** | A role é owner das 90 tabelas, com LOGIN usado só no CI | Simples; DDL funciona; app nunca usa esta role | Password/connection string existe — risco se vazar para o runtime | **RECOMENDADA** com controlos |
| **B — `mf_migration` owner, NOLOGIN + wrapper** | Owner sem LOGIN; CI liga como `mf_migration_runner` e faz `SET ROLE` | Nunca abre sessão directa; privilégio mínimo efectivo | Prisma não suporta `SET ROLE` nativamente → exige script wrapper | Alternativa válida |
| **C — membership em owner existente** | `mf_migration` membro de `machine_facturas_staging` | Sem mudança de ownership | Membership não dá DDL; precisaria de `SET ROLE` → não funciona com Prisma | **Rejeitada** |
| **D — `mf_migration` superuser** | Superuser completo | Funciona sempre | **Proibido** pelas regras de segurança | **Rejeitada** |

### 3.4. Configuração recomendada (Opção A)

| Propriedade | Valor | Justificação |
|---|---|---|
| `rolname` | `mf_migration` | Nome alinhado com `rls-staging-roles.sql` |
| `rolcanlogin` | **true** | Prisma precisa de ligação directa |
| `rolsuper` | **false** | Proibido |
| `rolbypassrls` | **false** | Proibido |
| `rolcreatebyren` | false | Não precisa de criar roles |
| Ownership | **todas as 90 tabelas** | Exigência DDL |
| Conexão | Apenas CI/migration runner; **nunca** runtime | Controlo operacional |
| Credencial | Secret do CI; rotação periódica | Mitigação de fuga |
| Uso pela app | **Nunca** | A app liga como `mf_app_nobypass` |

**Garantia-chave:** o facto de `mf_migration` ser owner **não** beneficia a aplicação — são ligações distintas. A protecção da app vem de `mf_app_nobypass` não ser owner e não ter BYPASSRLS.

### 3.5. O que `mf_migration` **não** deve ter

- `SUPERUSER` — proibido.
- `BYPASSRLS` — proibido.
- `CREATE DATABASE` — não necessário.
- `CREATE ROLE` — não necessário.
- Acesso à base de dados de produção — absolutamente fora de âmbito.

### 3.6. Consequência positiva

Com `mf_migration` como owner e `mf_app_nobypass` como role da app, **nenhum role de aplicação é proprietário de tabela** → RLS aplica-se a todo o tráfego da app, sem FORCE RLS.---

## 4. Os 26 chamadores a migrar

### 4.1. Fecho da classificação — de 50 para 26 sem sobreposição

| Classe | N | Definição | Migrar? |
|---|---|---|---|
| A — tenant com filtro manual | 16 | `where: { tenantId, ... }` inline, sem helper | **Sim → `runWithTenant`** |
| A (já correcto) | 1 | `api/plan/payment/route.ts` — já usa `runWithTenant` | Não |
| A+C — tenant + config global | 3 | `platformConfig` + tabela tenant | **Sim → `runWithTenant`** |
| C — global legítimo | 19 | só `PlatformConfig`/catálogos; sem dados de tenant | Não |
| D — admin de plataforma | 7 | cross-tenant ou global com authz admin (`requirePlatformPermission` / `getPlatformMember`) | **Sim → `runAsAdmin`** |
| E — token público | 3 | `/f/<token>`, `/r/<token>`, `invoice-share` | **Sim → policy pública (§5)** |
| F — autenticação | 1 | `lib/auth.ts` já usa `runWithRlsContext` | Não |
| **Total** | **50** | | **26** (+3 da classe E tratados em §5) |

**Verificação:** 16 + 1 + 3 + 19 + 7 + 3 + 1 = **50** ✔

**Nota sobre o número 26:** o valor 26 está correcto **com esta classificação** (autorização, não contagem anterior). A versão anterior do documento classificava mal `admin/layout.tsx` como D e subestimava D para 6; a reconciliação correcta é **16 + 3 + 7 = 26**.

### 4.2. Os 26 chamadores — caminho, operação, modelo, motivo, contexto

| # | Ficheiro | Operação(ões) | Modelo(s) | Motivo | Contexto actual |
|---|---|---|---|---|---|
| 1 | `src/app/(dashboard)/documentos/[id]/editar/page.tsx` | findFirst, findMany | businessDocument, customer, product | dados do tenant | `getTenantAccess()` + filtro inline |
| 2 | `src/app/(dashboard)/documentos/novo/page.tsx` | findMany | customer, product | dados do tenant | idem |
| 3 | `src/app/(dashboard)/documentos/page.tsx` | count, findMany | businessDocument, paymentReceipt | dados do tenant | idem |
| 4 | `src/app/(dashboard)/empresa/page.tsx` | findUnique | tenant | próprio tenant (`id = tenantId`) | `getSessionTenantId()` |
| 5 | `src/app/(dashboard)/invoices/[id]/page.tsx` | findFirst | invoice | `where: { id, tenantId }` | idem |
| 6 | `src/app/(dashboard)/invoices/drafts/[id]/edit/page.tsx` | findFirst, findMany, findUnique | companyBankAccount, customer, invoiceDraft, product, tenant | dados do tenant | idem |
| 7 | `src/app/(dashboard)/invoices/new/page.tsx` | findMany, findUnique | companyBankAccount, customer, product, tenant | dados do tenant | idem |
| 8 | `src/app/(dashboard)/invoices/page.tsx` | findMany | invoice, invoiceDraft | dados do tenant | idem |
| 9 | `src/app/(dashboard)/page.tsx` | count, findUnique | customer, invoiceDraft, product, tenant | dados do tenant | idem |
| 10 | `src/app/(dashboard)/reports/page.tsx` | findMany | customer, product, warehouse | dados do tenant | idem |
| 11 | `src/app/(dashboard)/stock/compras/[id]/page.tsx` | findFirst, findMany | product, purchaseOrder, warehouse | dados do tenant | idem |
| 12 | `src/app/(dashboard)/stock/compras/page.tsx` | findMany | purchaseOrder | dados do tenant | idem |
| 13 | `src/app/(dashboard)/stock/page.tsx` | findMany | product, stockMovement, warehouse | dados do tenant | idem |
| 14 | `src/app/(dashboard)/warehouses/page.tsx` | findMany | product, stockMovement, warehouse | dados do tenant | idem |
| 15 | `src/app/api/notifications/badge/route.ts` | count | invoice, invoiceDraft, rhContract | dados do tenant | `getSessionTenantId()` + `where: { tenantId }` |
| 16 | `src/app/api/search/route.ts` | findMany | customer, invoice, product, rhEmployee | dados do tenant | idem |
| 17 | `src/app/(dashboard)/layout.tsx` | findUnique | platformConfig, tenant | tenant próprio + config global | `getTenantAccess()` + filtro inline |
| 18 | `src/app/(dashboard)/pagamento/page.tsx` | findMany | planPayment, subscriptionPlan | pagamentos do tenant + catálogo | `tenantId` da sessão + filtro inline |
| 19 | `src/components/tool-page.tsx` | findUnique | platformConfig, tenant | tenant próprio + config global | `auth()` + `getTenantAccess()` |
| 20 | `src/app/admin/emails/actions.ts` | count, create, findMany, findUnique, update, updateMany | adminAuditLog, emailCampaign, emailCampaignRecipient, marketingPreference | **cross-tenant por desenho** | `requirePlatformPermission('emails.manage')` |
| 21 | `src/app/admin/emails/page.tsx` | count, findMany | emailCampaign, emailCampaignRecipient, emailDelivery, marketingPreference, platformTeamInvite, user | idem (métricas globais) | `requirePlatformPermission('emails.read')` |
| 22 | `src/app/admin/equipa/page.tsx` | findMany | platformTeamInvite | gestão de equipa da plataforma | `getPlatformMember()` |
| 23 | `src/lib/admin-actions.ts` | create, findMany, findUnique, update, deleteMany, upsert, count | adminAuditLog, planApplication, planPayment, platformApplication, platformConfig, subscriptionPlan, tenant, tenantApplication, tenantSubscription, user | **cross-tenant por desenho** (planos, tenants, subscrições) | `requirePlatformPermission` por operação |
| 24 | `src/lib/admin-data.ts` | count, findFirst, findMany, findUnique, groupBy | adminAuditLog, invoice, payment, planPayment, platformConfig, tenant, tenantSubscription, user | **cross-tenant por desenho** (relatórios da plataforma) | `requirePlatformPermission` |
| 25 | `src/lib/admin-planos.ts` | create, findMany, findUnique | adminAuditLog, platformApplication, subscriptionPlan | gestão de planos | `requirePlatformPermission` |
| 26 | `src/lib/team-invite-actions.ts` | create, findUnique, update, updateMany | adminAuditLog, platformTeamInvite, user | convites da plataforma | `requirePlatformPermission` |

**Nota de classificação:**
- `src/app/admin/layout.tsx` (guard + `platformConfig.findUnique`) classifica-se como **C** — acesso global legítimo, sem dados de tenant nem de admin. Fica fora dos 26.
- `src/app/api/plan/payment/route.ts` — já usa `runWithTenant` correctamente; fora dos 26.
- `src/lib/auth.ts` — já usa `runWithRlsContext`; fora dos 26.

### 4.3. Os 24 que NÃO migram (e porquê)

| Classe | Nº | Exemplos | Motivo |
|---|---|---|---|
| C | 19 | academia/*, ferramentas/* (11), guias/* (3), inicio, platform-ad, admin/layout | só `PlatformConfig`/catálogos; sem dados de tenant |
| A (já correcto) | 1 | api/plan/payment/route.ts | já `runWithTenant` |
| F | 1 | src/lib/auth.ts | já `runWithRlsContext` |
| E | 3 | f/[token], r/[token], invoice-share | política pública — §5 |
| **Total** | **24** | | |

**Verificação:** 26 + 24 = **50** ✔

### 4.4. Contexto de execução desejado após migração

| Classe | Destino | GUC definido | Acesso resultante |
|---|---|---|---|
| A (16) | `runWithTenant(tenantId, fn)` | `app.tenant_id=<id>`, `app.user_id=<uid>`, `app.is_admin=false` | só linhas do próprio tenant |
| A+C (3) | `runWithTenant` | idem + políticas de leitura global | tenant + catálogos |
| D (7) | `runAsAdmin(fn, ctx, PRIVILEGED_RLS)` | `app.is_admin=true` | leitura/escrita global autorizada |
| E (3) | função `SECURITY DEFINER` | sem GUC de tenant | leitura pública por token |

---

## 5. Links públicos — solução para `/f/<token>` e `/r/<token>`

### 5.1. O que as rotas fazem hoje

**`src/app/f/[token]/page.tsx` (factura partilhada):**

```
prisma.invoice.findUnique({ where: { shareToken: token },
  include: { customer: true, items: ..., tenant: { select: {...} }, payments: ... } })
```

**`src/app/r/[token]/page.tsx` (recibo partilhado):** análogo sobre `paymentReceipt.shareToken`.

**`src/lib/invoice-share.ts`** cria/renova o token (`randomBytes(24)`, 30 dias, só facturas não-DRAFT) e é chamado com `auth()` + `tenantId` da sessão — **já correcto**.

### 5.2. O problema sob NOBYPASSRLS

Sem `app.tenant_id` definido, uma role NOBYPASSRLS obtém **0 linhas** em `Invoice`, `InvoiceItem`, `Customer`, `Payment`, `Tenant`. As páginas públicas deixam de funcionar.

### 5.3. Opções avaliadas

| Opção | Descrição | Prós | Contras | Veredicto |
|---|---|---|---|---|
| **A — Policy por GUC de token** | `CREATE POLICY invoice_public_share ON "Invoice" FOR SELECT USING (shareToken IS NOT NULL AND shareToken = NULLIF(current_setting('app.share_token', true), ''))` + 4 policies análogas (InvoiceItem via EXISTS, Customer, Tenant, Payment) | Sem funções novas; comportamento próximo do actual | **Exige que a app defina o GUC** em cada pedido público; 5 policies; expõe a linha completa; sem validação de expiração na policy | Viável, mas frágil |
| **B — SECURITY DEFINER dedicada** | Função `public.shared_invoice_by_token(text) RETURNS jsonb`, `SECURITY DEFINER`, `search_path = public, pg_temp`, owner = `mf_migration`, executada por `mf_app_nobypass` via `$queryRaw` | **Mínimo privilégio**; campos exactos; **valida expiração e rascunho dentro da função**; um único ponto de auditoria; nenhuma policy adicional | Função nova (DDL); exige migration; `EXECUTE` tem de ser revogado de PUBLIC e concedido só a `mf_app_nobypass` | **RECOMENDADA** |
| **C — Role pública separada** | Role `mf_public` com LOGIN, usada só nas rotas públicas | Simples conceptualmente | Segundo pool de ligações; credencial extra; ainda exige policies | Rejeitada |
| **D — Manter como está (owner)** | Não fazer nada | Zero trabalho | **Anula todo o objectivo da fase** | Rejeitada |

### 5.4. Recomendação — Opção B (SECURITY DEFINER), com salvaguardas

```sql
-- Desenho (não aplicado nesta fase)
CREATE OR REPLACE FUNCTION public.shared_invoice_by_token(p_token text)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'number', i."number", 'type', i."type", 'status', i."status",
    'total', i."total", 'issuedAt', i."issuedAt", 'dueDate', i."dueDate",
    'currency', i."currency",
    'tenant', jsonb_build_object('name', t."name", 'nif', t."nif", 'address', t."address",
                                 'legalName', t."legalName", 'email', t."email", 'phone', t."phone"),
    'customer', jsonb_build_object('name', c."name", 'nif', c."nif"),
    'items', (SELECT jsonb_agg(jsonb_build_object('description', it."description", 'quantity', it."quantity",
                                                  'unitPrice', it."unitPrice", 'total', it."total"))
              FROM "InvoiceItem" it WHERE it."invoiceId" = i."id"),
    'confirmedPayments', (SELECT coalesce(sum(p."amount"), 0) FROM "Payment" p
                          WHERE p."invoiceId" = i."id" AND p."status" = 'CONFIRMED')
  )
  FROM "Invoice" i
  JOIN "Tenant" t ON t."id" = i."tenantId"
  JOIN "Customer" c ON c."id" = i."customerId"
  WHERE i."shareToken" = p_token
    AND i."shareToken" IS NOT NULL
    AND (i."shareExpiresAt" IS NULL OR i."shareExpiresAt" > now())
    AND i."status" <> 'DRAFT';
$$;

REVOKE ALL ON FUNCTION public.shared_invoice_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shared_invoice_by_token(text) TO mf_app_nobypass;
```

**Salvaguardas obrigatórias:**

| Salvaguarda | Motivo |
|---|---|
| `search_path = public, pg_temp` | Impede sequestro de nomes por objectos temporários |
| Parâmetro único `p_token text` | Sem SQL dinâmico nem concatenação |
| Validação dentro da função (expiração, não-DRAFT, token não-nulo) | Regras de negócio não dependem do cliente |
| `REVOKE ... FROM PUBLIC` + `GRANT EXECUTE ... TO mf_app_nobypass` | Só a app pode executar |
| Owner = `mf_migration` | Nunca a role da app |
| `STABLE` (ou `IMMUTABLE` não — lê dados) | Permite optimização de plano |
| Log/audit opcional | Não obrigatório |
| Devolver `jsonb` com campos mínimos | Não expõe colunas internas (`shareToken`, `tenantId`, `customerId`) |

### 5.5. Riscos da opção B e mitigação

| Risco | Severidade | Mitigação |
|---|---|---|
| Execução privilegiada por engano | P2 | Owner = mf_migration; revoke PUBLIC; grant mínimo |
| Função devolve demasiados campos | P2 | `jsonb_build_object` com lista explícita |
| Token adivinhado por força bruta | P3 | Token já tem 192 bits de entropia; rate-limit na app |
| Função usada como oráculo | P3 | Resposta binária (encontrado/não encontrado) |
| Migration necessária | P2 | `prisma migrate` com `mf_migration` (§3) |

### 5.6. Fallback (Opção A) sem função

Se não for autorizada uma migration para a função, usar a Opção A com **5 policies** e a app a definir `SET LOCAL app.share_token = '<token>'` antes da query. Mais simples, menos seguro, mas funciona.

**Decisão necessária do utilizador:** Opção B (recomendada, exige migration) vs Opção A (sem migration, menos segura).

---

## 6. Ordem de execução — confirmação

### 6.1. A criação das roles não altera a ligação actual

**Confirmado.** A aplicação liga-se via `DATABASE_URL`/`DIRECT_URL` (hoje `machine_facturas_staging`, owner). Criar `mf_app_nobypass`, `mf_migration`, `mf_rls_test` **não altera** esse valor. Até que a variável seja alterada (numa fase separada e autorizada), nada muda para a app.

### 6.2. Nenhuma troca de role antes das policies

**Ordem obrigatória:**

```
4.3B  criar roles (não afeta a app)
4.3C  policies nas 29 tabelas sem policy          ← a app continua a funcionar
4.3D  RLS nas 19 sem RLS (incl. RhDocumentDraft)   ← idem
4.3E  robustez (NULLIF) + catálogos read-only
4.3F  migrar 16 A + 3 A+C
4.3G  migrar 7 D
4.3H  links públicos (Opção B)
4.3I  testes de isolamento (2 tenants)
4.3J  regressão completa
4.3K  trocar DATABASE_URL para mf_app_nobypass     ← ÚLTIMO, só após 4.3I/J
```

**Regra absoluta:** a troca de ligação (`DATABASE_URL`) para `mf_app_nobypass` é a **última** acção e só após todos os testes passarem.

### 6.3. A role de testes não tem privilégios superiores

| Propriedade | `mf_app_nobypass` | `mf_rls_test` |
|---|---|---|
| SUPERUSER | não | não |
| BYPASSRLS | não | não |
| Owner de tabelas | não | não |
| LOGIN | NOLOGIN | NOLOGIN |
| Privilégios | SELECT/INSERT/UPDATE/DELETE + catálogos read | **idênticos** |

**`mf_rls_test` não tem nenhum privilégio que `mf_app_nobypass` não tenha.** Serve apenas para `SET ROLE` em testes.

### 6.4. A aplicação mantém os acessos globais legítimos

Após 4.3C, a role `mf_app_nobypass` terá:

| Recurso | Política proposta | Acesso |
|---|---|---|
| PlatformConfig | `platform_config_read` (SELECT true) + `platform_config_write` (is_admin) | **read para todos**, write admin |
| Tenant | `tenant_read` (próprio tenant) + `tenant_admin` (is_admin) | próprio tenant |
| SubscriptionPlan, PlanApplication, PlanCapability, PlanLimit, PlatformApplication, AdUnlock | `<t>_read` (SELECT true) | read para todos |
| Account, Session, VerificationToken, EmailActionToken, EmailRequestLimit | `<t>_auth_all` (userId ou is_admin) | auth flow |
| AdminAuditLog, PlatformTeamInvite, EmailCampaign*, MarketingPreference | `<t>_admin` (is_admin) | admin |
| InvoiceItem | via policy de `Invoice` (E3) | via app |

**Logo, as páginas públicas (pontas de lança, academia, ferramentas, guias, início) continuam a funcionar sem alteração.**---

## 7. Critérios de aceitação — testes que provam o isolamento

### 7.1. Matriz de testes (30)

| # | Categoria | Teste | Método | Passa se |
|---|---|---|---|---|
| T-01 | Isolamento | Tenant A lê os seus próprios registos | `SET ROLE mf_app_nobypass; SET LOCAL app.tenant_id='A'; SELECT count(*) FROM "RhEmployee"` | count = n_A |
| T-02 | Isolamento | Tenant A **não** lê registos de B | idem com filtro `tenantId='B'` | count = 0 |
| T-03 | Isolamento | Tenant B simétrico | idem com `app.tenant_id='B'` | count = n_B |
| T-04 | Isolamento | Contexto ausente | `RESET app.tenant_id; SELECT count(*)` | count = 0 |
| T-05 | Isolamento | `app.tenant_id=''` | `SET LOCAL app.tenant_id=''; SELECT count(*)` | count = 0 (NULLIF) |
| T-06 | Isolamento | INSERT com tenantId alheio | `SET LOCAL app.tenant_id='A'; INSERT ... tenantId='B'` | **erro** (WITH CHECK) |
| T-07 | Isolamento | UPDATE de registo de B | `SET LOCAL app.tenant_id='A'; UPDATE "RhEmployee" SET ... WHERE "tenantId"='B'` | **0 linhas** |
| T-08 | Isolamento | DELETE de registo de B | idem | **0 linhas** |
| T-09 | Isolamento | INSERT cross-tenant em Invoice | idem | **erro** |
| T-10 | Isolamento | Transacção concorrente A vs B | 2 sessões simultâneas | cada uma vê só o seu |
| T-11 | Auth | Login com password correcta | POST `/api/auth/callback/credentials` | 200 + sessão |
| T-12 | Auth | Login com password errada | idem | 401/redirect |
| T-13 | Auth | Sessão sem `tenantId` válido | token forjado | rejeitado |
| T-14 | Auth | `Session` acessível ao dono | SELECT com `app.user_id=<uid>` | 1 linha |
| T-15 | Auth | `Session` inacessível a outro | `app.user_id=<outro>` | 0 linhas |
| T-16 | Facturação | Criar factura no tenant A | POST via API | 201 |
| T-17 | Facturação | Listar facturas de A | GET `/api/invoices` | só facturas de A |
| T-18 | Facturação | Cliente B invisível para A | GET `/api/invoices?...` | 0 linhas de B |
| T-19 | Facturação | Exportar CSV sem vazamento | GET export | sem linhas de B |
| T-20 | Estoque | Movimento de stock isolado | POST `/api/stock/movements` | 201; visível só em A |
| T-21 | Estoque | `StockMovement` de B invisível | SELECT | 0 |
| T-22 | Pagamentos | Registar pagamento em A | POST | 201 |
| T-23 | Pagamentos | `Payment` de B invisível | SELECT | 0 |
| T-24 | RH | Criar funcionário em A | POST `/api/rh/employees` | 201 |
| T-25 | RH | Funcionário de B invisível | GET `/api/rh/employees` | 0 de B |
| T-26 | RH | `RhDocumentDraft` isolada | SELECT com `app.tenant_id='A'` | só rascunhos de A |
| T-27 | Links públicos | `/f/<token-válido>` | GET | 200, factura visível |
| T-28 | Links públicos | `/f/<token-inválido>` | GET | 404 |
| T-29 | Links públicos | `/f/<token-expirado>` | GET | 404 / mensagem de expiração |
| T-30 | Admin | Página de plataforma com `is_admin=true` | GET `/admin` | 200 |
| T-31 | Admin | Página de plataforma sem `is_admin` | GET `/admin` | redirect / erro |

**Totais:** 31 testes (T-01..T-31). 30 mínimos exigidos; T-31 adicional.

### 7.2. Testes de integridade de regressão (obrigatórios)

| Teste | Comando | Passa se |
|---|---|---|
| Suíte Vitest | `npm test` | 505+ passam |
| TypeScript | `npx tsc --noEmit` | 0 erros |
| ESLint | `npm run lint` | 0 erros |
| Build | `npm run build` | OK |
| Etapa A intocada | diff `src/lib/rh-payroll.ts`, `src/components/rh/payroll-manager.tsx`, `src/app/api/rh/payroll/` | **vazio** |
| V1/V2 intocados | diff `src/lib/safe-file-path.ts`, `src/lib/rh-salary-guard.ts`, `src/lib/rh-policy.ts` | só os ficheiros autorizados nas fases anteriores |

### 7.3. Critério de aceitação global

A Fase 4.3 só é aceite se:

1. T-01..T-31 passam **com a role `mf_app_nobypass`** (não com o owner);
2. A suíte de regressão passa;
3. `prisma migrate` continua a funcionar com `mf_migration`;
4. Nenhum dado preexistente é alterado;
5. A Etapa A não é tocada.

---

## 8. Confirmação de conformidade

| Restrição | Estado |
|---|---|
| Sem CREATE ROLE / GRANT / REVOKE | CUMPRIDO |
| Sem ALTER TABLE nem policies | CUMPRIDO |
| Sem INSERT / UPDATE / DELETE | CUMPRIDO |
| Sem alteração de código, schema, migrations | CUMPRIDO |
| Sem operações Git | CUMPRIDO |
| Sem acesso a produção | CUMPRIDO |
| Etapa A intocada | CUMPRIDO |
| Documentos pessoais preservados | CUMPRIDO |
| Alterações locais preservadas | CUMPRIDO |

**Comandos read-only executados:** SELECT sobre `pg_class`, `pg_policies`, `pg_roles`, `pg_auth_members`, `information_schema.*`; `version()`; `current_user`; `current_setting(...)`.

---

## 9. Conclusões

1. **As 37 policies de staging são exactamente as 37 declaradas nas migrations** — correspondência 1:1, sem duplicados nem lacunas. As "35" eram tabelas; as "39" do `.sql` incluíam 5 policies de plataforma que **nunca foram aplicadas**.
2. **`mf_migration` tem de ser owner** das tabelas (exigência de `ALTER TABLE`); isso não compromete a app, que usará `mf_app_nobypass`.
3. **26 chamadores a migrar** = 16 A + 3 A+C + 7 D. Os restantes 24 ficam como estão.
4. **Links públicos** exigem `SECURITY DEFINER` (Opção B) ou policy por GUC (Opção A); a Opção B é a recomendada e exige uma migration dedicada.
5. **A troca de ligação para `mf_app_nobypass` é a última acção**, só após policies + testes.
6. **Nada foi executado.** Aguarda autorização expressa para a Fase 4.3B.

**Não foi iniciada a Fase 4.3B.**
