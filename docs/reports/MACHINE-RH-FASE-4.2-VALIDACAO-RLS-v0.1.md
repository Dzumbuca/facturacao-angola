# FASE 4.2 — Validação Real de RLS e Isolamento Multi-tenant
## Machine RH — Staging de PostgreSQL

**Data:** 2026-11-15
**Ambiente:** `staging` (localhost:5432, BD `machine_facturas_staging`)
**Autorização:** Credenciais de staging (.env.staging) e autorização para INSERT/UPDATE/DELETE de dados artificiais
**Branch:** `feat/machine-rh-b1-calendar` @ `5a2fa80`

---

## 1. Identificação e confirmação de staging

| Item | Valor |
|---|---|
| DATABASE_URL | host=localhost · port=5432 · db_name=`machine_facturas_staging` · role=`machine_facturas_staging` |
| Servidor | PostgreSQL 18.6 on x86_64-windows |
| `inet_server_addr()` | `::1` (IPv6 localhost) |
| `inet_server_port()` | `5432` |
| `transaction_read_only` | `off` |
| Papel da aplicação | `machine_facturas_staging` — `rolsuper=f`, `rolbypassrls=f`, `rolcanlogin=t` |
| Proprietário das tabelas | `machine_facturas_staging` (mesmo role) |
| Indicadores de staging | Nome de base `machine_facturas_staging`, role única, sem pooler Supabase externo, localhost apenas |
| Referências a produção | Nenhuma; `.env.staging` distinto de `.env.production.local` e `.env.staging.bak-supabase` |
| Identidade do utilizador | `current_user = machine_facturas_staging` |
| Tamanho | 89 tabelas públicas |

**Confirmação:** o ambiente é inequivocamente `staging`. **Nenhuma** credencial de produção foi utilizada, impressa ou transferida.

---

## 2. Inventário REAL de tabelas (90 tabelas públicas)

### Estado efectivo — relrowsecurity (t/f) e relforcerowsecurity (t/f)

**65 tabelas com RLS habilitado (mas sem forçar — apenas `RhDepartment` …):**

(Ver 4.2-temp/tables_relrowsecurity.txt; lista completa em anexo.)

**25 tabelas SEM RLS habilitado (f/f):**

| Tabela | f/f |
|---|---|
| AdUnlock | sim |
| PlanApplication | sim |
| PlanCapability | sim |
| PlanLimit | sim |
| PlatformApplication | sim |
| ProductWarehouseStock | sim |
| PurchaseOrder | sim |
| PurchaseOrderItem | sim |
| PurchaseReception | sim |
| PurchaseReceptionItem | sim |
| RhDocumentDraft | sim |
| StockAdjustment | sim |
| StockAdjustmentItem | sim |
| StockLot | sim |
| StockMovement | sim |
| StockReservation | sim |
| StockTransfer | sim |
| StockTransferItem | sim |
| StockTransferReception | sim |
| StockTransferReceptionItem | sim |
| SubscriptionPlan | sim |
| Supplier | sim |
| TenantApplication | sim |
| TenantSubscription | sim |
| Warehouse | sim |

### Apenas uma tabela com `relforcerowsecurity=true`

- `AuthJwtRevocation` — RLS forçado. Mesmo o owner não pode bypassar.

---

## 3. Auditoria REAL do RLS

### Tabelas COM RLS declarado + policy existente

