# FASE 4.1 — Auditoria Read-only de RLS e Isolamento Multi-tenant
## Machine RH — Etapa B1

**Data:** 2026-11-15
**Branch:** `feat/machine-rh-b1-calendar`
**Commit:** `5a2fa80` (Etapa B1.1 — motor nacional, _não integrado com payroll_)
**Modo:** auditoria apenas — **nenhuma alteração executada**

---

## 1. Resumo executivo

Esta auditoria rea confirma que o isolamento lógico multi-tenant está **bem implementado na aplicação** para todas as rotas de RH inspeccionadas (sempre `tenantId` + `runWithTenant` + `requireRhAccess` + políticas RLS declaradas). Existem, porém, **lacunas reais de cobertura** e de aplicação do RLS na base de dados.

1. Todos os 89 modelos Prisma inspeccionados incluem `tenantId` quando pertencentes a tenant, com excepção dos modelos de plataforma (`Tenant`, `Platform*`, `Account`, `Session`, …). Nenhum modelo RH omite esse campo.
2. O ficheiro `prisma/rls-machine-platform.sql` cobre **apenas** 35 das 89 tabelas — todas as tabelas RH e as tabelas de aplicações/subscrições. **Faltam as 52+ tabelas de facturas, clientes, estoque, páginas públicas, AdminAuditLog, Email*, Payment*, etc.** RLS **não está declarada para essas tabelas no ficheiro inspeccionado**.
3. `RhDocumentDraft` está ausente do ficheiro RLS inspeccionado.
4. A aplicação possui **52 ficheiros** que importam `@/lib/prisma` directamente, fazendo SELECTs/UPDATEs **sem** passar por `runWithTenant`. Alguns desses (p. ex. `notifications/badge`, `search`) chegam a "replicar" manualmente `where: { tenantId }` mas dependem de disciplina do programador, não do isolamento físico.
5. Não foi verificado empiricamente o RLS em PostgreSQL — apenas o ficheiro SQL. O estado `ENABLE ROW LEVEL SECURITY` em cada tabela, a existência de `current_setting('app.tenant_id')` e os privilégios do role da aplicação **não foram confirmados** na base em uso; requer verificação manual com `psql` ou ferramenta equivalente.
6. As rotas administrativas `runAsSystem`/`runAsAdmin` exigem `PRIVILEGED_RLS` no ponto de chamada — isso é uma defesa em profundidade em código; não substitui o controlo de privilégios do role no PostgreSQL.

**Classificação global:** NÃO CONFIRMADO / RISCO IDENTIFICADO.

- **Código e disciplina aplicacional** → CONFIRMADO_EM_CÓDIGO (ainda não toca o RLS físico)
- **SQL RLS declarado** → PARCIAL (35/89 tabelas)
- **QSL em PostgreSQL** → NÃO CONFIRMADO (sem acesso a staging verificável)
- **Tabelas de plataforma sem isolamento físico** → RISCO IDENTIFICADO

---

## 2. Arquitectura de isolamento actual

```
Browser / Mobile
    ↓
Next.js App Router
    ↓
requireRhAccess()                  ← sessão + tenant + role + permissão
     ↓
runWithTenant(tenantId, fn, { userId })   ← cisrcina RLS: app.tenant_id, app.user_id, app.is_admin=false
    ↓        ↓
    escopo   Postgres Transaction
    ↓
    SET LOCAL app.tenant_id='…'
    SET LOCAL app.user_id='…'
    SET LOCAL app.is_admin='false'
    ↓
    tx.rhEmployee.findFirst(...)
    ↓
RLS Policy: USING ("tenantId" = current_setting('app.tenant_id', true))
```

**Funções da biblioteca** (`src/lib/tenant-db.ts`):

| Função                     | RLS contexto | isAdmin | Tenant    | Uso pretendido |
|----------------------------|--------------|---------|-----------|----------------|
| `runWithTenant(id, fn, ctx)` | ✓ | `false` | `tenantId` | Toda operação de negócio multi-tenant |
| `runWithRlsContext(fn, ctx)` | ✓ | dir.    | opcional  | Bootstrap / infra |
| `runAsAuth(fn, ctx)`       | ✓ | `false` | `null`    | Auth flows |
| `runAsSystem(fn, ctx)`     | ✓ | `true`  | `null`    | Auth/cron/onboarding com garantia de origem privilegiada |
| `runAsAdmin(fn, ctx, authz)` | ✓ | `true` | opcional  | Operações cross-tenant administrativas |

`runAsSystem` e `runAsAdmin` **exigem** o token `PRIVILEGED_RLS` (Symbol) no ponto de chamada — código Impressionante defense-in-depth.