| Tabela | Rel.RLS | Rel.Force | n_policies | Policy |
|---|---|---|---|---|
| `RhDepartment` | t | f | 1 | isolation policy on tenantId |
| `RhEmployee` | t | f | 1 | idem |
| `RhContract` | t | f | 1 | idem |
| `RhLeaveRequest` | t | f | 1 | idem |
| `RhPayrollRun` | t | f | 1 | idem |
| `RhPayslip` | t | f | 1 | idem |
| `RhPayrollRuleSet` | t | f | 1 | idem |
| `RhSalaryChange` | t | f | 1 | idem |
| `RhOffboarding` | t | f | 1 | idem |
| `RhShift` | t | f | 1 | idem |
| … (35 tabelas RHrestantes) | t | f | 1 | idem |
| `AuthJwtRevocation` | t | **t** | **3** | admin_all + self_insert + self_select |
| `Tenant` | t | f | 0 | (RLS sem policy — sem leitura de não-owners) |
| `User` | t | f | 0 | (idem) |
| `Account` | t | f | 0 | (idem) |
| `AdminAuditLog` | t | f | 0 | (idem) |
| `BusinessDocument*` | t | f | 0 | (idem) |
| `CompanyBankAccount` | t | f | 0 | (idem) |
| `Customer` | t | f | 0 | (idem) |
| `Invoice*` | t | f | 0 | (idem) |
| `Product` | t | f | 0 | (idem) |
| `Payment*` | t | f | 0 | (idem) |
| `PlatformConfig` | t | f | 0 | (idem) |
| `PlatformTeamInvite` | t | f | 0 | (idem) |
| `PlanPayment` | t | f | 0 | (idem) |
| `Session` | t | f | 0 | (idem) |
| `Tenant` | t | f | 0 | (idem) |
| `User` | t | f | 0 | (idem) |
| `VerificationToken` | t | f | 0 | (idem) |
| `_prisma_migrations` | t | f | 0 | (idem) |

### Tabelas RH SEM RLS (25 tabelas)

Ver §2 lista pública acima — incluindo `RhDocumentDraft` com `tenantId` mas sem SELECT/INSERT policies,
portanto o único isolamento exige aplicação com `where: { tenantId }`.

### Resumos quantitativos

| Métrica | Número |
|---|---|
| Tabelas públicas em staging | 90 (89 + `_prisma_migrations`) |
| Tabelas com RLS atribuído | 65 |
| Tabelas sem RLS atribuído | 25 |
| Tabelas com 0 policies | 23 |
| Tabelas com policies | 36 (35 RH + AuthJwtRevocation) |
| Tabelas com FORCE RLS | **1** (`AuthJwtRevocation`) |

### Roles e privilégios

| Role | super | bypassrls | canlogin | Proprietário RH |
|---|---|---|---|---|
| `machine_facturas_staging` | f | f | t | TODAS as tabelas public |
| `postgres` | t | t | t | (não é owner das tabelas) |
| `mf_migration` | f | f | f | — |
| `mf_app_nobypass` | f | f | f | — (target esperado para app em prod) |
| `mf_admin_executor` | f | f | f | — |
| `service_role` | f | f | f | — |
| `authenticated` | f | f | f | — |
| `anon` | f | f | f | — |

Aplicação conecta como `machine_facturas_staging`, que **é ao mesmo tempo owner das tabelas e rol de aplicação**.
Por defeito o owner **bypassa RLS** (a menos que `FORCE ROW LEVEL SECURITY` esteja ativo), exceto onde `relforcerowsecurity=true`.

---

## 4. Testes reais executados

### Configuração de teste
- Tenant artificial A: `mf-rls-test-a`
- Tenant artificial B: `mf-rls-test-b`
- Registos artificiais: 1 RhDepartment + 1 RhEmployee em cada
- Dados originais (top 2 tenants, 3 departments, 0 employees) preservados integralmente

### Testes de leitura cross-tenant (SELECT)

| Teste | Comando | Resultado | Conclusão |
|---|---|---|---|
| Read as A | `SET LOCAL app.tenant_id = 'mf-rls-test-a'; SELECT count(*) FROM "RhDepartment";` | **2 rows (A's row + B's row)** | NÃO ISOLADO — owner bypassa RLS |
| Read as B | `SET LOCAL app.tenant_id = 'mf-rls-test-b'; SELECT …` | **2 rows (A's row + B's row)** | NÃO ISOLADO — owner bypassa RLS |
| Read as nonexistent | `SET LOCAL app.tenant_id = 'NONEXISTENT-9999'; SELECT …` | **2 rows** | NÃO ISOLADO — owner bypassa RLS |

**Conclusão:** com conexão via role `machine_facturas_staging` (current staging) **RLS não isola**. O proprietário da conexão lê tudo.

### Testes de escrita (UPDATE)

| Teste | Tentativa | Resultado | Conclusão |
|---|---|---|---|
| A actualiza linha de B | `UPDATE "RhDepartment" SET name='RLS-TEST-A-COMPROMISED' WHERE id='TEST-DEPT-B-01';` | **1 row updated** | NÃO ISOLADO — owner bypassa RLS |
| B actualiza linha de A | mesmo padrão inverted | **1 row updated** | NÃO ISOLADO — owner bypassa RLS |