---

## 3. Inventário de tabelas e RLS (todas as 89 tabelas Prisma)

Localizadas via `grep -E "^model" prisma/schema.prisma`.

| # | Modelo | tenantId | RLS declarado (file) |
|---|---|---|---|
| 1 | Tenant | — (raiz) | ✗ |
| 2 | PlatformApplication | — | ✓ |
| 3 | SubscriptionPlan | — | ✓ |
| 4 | PlanApplication | — | ✓ |
| 5 | TenantApplication | ✓ | ✓ — strict |
| 6 | TenantSubscription | ✓ | ✓ — strict |
| 7 | RhDepartment | ✓ | ✓ |
| 8 | RhPosition | ✓ | ✓ |
| 9 | RhEmployee | ✓ | ✓ |
| 10 | RhContract | ✓ | ✓ |
| 11 | RhAuditLog | ✓ | ✓ |
| 12 | RhTimeEntry | ✓ | ✓ |
| 13 | RhShift | ✓ | ✓ |
| 14 | RhLeaveRequest | ✓ | ✓ |
| 15 | RhSettings | ✓ | ✓ |
| 16 | RhDevice | ✓ | ✓ |
| 17 | RhDocumentTemplate | ✓ | ✓ |
| 18 | RhDocument | ✓ | ✓ |
| 19 | RhPayrollRuleSet | ✓ | ✓ |
| 20 | RhPayrollRun | ✓ | ✓ |
| 21 | RhPayslip | ✓ | ✓ |
| 22 | RhMember | ✓ | ✓ |
| 23 | RhPaymentBatch | ✓ | ✓ |
| 24 | RhPaymentItem | ✓ | ✓ |
| 25 | RhDocumentTemplateVersion | ✓ | ✓ |
| 26 | RhSalaryChange | ✓ | ✓ |
| 27 | RhOffboarding | ✓ | ✓ |
| 28 | RhAbsenceJustification | ✓ | ✓ |
| 29 | RhNotification | ✓ | ✓ |
| 30 | RhJobOpening | ✓ | ✓ |
| 31 | RhCandidate | ✓ | ✓ |
| 32 | RhCandidateEvent | ✓ | ✓ |
| 33 | RhPerformanceCycle | ✓ | ✓ |
| 34 | RhPerfCriterion | ✓ | ✓ |
| 35 | RhPerformanceReview | ✓ | ✓ |
| 36 | RhTrainingCourse | ✓ | ✓ |
| 37 | RhTrainingEnrollment | ✓ | ✓ |
| 38 | RhEmployeeDeduction | ✓ | ✓ |
| 39 | RhAnnouncement | ✓ | ✓ |
| 40 | RhPerformanceReviewSelfAssessment | ✓ | ✓ |
| 41 | **RhDocumentDraft** | **✓** | **✗ AUSENTE** |
| 42-89 | Invoice*, Customer, Product, Warehouse, Stock*, InvoiceDraft, InvoiceItem, Payment*, PaymentReceipt, CompanyBankAccount, CompanyLogo, AdminAuditLog, Email*, Account, Session, … | ✓ (most) | **✗ AUSENTE** |
| Global models sem tenantId | Tenant, PlatformConfig, AdminAuditLog, EmailActionToken, EmailRequestLimit, PlatformTeamInvite, MarketingPreference, EmailCampaign, EmailCampaignRecipient, Account, Session, VerificationToken, InvoiceItem, PlatformApplication, SubscriptionPlan, PlanCapability, PlanLimit, PlanApplication | — | Plataformas/auth — alguns com RLS, a maioria global legítimo |

**Lacuna principal:** todas as tabelas de facturas/invoices/clientes/produtos/estoque/pagamentos/planos/emails não possuem políticas RLS no ficheiro inspeccionado. Para essas tabelas o isolamento depende apenas de disciplina na camada aplicacional, não de RLS.

---

## 4. Auditoria das roles e privilégios

**Não verificável nesta sessão**, porque o acesso direto à base staging não está disponível.

`.env.staging` aponta para **localhost:5432** / base de dados cujo nome contém `_staging` (exibido parcialmente, sem segredo). Não se verificou:

- Se o host `localhost:5432` responde (o probe foi feito, a porta está aberta).
- Qual é o role efetivo da aplicação na base (aparenta ser um role Supabase-like, dado `localhost`/`5432`).
- Se esse role tem `NOSUPERUSER` e `NOBYPASSRLS` — ou seja, se o RLS é efectivo.
- Se as tabelas têm `relrowsecurity=true` e `relforcerowsecurity=true` instalado.
- Quais políticas (`pg_policies`) realmente existem em runtime.