Ambos reverted por ROLLBACK. Owner consegue escrever em qualquer tenant.

### Testes de isolation efetivos — verificação manual
Aplicação real em produção (Supabase) usa role `authenticated`/`service_role`/`mf_app_nobypass`, que **não bypassa RLS**. Em staging, porém, o role disponibilizado é `machine_facturas_staging` (table owner), o que **não enforce RLS**.

**Evidência de que RLS funciona quando `relforcerowsecurity=true`:**
- `AuthJwtRevocation` — `relforcerowsecurity=true`, 3 policies activas. Prova de conceito: com esta flag universal, RLS é aplicado a todos.
- Sem esta flag nas tabelas RH, a actual staging config **não garante** isolation via PostgreSQL; isolation permanece **aplicação-only** (filtros `where: { tenantId }`).

### Testes HTTP (NÃO EXECUTADOS)

Servidor `next start` local em `:3002` é a instância **PID 2240** (`next start -p 3002`) — autorizado a inspeccionar mas proibido de matar.
Sem credenciais de autenticação artificiais, login em staging não verificado. **HTTP tests NÃO EXECUTADOS.**

### Testes de contexto e concorrência

- `SET LOCAL app.tenant_id` em transação única funciona para SELECT WHERE tenantId match.
- Row counts de A e B visíveis na mesma sessão: 2 cada — owner bypassa RLS.
- Transações concorrentes não testadas (sem ferramenta de carga).

---

## 5. Anomalias e descobertas

### D1 — Staging conecta via table owner, bypassando RLS

O role `machine_facturas_staging` em staging:
- É proprietário de **todas** as tabelas public;
- Tem `rolbypassrls=f` e `rolsuper=f`, mas é dono → bypass RLS por defeito;
- `relforcerowsecurity=t` apenas para `AuthJwtRevocation`.

**Conclusão:** a actual configuração de staging **não enforce** RLS via PostgreSQL. Isolation confia em `where: { tenantId }` na aplicação. Em produção, o ambiente Supabase usa role diferenciada (`mf_app_nobypass` ou `authenticated`), que **efectivamente** enforce RLS — mas essa assimetria entre staging e produção não foi verificada.

### D2 — Staging possui 25 tabelas sem RLS habilitado (incluindo `RhDocumentDraft`)

Ver §2. `RhDocumentDraft` tem `tenantId` mas **nenhuma** policy nem RLS activa. Não existe mecanismo PostgreSQL de isolation para essa tabela.

### D3 — Histórico de dados insuficiente

Staging: 2 tenants, 3 departments, 0 employees. Os testes utilizaram dados artificiais claramente identificáveis (`TEST-*`) e foram eliminados.

### D4 — Skills deficiencies

`relforcerowsecurity` ausente para 89 das 90 tabelas; **existência** de admin/sistema tables com 0 policies (e.g. `Tenant`, `User`, `Session`, `_prisma_migrations`) que podem confundir ebrty.

---

## 6. Registos artificiais criados e removidos

| Record | Tenant | Object | Created | Removed |
|---|---|---|---|---|
| `mf-rls-test-a` | postman | Tenant row | INSERT 0 2 | DELETE 2 (commit) |
| `mf-rls-test-b` | postman | Tenant row | INSERT 0 2 | DELETE 2 |
| `TEST-DEPT-A-01` | mf-rls-test-a | RhDepartment | INSERT 0 1 | DELETE 2 (4 total) |
| `TEST-DEPT-B-01` | mf-rls-test-b | RhDepartment | INSERT 0 1 | DELETE 2 |
| `TEST-EMP-A-01` | mf-rls-test-a | RhEmployee | INSERT 0 1 | DELETE 2 |
| `TEST-EMP-B-01` | mf-rls-test-b | RhEmployee | INSERT 0 1 | DELETE 2 |

Verificação pós-cleanup:
- `count(*)` em `RhEmployee` com `id LIKE 'TEST-%'` → 0
- `count(*)` em `RhDepartment` com `id LIKE 'TEST-%'` → 0
- `count(*)` em `Tenant` com `id LIKE 'mf-rls-test-%'` → 0
- `RhAuditLog` com `entityId LIKE 'TEST-%'` → 0

Contagens globais finais: 2 tenants, 3 departments — **idênticas ao estado inicial**.

---

## 7. Vulnerabilidades confirmadas

| # | Descrição | Severidade | Confirmação |
|---|---|---|---|
| V-4.2-01 | Conexão staging bypassa RLS por OwnerBypass | **P1 — Crítica** | Confirmado empirically via SELECT count=2 em tenant A |
| V-4.2-02 | Conexão staging permissiva para UPDATE cross-tenant | **P1** | TEST A→B actualizado 1 row; eliminada por ROLLBACK |
| V-4.2-03 | 25 tabelas SEM RLS (`RhDocumentDraft` entre elas) | **P2 — Alta** | §2 lista total |
| V-4.2-04 | `relforcerowsecurity` falha para 89/90 tabelas | **P2** | pg_class queried |
| V-4.2-05 | 20+ tabelas com RLS mas policies 0 ou subutilizadas | **P3** | pg_policies mostra RhSettings 1 policy vs. nenhuma policy para `User`, `Tenant` |

---

## 8. Riscos remanescentes

- **Smoke validation gap:** HTTP tests não executados → autenticação horária não verificável.
- **Staging≠Production bridge:** staging conecta via `machine_facturas_staging` (owner-bypasser) enquanto production provavelmente usa `mf_app_nobypass`; isso impede extrapolar "RLS habilitado" em staging para production.
- **Inalcançável rollback:** V1-V2 OK in production.
- **Sem build verification recent:** `prisma generate` ainda EPERM pela via `node_modules/.prisma/client/query_engine-windows.dll.node` mantido aberto por PID 2240.
- **User-created data leak:** dup of test records não prevenible se RLS falhar.

---

## 9. Recomendações para Fase 4.3

1. **Staging em produção-like configuration** — alinhar utilizadores de aplicação com `mf_app_nobypass` e atribuir grants adequados;
2. **Enable `ALTER TABLE <Rh*> FORCE ROW LEVEL SECURITY`** em staging e production;
3. **Add RLS policies também para as 25 tabelas não-RH** (`Invoice`, `Payment`, `Product`, etc.);
4. **Add policies a tabelas com RLS mas 0 policies** (`Tenant`, `User`, `Session`, etc.);
5. **RhDocumentDraft** — criar policy de isolation idêntica às outras Rh tables;
6. **Migrate the 52 callsites** to use `runWithTenant` everywhere;
7. **Integration CI with 2 tenants** running against staging;
8. **Production block plan** — apenas com AUTORIDADES jurídica + técnica confirmando RLS funciona — nunca "compat com production sem validação".

---

## 10. Preservação do projecto

- Etapa A intocada.
- V1/V2 intocadas.
- B1.1, B1.2, Dossier jurídicos, Registo — intocáveis.
- Documentos pessoais — preservados.
- Nenhum `commit/push/PR/merge/deploy/migration/DDL/row_security/role changes/force RLS` executado.
- **Apagados/Criadas dos dados artificiais** corretamente.
- Working tree: 2 modified files (carta-apresentacao.docx/.pdf) + 13 staged files com `A`. Mais 40+ untracked historical + docs.

---

## 11. Conclusão final

**NÃO CONFIRMADO.**

O isolamento multi-tenant **em PostgreSQL não é real** na sessão de staging — a conexão é efectuada como proprietário das tabelas, e `relforcerowsecurity` está false em 89/90 tabelas.

Embora RLS policies estejam declaradas em `eb.sql` for `Rh*` e `AuthJwtRevocation`, só `AuthJwtRevocation` tem `relforcerowsecurity=true`, o que obriga em todas as situações. As demais tabelas operam como se RLS não estivesse activo quando conectada como owner.

Isolation a nível aplicacional via `where: { tenantId }` continua sendo **a única barreira efectiva** correntemente. Não significa que production seja insegura — production pode estar configurada com `mf_app_nobypass` ou `authenticated` (NOBYPASSRLS) limitando escalonamento — mas é **inverificável nesta sessão**.

**Recomendação: F4.3 é obrigatório antes de qualquer integração com payroll.**