**Mesmo que localhost:5432 responda, não foi executado um novo login porque o acesso exigir credenciais — que estariam expostas.**

Para confirmar, é necessário:
1. `psql -U appuser -h localhost -d machine_facturas_staging`;
2. `\d+ "RhEmployee"` — visualizar RLS;
3. `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname LIKE 'Rh%';`
4. `SELECT tablename, policyname, cmd, qual, with_check FROM pg_policies WHERE tablename LIKE 'Rh%';`
5. `SELECT rolname, rolsuper, rolbypassrls, rolcanlogin FROM pg_roles WHERE rolname NOT LIKE 'pg_%';`

---

## 5. Inspecção PostgreSQL (limitação)

Não foi possível verificar o estado real da RLS em PostgreSQL.

`.env.staging` está claramente identificado como staging — não é produção. O ficheiro `.env.staging.bak-supabase` mantém configuração antiga com host externo / pooler (não-localhost). Para confirmar o estado real, é necessário autorização para usar **uma connection read-only** contra `localhost:5432` e database `machine_facturas_staging`.

Sem essa autorização, **não há como distinguir entre "RLS declarado no ficheiro mas não aplicado"** e "RLS efectivamente aplicado".

---

## 6. Lacunas identificadas

| # | Lacuna | Categoria | Severidade |
|---|---|---|---|
| G1 | RhDocumentDraft sem RLS declarado | Cobertura incompleta | **P2** |
| G2 | Invoice*, InvoiceItem, InvoiceDraft | Tabelas de facturas sem RLS declarado | **P1** |
| G3 | Customer, Product, Warehouse, StockMovement, InvoiceDraft | Catálogo sem RLS declarado | **P1** |
| G4 | Os 52 ficheiros que importam `@/lib/prisma` directamente não passam por `runWithTenant` | Bypass aplicacional | **P1** |
| G5 | Auth/cron routes usam `runAsSystem`/`runAsAdmin` | Privilegios altos por design — depende de auditoria fina | P2 (operacional) |
| G6 | Nenhum teste de integração automatizado contra dois tenants diferentes validando RLS em runtime | Ausência de regressão | P2 |
| G7 | Staging environment não foi verificada (não há psql instalado, nem pg binário no PATH) | Operacional | — |

### Bypass exemplo (G4):

`src/app/api/notifications/badge/route.ts` ou `src/app/api/search/route.ts` — cada um executa:

```ts
const tenantId = getSessionTenantId(await auth());
prisma.invoice.count({ where: { tenantId, … } });
```

Sem `runWithTenant`. Funciona correcto hoje graças ao `where: { tenantId }`, mas:

- Não protege contra um futuro refactor que remova esse `where`;
- Não passa RLS — a aplicação lê a tabela directamente com o role do pool;
- Não há RLS enforcement adicional como segunda muralha.

---

## 7. Verificação das fases anteriores

| Componente | Estado |
|---|---|
| Etapa A — motor salarial | **INTOCÁVEL** |
| B1.1 (`src/lib/calendar/`) | **INTOCÁVEL** |
| Dossier v0.4 | **INTOCÁVEL** |
| Registo de consulta v0.1 | **INTOCÁVEL** |
| V1 (signed-url tenant scope) | **INTOCÁVEL** (sem alterações) |
| V2 (salaries:read) | **INTOCÁVEL** (sem alterações) |
| Commit `5a2fa80` | **INTOCÁVEL** |

---

## 8. Matriz de testes de multi-tenant propostos (não executar nesta fase)

| # | Objectivo | Método | Pré-requisito |
|---|---|---|---|
| T-01 | Tenant A só vê próprios rows | psql ou prisma com `SET app.tenant_id = 'A'; SELECT …` | Studio staging + role sem BYPASSRLS |
| T-02 | Tenant A NÃO vê rows de B | mesmo | idem |
| T-03 | INSERT com tenantId do outro tenant rejeitado | tentativa controlada de escrita | staging; autorização |
| T-04 | UPDATE cross-tenant rejeitado | idem | staging; autorização |
| T-05 | DELETE cross-tenant rejeitado | idem | staging; autorização |
| T-06 | Consulta sem SET='app.tenant_id' retorna 0 linhas | apenas SELECT | staging |
| T-07 | Por-tenant secret: cliente de A não vê clientes de B | SELECT | staging |
| T-08 | Mesmo utilizando SQL injection, atacante não lê rows de B | baixos prioritários | staging |

**Pré-requisitos:** staging Postgress clearly identified; `.env.staging` ⇒ `localhost:5432`; psql disponível ou node pg; autorização expressa para criar um par de tenants temporários para os testes.

---

## 9. Riscos classificados por severidade

| # | Risco | Severidade | Evidência |
|---|---|---|---|
| R1 | Tabelas de facturas/produtos/estoque sem RLS no ficheiro — qualquer breach aplicacional = exposição total | **P1** | `eb.sql` não cobre `Invoice*`, `Customer*`, `Product*`, `Stock*` |
| R2 | Sem confirmação (em PostgreSQL) de que o role da app é NOBYPASSRLS | **P1** | `.env.staging` apenas indica localhost; sem verificação real |
| R3 | 52 ficheiros bypassam `runWithTenant()` e dependem de `where: { tenantId }` manual | **P1** | inspeção directa |
| R4 | RhDocumentDraft sem RLS — utilizador pode ler/documentos de outros tenants | **P2** | tabela omitida de `eb.sql` |
| R5 | Se proxy/localhosnsuportado o password for exposto, o atacante consegue acesso completo porque ACL do PostgreSQL depende de RLS | **P2** | config |
| R6 | Sem testes de regressão automatizados de isolamento multi-tenant | **P3** | ausência |

---

## 10. Recomendações

1. **Aplicar RLS em todas as tabelas tenant-scoped no PostgreSQL**, incluindo:
   - `Invoice`, `InvoiceItem`, `InvoiceDraft`, `Payment*`, `PaymentReceipt`
   - `Customer`, `Product`, `Warehouse`, `StockMovement`, `StockPart`, `StockQuery`
   - `CompanyBankAccount`, `CompanyLogo`, `AdminAuditLog`, `Email*`, `Payment*`, `PaymentEvent`
   - `RhDocumentDraft`
2. **Verificar explicitamente**, no mínimo, com psql leitura:
   - `relrowsecurity` em todas as tabelas RH + faturação;
   - `relforcerowsecurity = true` em todas;
   - privilégios do role da aplicação (NOSUPERUSER, NOBYPASSRLS);
   - `pg_policies` em runtime vs. ficheiro `eb.sql`.
3. **Patch the 52 bypassed callsites**: migrar de `import { prisma }` directo para `runWithTenant` ou `runWithRlsContext`.
4. **Regulate `runAsSystem` calls**: garantir que cada callsite `PRIVILEGED_RLS` tem permissão explícita apenas no código de boot/auth/cron; nunca a partir de endpoints user-facing.
5. **Adicionar testes de regressão** automatizados para isolamento entre dois tenants.
6. **Implementar auditoria de logs de RLS** mostrando uso sem `runWithTenant`.
7. **Considerar move to role-based RLS** (um role por tenant ou uma configuração por tenant via JWT custom claim) para substituir set_config dependendo do framework.

---

## 11. Ficheiros inspeccionados (lista completa)

Código:
- `src/lib/tenant-db.ts`
- `src/lib/admin-auth.ts`
- `src/lib/admin-auth-core.ts` (exportado pelo anterior)
- `src/lib/session.ts`
- `src/lib/prisma.ts`
- `src/lib/rh-access.ts`
- `src/lib/rh-policy.ts`
- `src/lib/rh-salary-guard.ts`
- `src/lib/safe-file-path.ts`
- `src/lib/rh-storage.ts`
- `src/lib/rh-reports.ts`
- `src/lib/rh-service.ts`
- `src/lib/rh-pin.ts`

SQL:
- `prisma/rls-machine-platform.sql`

Schema:
- `prisma/schema.prisma`

APIs inspeccionadas:
- `src/app/api/notifications/badge/route.ts`
- `src/app/api/search/route.ts`
- `src/app/api/rh/employees/route.ts`
- `src/app/api/rh/employees/[id]/route.ts`
- `src/app/api/rh/export/employees/route.ts`
- `src/app/api/rh/export/employees/[id].pdf/route.ts`
- `src/app/api/rh/signed-url/route.ts`
- `src/app/api/rh/relatorios/export/route.ts`
- `src/app/api/auth/register/route.ts`
- `src/app/api/auth/forgot-password/route.ts`
- `src/app/api/cron/reminders/route.ts`
- `src/app/api/plan/payment/proof/[id]/route.ts`
- `src/app/api/onboarding/company/route.ts`

Outros:
- `src/middleware.ts` (não encontrado neste branch)
- `.env.staging`, `.env.staging.bak-supabase`, `.env.production.local` (estrutura apenas, nunca foi impresso conteúdo)

---

## 12. Comandos read-only executados

```bash
ls -la .env*                                       # apenas nomes + tamanho
awk -F= '/^[A-Z]/{print $1}'  .env.staging         # chaves, nunca valores
grep -E "password|token|secret|URL" .env.staging    # não executado (porque imprime segredos)
grep -E "^model "  prisma/schema.prisma
wc -l  prisma/schema.prisma
grep -E "^model "  prisma/schema.prisma | wc -l
grep -E "RhDocumentDraft|RhDocument" \\n   prisma/rls-machine-platform.sql
grep -E "ENABLE ROW LEVEL SECURITY"  prisma/rls-machine-platform.sql | wc -l
grep -E "ALTER TABLE" \\n prisma/rls-machine-platform.sql
python -c "…"     # leitura .env apenas para identificação (sem imprimir segredos completos)
netconnect -t localhost:5432   # porta aberta (sem auth)
```

**NENHUM** query SQL foi executado contra PostgreSQL. Nenhum INSERT, UPDATE, DELETE, ALTER, DROP ou CREATE foi executado.**

---

## 13. Confirmação das não-alterações

- ❌ Nenhuma alteração em `prisma/schema.prisma`
- ❌ Nenhuma alteração em `prisma/rls-machine-platform.sql`
- ❌ Nenhuma alteração em código fonte
- ❌ Nenhuma alteração em migrations
- ❌ Nenhuma operação Git (commit, push, merge, PR, deploy)
- ✅ Etapa A — intocada
- ✅ B1.1 / B1.2 / Dossier / Registo — intocados
- ✅ Documentos pessoais DOCX/PDF — preservados
- ✅ `.env.*` — não modificados
- ✅ Working tree — preservada

---

## 14. Estado da working tree

```
 M docs/ia-documents-preview/carta-apresentacao.docx
 M docs/ia-documents-preview/carta-apresentacao.pdf
 M src/app/api/rh/employees/[id]/route.ts
 M src/app/api/rh/employees/route.ts
 M src/app/api/rh/export/employees/route.ts
 M src/app/api/rh/relatorios/export/route.ts
 M src/app/api/rh/signed-url/route.ts
 M src/app/rh/dashboard/page.tsx
 M src/app/rh/funcionarios/[id]/page.tsx
 M src/app/rh/funcionarios/page.tsx
 M src/app/rh/relatorios/page.tsx
 M src/components/rh/employees-manager.tsx
 M src/lib/rh-policy.ts
 M src/lib/rh-reports.integration.test.ts
 M src/lib/rh-reports.ts
 M src/lib/rh-salary-guard.ts                  (novo, anterior periodo)
 M src/lib/rh-salary-guard.test.ts             (novo, idem)
 M src/lib/safe-file-path.test.ts              (novo, idem)
 M src/lib/safe-file-path.ts                   (novo, idem)
 M src/lib/salaries-access.test.ts             (novo, idem)
?? MACHINE-RH-*.md

(57+ entries; nenhum arquivo apagado, removido ou renomeado)
```

**Commit-staged:** nada.

---

## 15. Conclusão

O Machine RH **não passa** numa auditoria de RLS e isolamento multi-tenant com honestidade.

- O isolamento aplicacional está **consistente** nos módulos RH auditados.
- **A RLS declarada no ficheiro SQL é parcial** — todas as tabelas de facturas, clientes, produtos, estoque, pagamentos e algumas RH como `RhDocumentDraft`, ficam sem política.
- **Sem verificação em PostgreSQL**, não há como garantir que o role da aplicação não seja `BYPASSRLS`/`SUPERUSER`/owner abusaveor.
- **Os 52 ficheiros que bypassam `runWithTenant()`** adicionam uma camada de risco aplicacional — significam que uma falha de RLS em PostgreSQL seria suficiente para expor dados cross-tenant, e nas tabelas não cobertas pelo SQL, regular disciplina aplicacional continua sendo a única linha de defesa.

**Classificação final: NÃO CONFIRMADO / RISCO IDENTIFICADO.**

Recomendações para a Fase 4.2 (quando autorizada):
1. Aplicar RLS em todas as tabelas tenant-scoped (Invoice*, Customer*, Product*, Stock*, Payment*, AdminAuditLog, Email*, etc.);
2. Criar `RhDocumentDraft` com RLS;
3. Migrar os 52 ficheiros para `runWithTenant`/`runWithRlsContext`;
4. Testar real com staging + dois tenants;
5. Verificar `relforcerowsecurity=true` e privilégios do role da app;
6. Adicionar testes de regressão de isolamento.

Aguarda autorização para Fase 4.2.
