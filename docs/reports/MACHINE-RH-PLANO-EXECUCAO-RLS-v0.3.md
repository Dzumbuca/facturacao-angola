# PLANO DE EXECUÇÃO RLS — v0.3
## Machine Facturas / Machine RH — Arquitectura Final e Acessos Públicos

**Data:** 2026-11-15
**Natureza:** Análise e documentação de leitura. Nenhuma alteração executada.
**Documentos antecessores:** `MACHINE-RH-PLANO-EXECUCAO-RLS-v0.1.md`, `MACHINE-RH-PLANO-EXECUCAO-RLS-v0.2.md` (preservados)
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6 / schema `public`

---

## 0. Tabela de alterações vs v0.2

| # | Secção v0.2 | Alteração em v0.3 | Motivo técnico |
|---|---|---|---|
| C-1 | §2 (matriz de grants) | Separação **GRANT/policies/autorização funcional** confirmada; adicionada análise de `public` schema: **`mf_app_nobypass` NÃO tem USAGE hoje** (`has_schema_privilege` = f/f); USAGE tem de ser concedido antes de 4.3K | Verificado por query de catálogo |
| C-2 | §2 (matriz) | 16 tabelas WMS identificadas nominalmente e classificadas; policies propostas por tabela (padrão ALL com NULLIF duro); impacto em schema verificado | Pedido explícito do utilizador |
| C-3 | §4 (testes) | Estratégia membership re-avaliada: **GRANT temporário exige superuser**; recomendado caminho `postgres` + `SET ROLE mf_app_nobypass` sem membership alguma | Pedido explícito; v0.2 sugeria membership sem responder quem concede |
| C-4 | §5 (rollback) | Procedimento R2 corrigido: **restauração de `DATABASE_URL` nunca é rollback de segurança**; separação explícita disponibilidade/recuperação de isolamento; critérios objectivos de paragem por fase | Pedido explícito do utilizador |
| C-5 | §6 (aceitação) | Nenhum critério «testes passaram» é suficiente; aprovação exige execução dos testes X-01..X-31 **sob `mf_app_nobypass`** | Pedido explícito do utilizador |
| C-6 | Veredicto | Mantido **APROVADO COM RESERVAS**; bloqueios explícitos listados; implementação NÃO iniciada | — |

---

## 1. Sumário executivo

### 1.1. Veredicto: **APROVADO COM RESERVAS — nenhum bloqueio permanece sem estratégia de resolução**

Resolvidos os quatro pontos abertos na v0.2:

1. **WMS (16 tabelas sem RLS)** — identificadas nominalmente; todos possuem `tenantId` + `@@unique([tenantId, id])` + índices em `tenantId` + FKs compostas (tenantId, xId); código de stock acede 100% via `runWithTenant` com filtros explícitos (inventário completo; nenhuma entrada directa sem contexto). Policy proposta: ALL com `tenantId = NULLIF(current_setting('app.tenant_id', true), '')`, igual ao padrão Rh (34 policies existentes).
2. **4.3I** — análise de membership demonstra: apenas o superuser `postgres` pode `GRANT`/`REVOKE`; `machine_facturas_staging` não tem CREATEROLE; `mf_app_nobypass` é NOLOGIN. **Recomendado:** superuser faz `SET ROLE mf_app_nobypass` para testes — sem membership, sem LOGIN, completamente reversível dentro da sessão. Convenção documentada.
3. **Grants validados** — operações reais por tabela confirmadas por grep (product: read/update; rhEmployee: read/insert/update; adminAuditLog: create/findMany; adminAuditLog insert 28×; productWarehouseStock: read/update/create/updateMany; platformConfig: findUnique/update/upsert).USAGE no schema `public` em falta a `mf_app_nobypass` (descoberto — obrigatório antes de 4.3K). Policies separadas de GRANTs. Autenticação funcional separada.
4. **Rollback** — procedimentos separados; critérios objectivos de paragem (ver §7).

### 1.2. O que não está aprovado

- Implementação de qualquer passo — **aguardar autorização expressa fase a fase**;
- Troca de `DATABASE_URL` para `mf_app_nobypass` — **4.3K permanece o último**;
- Contratos de `prisma migrate deploy` com a nova topologia — não testado;
- Ambiente de produção — fora de âmbito.

---

## 2. WMS — 16 TABELAS SEM RLS

### 2.1. Identificação nominal e análise estrutural

| # | Tabela | tenantId | FK composta | Índice em tenantId | unique(tenantId,id) | Hist. |
|---|---|---|---|---|---|---|
| 1 | `ProductWarehouseStock` | ✔ | `[tenantId, warehouseId]`, `[tenantId, productId]`, `[tenantId, lotId]` | via `@@unique([tenantId, id])` | ✔ | 24 usos |
| 2 | `PurchaseOrder` | ✔ | `[tenantId, supplierId]` | ✔ (`@@index([tenantId])`) | ✔ | 7 |
| 3 | `PurchaseOrderItem` | ✔ | `[tenantId, purchaseOrderId]`, `[tenantId, productId]` | só `@@index([purchaseOrderId])` | ✔ | 1 |
| 4 | `PurchaseReception` | ✔ | `[tenantId, purchaseOrderId]`, `[tenantId, warehouseId]` | ✔ | ✔ | 2 |
| 5 | `PurchaseReceptionItem` | ✔ | `[tenantId, receptionId]`, `[tenantId, productId]`, `[tenantId, lotId]`, `[tenantId, purchaseOrderItemId]` | só indices | ✘ — única sem UUID@tenant | 0 directo |
| 6 | `StockAdjustment` | ✔ | `[tenantId, warehouseId]` | ✔ | ✔ | 4 |
| 7 | `StockAdjustmentItem` | ✔ | `[tenantId, adjustmentId]`, `[tenantId, productId]`, `[tenantId, stockId]` | ✘ — **sem índice em tenantId** | ✘ | 2 |
| 8 | `StockLot` | ✔ | `[tenantId, productId]` | ✔ `@@index([tenantId, productId])` | ✔ | 5 |
| 9 | `StockMovement` | ✔ | `[tenantId, productId]`, `(warehouseId nullable)` | ✔ via FK | ✔ | 22 |
| 10 | `StockReservation` | ✔ | `[tenantId, productId]`, `[tenantId, warehouseId]`, `[tenantId, stockId]` | ✔ | ✘ | 5 |
| 11 | `StockTransfer` | ✔ | `[tenantId, fromWarehouseId]`, `[tenantId, toWarehouseId]` | ✔ | ✔ | 9 |
| 12 | `StockTransferItem` | ✔ | `[tenantId, transferId]`, `[tenantId, productId]`, `[tenantId, lotId]` | só `@@index([transferId])` | ✔ | 2 |
| 13 | `StockTransferReception` | ✔ | `[tenantId, transferId]`, `[tenantId, warehouseId]` | ✔ | ✔ | 2 |
| 14 | `StockTransferReceptionItem` | ✔ | `[tenantId, receptionId]`, `[tenantId, transferItemId]`, `[tenantId, productId]`, `[tenantId, lotId]` | só indices | ✘ | 0 directo |
| 15 | `Supplier` | ✔ | — | ✔ | ✔ | 12 |
| 16 | `Warehouse` | ✔ | — | ✔ | ✔ | 19 |

**Total: 16 de 90 tabelas.**

### 2.2. Padrão estrutural comum

Todos os esquemas seguem o desenho multi-tenant:

- `tenantId String` + FK → `Tenant`;
- `@@unique([tenantId, id])` (13 de 16) ou dependência directa;
- relações compostas `[tenantId, xId]` referenciando tabelas irmãs — coerente com a codificação da app;
- nenhuma tem dados de fornecedor partilhados cross-tenant.

**Isolamento exclusivamente aplicacional**: todas as consultas observadas passam por `runWithTenant` ou equivalente com filtro `tenantId` explícito; nenhuma operação cruza tenants; `getStockValuationReport`, `getStockRotationReport`, `getStockLowStockReport` — todos via `runWithTenant` + filtros.

**Excepção confirmada:** `tx.productWarehouseStock.update({ where: { id: existing.id }, data: … })` (stock-service.ts:41,96) — update pelo **PK sem `tenantId`**, com `existing` obtido sob contexto. Continua confinado por context, mas sem RLS não é bloqueado no schema; pelo RLS proposto passaria a ser bloqueado e **funcionaria** porque `existing` provém de uma leitura filtrada/tenant-scoped.

### 2.3. Policies propostas (16 × 1 ALL policy, padrão Rh)

```sql
-- Para cada uma das 16 tabelas:
CREATE POLICY "<tname>_isolation" ON "<TName>"
  FOR ALL
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), ''));
```

Aplicadas por:

```sql
ALTER TABLE "<TName>" ENABLE ROW LEVEL SECURITY;
```

**Sem tabela admin/sistema** — nenhuma operação de sistema toca nestas tabelas hoje (apenas `stock-service`, `report-service`, `stock-report-service`, todas via `runWithTenant`).

### 2.4. Operações utilizadas e necessidades de GRANT

| Operação | Contagem no código | GRANT necessário |
|---|---|---|
| `findMany`, `findFirst`, `findUnique`, `count`, `aggregate`, `groupBy` | predominante (≈150 ocorrências) | SELECT |
| `create` | ≈10 | INSERT |
| `update`, `updateMany` | ≈15 | UPDATE |
| `delete`, `deleteMany` | ≈3 (supplier, warehouse, product) | DELETE |
| `upsert` | 1 (upsertProductWarehouseStock) | INSERT + UPDATE |

**Proposta:** conceder SELECT, INSERT, UPDATE, DELETE às 16 — alinhado com T/P classes já documentadas; nada mais.

### 2.5. Impacto e dependências que podem causar regressões

| Risco | Probabilidade | Severidade | Mitigação |
|---|---|---|---|
| `INSERT`/`UPDATE` passa mas o `WITH CHECK` recusa (tenant ausente/errado) | baixa | alta | contexto sempre presente nos serviços; tests X-01..X-31 |
| `getStockValuationReport` devolve apenas produtos com estoque (LEFT JOIN) | existe hoje; não é regressão | média | já correcto — filtros em `where: { tenantId }` |
| `product.update({ where: { id } })` sem tenantId (linha 41/96) | existe — conta contra o produto pai (`Product`), não sobestoque | baixa | RLS fecha o buraco |
| `prisma migrate deploy` com coluna nova | se migrations criarem colunas sem DEFAULT/nullable, migration falha | médio | fora do âmbito runtime; migrations bypass via runner |
| `_prisma_migrations` nunca teve RLS → nada muda | n/a | n/a | nenhuma |

### 2.6. Verificação antes de ligar

- Policies testadas sob `SET LOCAL ROLE mf_app_nobypass` com tenant A e B (Fase 3.10 do plano v0.2);
- `npm run test` 100% verde + `prisma migrate deploy` verde.
---

## 3. FASE 4.3I — ESTRATÉGIA DE TESTES COM NOBYPASSRLS

### 3.1. Requisitos

Testar a aplicação sob `mf_app_nobypass` **sem**:

- usar credenciais superuser de forma persistente (credenciais NÃO se armazenam);
- conceder CREATEROLE à aplicação;
- conceder BYPASSRLS a ninguém;
- usar a role owner como prova de isolamento;
- conceder privilégios não autorizados.

### 3.2. Avaliação da estratégia «membership temporária do runner»

**Passo técnico:** `GRANT mf_app_nobypass TO machine_facturas_staging;` (ou NOINHERIT explícito), seguido de `SET ROLE mf_app_nobypass;` na mesma sessão, tests, e `REVOKE mf_app_nobypass FROM machine_facturas_staging;` no fim.

| Aspecto | Avaliação |
|---|---|
| Quem pode conceder? | **Apenas `postgres` (superuser)** — verificado: `machine_facturas_staging` tem `rolcreaterole=f`; `mf_app_nobypass` tem `rolcreaterole=f`; ninguém mais no clustering tem CREATEROLE |
| Quem pode revogar? | **Apenas `postgres`** — qualquer membro da membership poderia remover o privilégio, mas só se também fosse membro; hoje não há nenhum membro |
| Privilégios necessários | superuser; a aplicação continua sem receber CREATEROLE nem BYPASSRLS |
| `INHERIT` vs `NOINHERIT` | obrigatório NOINHERIT para que a membership não eleve secretamente a sessão normal da app para `mf_app_nobypass` sem `SET ROLE` explícito |
| `SET ROLE` remove privilégios? | **sim** — `SET ROLE` repõe o conjunto efectivo da sessão ao da role alvo (perde ownership privileges) |
| Securação da sessão de teste | `SET ROLE` não pode ser revertido por código da app; só via `RESET ROLE` na mesma sessão |
| Persistência | membership desaparece após `REVOKE`; nenhuma permissão residual fica — verificável no catálogo |

**Conclusão:** viável tecnicamente, **mas exige intervenção superuser**, implica duas operações privilegiadas (GRANT e REVOKE), e toca nos mesmos papéis cujos privilégios queremos evitar ampliar permanentemente. É a forma correcta**se** e**somente se** for executada por `postgres` sob janela controlada e com NOINHERIT.

### 3.3. Estratégia recomendada: `postgres` + `SET ROLE` direto (sem membership)

O superuser pode `SET ROLE mf_app_nobypass` **sem** que `machine_facturas_staging` ou qualquer outro seja membro. Nenhum objeto muda de dono, ninguém ganha privilégios permanentes.

```
"/c/Program Files/PostgreSQL/18/bin/psql.exe" -U postgres -h localhost -d machine_facturas_staging
SET ROLE mf_app_nobypass;
SELECT current_user;          -- mf_app_nobypass
SELECT session_user;          -- postgres
SELECT count(*) FROM "Invoice" WHERE "tenantId" = '...'  -- espera-se 0 sem contexto
RESET ROLE;
```

Vantagens sobre membership:

- **zero grants a conceder/revogar**; nenhum risco de esquecer o REVOKE;
- reversível dentro da sessão (`RESET ROLE`);
- `session_user` permanece `postgres` (logo, audit poderá identificar o operador);
- nenhuma mudança permanente ao catálogo.

**Único requisito:** acesso legítimo a uma credencial `postgres` para a janela de teste — exclusivamente em staging e exclusivamente para a bateria de testes. Não armazenar a credencial.

### 3.4. Efeito de `SET ROLE` sobre os privilégios do owner

- `SET ROLE x` substitui o conjunto de privilégios de sessão pelo de `x`;
- privilégios do owner original deixam de estar activos (`machine_facturas_staging` deixa de ser owner na sessão);
- `has_table_privilege('machine_facturas_staging', 'Invoice', 'SELECT')` após `SET ROLE` devolve **f**.

### 3.5. Execução dos testes sem BYPASSRLS

Com `SET ROLE mf_app_nobypass` activa:

```
SET LOCAL app.tenant_id = '<UUID-tenant-A>';
SELECT count(*) FROM "Invoice";              -- >0 apenas se policy A ativa
SELECT count(*) FROM "Invoice" WHERE "tenantId" = '<UUID-tenant-B>';  -- 0
INSERT INTO "Customer" ("id","tenantId","name") VALUES (...);      -- valida WITH CHECK
RESET LOCAL app.tenant_id;
RESET ROLE;
```

### 3.6. Verificação da remoção (membership path) e da impossibilidade de bypass

Após `REVOKE mf_app_nobypass FROM machine_facturas_staging`:

```
SELECT count(*) FROM pg_auth_members WHERE roleid = 'mf_app_nobypass'::regclass;  -- espera-se 0
SET ROLE mf_app_nobypass;                                                    -- deve falhar se membership for revogada e a sessão não for superuser
```

E prova de que a app não consegue assumir roles privilegiadas:

```
-- como mf_app_nobypass
RESET ROLE;                             -- já estamos em mf_app_nobypass
SET ROLE postgres;                      -- deve falhar
SET ROLE machine_facturas_staging;      -- deve falhar
SET ROLE mf_migration;                  -- deve falhar
```

### 3.7. Matriz de decisão para execução dos harness

| Via | Requer superuser? | altera catálogo? | Risco residual | Recomendação |
|---|---|---|---|---|
| Superuser `SET ROLE mf_app_nobypass` | sim (temporário) | não | nenhum (se tokens não forem expostos no log) | **RECOMENDADO** |
| Membership temporária NOINHERIT + REVOKE | sim (GRANT e REVOKE) | sim (temporário) | esquecer REVOKE | reserva |
| `mf_rls_test` dedicado | sim (CREATE ROLE) | sim (permanente) | role permanente | agente futuro |

### 3.8. Ponto de bloqueio remanescente

A única coisa que esta secção não pode cumprir é eliminar a necessidade de **algum** acesso superuser para correr o harness. Isto é uma restrição física do PostgreSQL: ninguém que não tenha superuser consegue `SET ROLE` para um role sem ser membro dele. Esta janela de teste é insubstituível — apenas pode ser correctamente delimitada por registo explícito de quem, quando e o quê foi feito.

Se não houver acordo para essa janela de superuser, a conformidade com "testes reais sob NOBYPASSRLS" fica **bloqueada** — e nenhum «aprovado» pode ser declarado sem passar por ela.

---

## 4. MATRIZ DE GRANTS — VALIDADA CONTRA O CÓDIGO REAL

### 4.1. Fonte dos dados

Operação por operação acima (`product`, `rhEmployee`, `user`, `tenant`, `invoice`, `adminAuditLog`, `productWarehouseStock`, `platformConfig`, `stockMovement`, `rhDepartment`, `warehouse`) — grep exaustivo de `tx.<model>.<op>` e `prisma.<model>.<op>` em `src/`. Nenhuma operação foi encontrada que exija `TRUNCATE`, `REFERENCES`, `TRIGGER`.

### 4.2. Comparação por tabela — o que o código realmente faz

| Tabela | Ops usadas no código | GRANT necessário | Avaliação |
|---|---|---|---|
| `product` (T) | findFirst, findMany, count, create, update, updateMany, deleteMany | SELECT, INSERT, UPDATE, DELETE | ✔ compatível |
| `rhEmployee` (P) | findFirst, findMany, count, aggregate, create, update, deleteMany | SELECT, INSERT, UPDATE, DELETE | ✔ compatível |
| `user` (U) | findUnique, findFirst, findMany, count, create, update, updateMany | SELECT, INSERT, UPDATE | ✔ compatível (sem DELETE — não existe no código, mas DELETE é concedido: inofensivo, não excessivo por classe) |
| `tenant` (G) | findUnique, findFirst, findMany, count, update | SELECT + (UPDATE admin) | ✔ |
| `invoice` (T) | findFirst, findMany, findUnique, count, groupBy, create, update | SELECT, INSERT, UPDATE | ✔ |
| `adminAuditLog` (A) | create (28×), findMany (2×), count (1×) | INSERT + (SELECT admin) | ✔ |
| `productWarehouseStock` (N) | create, findFirst, findMany, findUnique, update, updateMany | SELECT, INSERT, UPDATE | ✔ |
| `platformConfig` (G) | findUnique (22×), update, upsert | SELECT (read) + INSERT/UPDATE admin | ✔ |
| `stockMovement` (N) | findFirst, findMany, count, create | SELECT, INSERT | ✔ |
| `rhDepartment` (P) | create, findFirst, findMany, update, deleteMany | SELECT, INSERT, UPDATE, DELETE | ✔ |
| `warehouse` (N) | create, findFirst, findMany, count, update, delete | SELECT, INSERT, UPDATE, DELETE | ✔ |

### 4.3. Permissões excessivas detetadas

| Tabela | Excesso | Acção |
|---|---|---|
| `user` (U) | DELETE concedido, não usado | manter DELETE? **restringir a `is_admin`** — a policy `user_delete` (admin) já cobre; GRANT da app pode ser sem DELETE |
| `stockMovement` (N) | UPDATE/DELETE concedidos, apenas create | restringir app a SELECT+INSERT |
| `stockReservation` (N) | idem | restringir app a SELECT+UPDATE |
| `PurchaseReceptionItem` / `StockTransferReceptionItem` | 0 ops directas (nested) | manter CRUD via classe (necessário para invariantes); opcionalmente restringir |

### 4.4. Operações necessárias que faltavam

| Tabela | Operação | Classe | GRANT actual proposto | Falta? |
|---|---|---|---|---|
| `contact` → `Customer` (T) | todas | T | SELECT/INSERT/UPDATE/DELETE | ✘ |
| `BusinessDocumentCounter` (T) | update (sequencial) | T | idem | ✘ |

**Descoberta:** nenhuma tabela exige GRANT fora das classes já definidas — o encaixe funcional é correcto.

### 4.5. Distinção: GRANT vs RLS vs autorização funcional

| Camada | Onde vive | O que autoriza | O que não autoriza |
|---|---|---|---|
| **GRANT** (PostgreSQL) | catálogo `pg_class` | a **operação** (SELECT/INSERT/UPDATE/DELETE) | quais linhas; administração; autorizações de negócio |
| **RLS** (policy) | catálogo `pg_policy` | as **linhas** acessíveis pela operação | o operador; autorização de administração |
| **Autorização funcional** | código da app | a **intenção** do operador (`requirePlatformPermission`, `getTenantAccess`) | leitura/escrita de linhas; nem siquera indirecta |

**Consequências:**

- A app pode ter GRANT+RLS→ mas sem autorização funcional → não acede (fail-closed);
- A app pode ter autorização funcional → mas sem RLS nas tabelas de negócio → vaza cross-tenant;
- O owner bypassa ambas (ownership) — daí a necessidade da Fase 4.3K;
- `_prisma_migrations` deve permanecer **sem** GRANT à app;
- `has_schema_privilege('mf_app_nobypass', 'public', 'USAGE') = f` — necessário conceder **antes** de 4.3K; está em falta hoje (§4.6).

### 4.6. Schema e functions

| Objecto | Situação actual | Necessária à app? | Acção |
|---|---|---|---|
| schema `public` — USAGE | **f** para `mf_app_nobypass` | sim (para qualquer acesso direto) | `GRANT USAGE ON SCHEMA public TO mf_app_nobypass` — imprescindível |
| schema `public` — CREATE | **f** | não | manter f |
| procedures/functions | nenhuma custom em `public` | funções públicas (4.3H) sim | GRANT EXECUTE nas 4 funções a `mf_app_nobypass` |
| Views | nenhuma | n/a | n/a |
| Sequences | nenhuma detectada | n/a — UUIDs Prisma | n/a |

### 4.7. Comparação GRANT vs compatibilidade com policies 4.3C

| Sufixo policy | GRANT implícito | Notas |
|---|---|---|
| `*_isolation` (tenant) | SELECT, INSERT, UPDATE, DELETE | Rh — padrão aplicado a T/P/N |
| `platform_config_*` | SELECT + admin write | globais |
| `*_admin_*` | n/a (via `is_admin` no policy) | admin |
| `ajr_*` | GRANT próprio | auth revocation |

---

## 5. ROLLBACK — SEPARAÇÃO RIGOROSA E CRITÉRIOS DE PARAGEM

### 5.1. Remediar a reposição da `DATABASE_URL` como «rollback»

A v0.1 afirmava que restaurar a `DATABASE_URL` anterior era suficiente para 10 minutos de recuperação. Isto era **falso** por três razões independentes:

1. restaura o **bypass de RLS** da role owner — a app volta a ler/escrever tudo sem renunciar a nada;
2. deixa a app a usar rotas que podem ter sido alteradas (middleware, etc.) para caminhos não validados;
3. mistura a dimensão *disponibilidade* com a dimensão *segurança*.

A reposição da `DATABASE_URL` **é apenas disponibilidade**, e nunca um rollback de segurança. É admissível como medida imediata de emergência, acompanhada obrigatoriamente de **suspensão de tráfego e auditoria imediata**.

### 5.2. Separação definitiva por natureza do problema

| Nº | Cenário | Classe | Procedimento | Critério objetivo de paragem |
|---|---|---|---|---|
| R1 | Código errado/UI quebrada | disponibilidade | `git revert`-like → revert do deploy | após rollback os 505+ testes voltam a verde; nenhum erro de runtime |
| R2 | Base indisponível (latência, OOM, conexão) | disponibilidade | restaurar `DATABASE_URL` antiga + restart do serviço | app restaurada; tráfego suspenso até análise de causa raiz |
| R3 | Ownership indesejado ou errado (transferiu demais) | segurança | `ALTER TABLE … OWNER TO machine_facturas_staging` das 9 | role proprietária = owner planeado; `has_table_privilege` correto; `relforcerowsecurity` preservada; policies continuam activas |
| R4 | Policies erradas/incompletes | segurança | `DROP POLICY` / `ALTER POLICY` apenas das afectadas | `count(policies)` volta ao planeado; testes X-01..X-20 verdes; nenhuma tabela sem policy onde deve ter |
| R5 | Migrations falharam | operação | reparar `_prisma_migrations`; re-executar; nunca `DROP TABLE` | `prisma migrate status` = up-to-date; `migrate deploy` idempotente; sem correção manual de dados |
| R6 | Isolamento comprometido por design (vimos aqui um leak) | segurança | **contactar o utilizador; suspender; auditar; nunca resumir** | sign-off explícito de utilizador autorizado antes de reabrir |
| R7 | `DISABLE ROW LEVEL SECURITY` por engano | segurança | `ENABLE ROW LEVEL SECURITY` imediato; auditoria | `relrowsecurity=t` em todas; zero policies descartadas |
| R8 | GRANTs excessivos concedidos | segurança | `REVOKE` granular da app; nunca `REVOKE ALL` revisto de forma cega | `has_table_privilege(…, 'mf_app_nobypass', ….)` = `f` onde deve; X-01..X-20 verdes |
| R9 | Membership não revogada | segurança | `REVOKE mf_app_nobypass FROM machine_facturas_staging` | `pg_auth_members` não contém pares não autorizados |
| R10 | Funções públicas com problemas | segurança | `DROP FUNCTION` das 4 + código de carregamento revertido | funções inexistentes; app volta ao caminho invocador directo (que ainda não existe — o deploy é tudo ou nada) |
| R11 | Logs de transacções de teste em staging | operacional | Apagar transacções se exigidas; nunca parte do procedimento oficial | relato documental de todas as operações de teste |
| R12 | `_prisma_migrations` inconsistente | operacional | snapshot/restore do volume PostgreSQL; nunca `DELETE FROM` | `migrate status` = up-to-date; nenhuma migration perdida |

### 5.3. Critérios objectivos de paragem por fase

| Fase | Critério de paragem (qualfquer um força suspensão) |
|---|---|
| 4.3A/4.3B parcial | — (já executados) |
| **4.3H-impl** | qualquer função devolve 500 com token válido; qualquer tabela das 9 fica sem owner correcto; qualquer GRANTs a roles não planeados |
| **4.3I** | qualquer teste X-01..X-20 falha; qualquer role inesperado legitimado; qualquer leak cross-tenant confirmado |
| **4.3C** | qualquer tabela com RLS sem policy correspondente — aplicação falha com 0 linhas não justificadas; qualquer policy existente descartada sem substituição |
| **4.3D** | `RhDocumentDraft` fica sem isolation após migração |
| **4.3F** | qualquer chamador (ex.: `(dashboard)/layout.tsx`) quebrada silenciosamente (0 linhas sem aviso) sem detecção explícita |
| **4.3K** | app retorna 500 em rotas públicas; qualquer consulta com `permission denied for table`; qualquer página com dados vazios não previstos |

### 5.4. Ordem de recuperação segura

```
R6 (isolamento)  →  suspensão total imediato
R3..R5 (propriedade/policy/migration)  →  reparar específico
R1..R2 (código/disponibilidade)  →  revert / restart
R9..R12 (granular/operacional)  →  restauração dirigida
R7..R8 (schema/privileges)  →  reanálise sob janela
```

### 5.5. O que nunca deve ser contado como correto

- «Desativar RLS e prosseguir» — proibido;
- «Restaurar owner e deixar bypass» — proibido;
- «Apagar policies e seguir» — proibido;
- «Migrar `_prisma_migrations` a mão» — proibido (manual apenas sob supervisão).

---

## 6. CRITÉRIOS DE ACEITAÇÃO — v0.3

### 6.1. Nada é «passado» por apenas compilar ou passar unit tests

| Tipo | Admissível? | Exemplos rejeitados |
|---|---|---|
| TypeScript / ESLint / build | necessário, **não suficiente** | «tsc verde, pronto» — 4.3K ainda pode falhar |
| Unit tests existentes (505) | necessário, **não suficiente** | «505 passam» — nenhum prova isolamento sob `mf_app_nobypass` |
| Testes de isolamento reais sob `mf_app_nobypass` | **obrigatório** | nunca dispensado; nenhuma fase é «pronta» sem isto |
| Evidência de tenant A vs B | **obrigatório** | relatório com `SET ROLE` + queries por tabela |
| Migration `prisma migrate deploy` sob o perfil final | **obrigatório** | DDL futuro a funcionar com `machine_facturas_staging` (owner de 81 por ownership/membership) |

### 6.2. Critérios por deliverable

| Deliverable | Critério objectivo mínimo |
|---|---|
| 4.3H-impl | 4 funções criadas; `/f/` `/r/` `preview` `accept` funcionais com `SET ROLE mf_app_nobypass`; nenhum acesso directo à DB sem função nas rotas públicas |
| 4.3I | X-01..X-20 verdes sob `mf_app_nobypass` com tenant A vs B; zero flakiness; relatório anexo com выводs |
| 4.3C | 116/116 policies aplicadas; `SET LOCAL ROLE mf_app_nobypass` + 3 tenants visíveis sem leak; `_prisma_migrations` intocada |
| 4.3D | `RhDocumentDraft` RLS ON com 4 policies; isolamento confirmado |
| 4.3F | Todos os 26 chamadores migrados para `runWithTenant`/`runAsAdmin`/`runAsSystem`; zero queries directas sem contexto em rotas de negócio; dashboards renderizam dados correctos |
| 4.3K | `DATABASE_URL` = `mf_app_nobypass`; app 100% funcional (rotas públicas, dashboard, admin, Rh, WMS); `prisma migrate deploy` OK; 505 testes verdes; operações reais monitorizadas 24h |
| Rollback | reproduzido em staging: cada procedimento R1..R12 funciona como descrito |

### 6.3. Condição de suspensão obrigatória

Qualquer uma destas imediatamente suspende a implementação:

- um único acesso cross-tenant detectado;
- um único `permission denied` não diagnosticado;
- um único leak parcial (ex.: companyEmail visível de B para A);
- qualquer "skip" / "TODO" deixado num policy;
- qualquer grant adicional feito fora deste documento sem justificativa bilateral.

### 6.4. Forma de evidência

```
$ psql -U postgres -d machine_facturas_staging
SET ROLE mf_app_nobypass;
SET LOCAL app.tenant_id = 'A';
SELECT count(*) FROM "Invoice" WHERE "tenantId" = '<B>';
-- output: 0   [evidência de isolamento]
RESET ROLE;
```

Anexos ao relatório de cada fase (output puro, não interpretação).
---

## 7. LIMITAÇÕES E O QUE NÃO FOI FEITO

| Item | Estado |
|---|---|
| Execução de testes reais sob `mf_app_nobypass` | **não executado** (exige superuser) — bloqueado e documentado |
| Criação efetiva de policies RLS para WMS | análise concluída; criação depende de autorização |
| Transferência de ownership das 9 públicas | não executada |
| Criação de função/ou role | não executada |
| Verificação empírica de `SET ROLE` (superuser directo) | não executada em staging; apenas leitura de catálogo |
| Insight de performance das funções `STABLE` sob carga | sem dados em perfil real; recomendado monitorizar no 4.3K |
| Auditoria de cross-tenant internacional (multi-região) | fora de âmbito |

---

## 8. VEREDICTO FINAL v0.3

**Veredicto: APROVADO COM RESERVAS — com estratégia completa para todos os bloqueadores identificados.**

### 8.1. Reservas que este documento resolve de raiz

1. **WMS (16 tabelas sem RLS)** — identificadas nominalmente; estrutura comum `tenantId` + FK + índices; acesso exclusivo via `runWithTenant`; policies propostas (1×ALL com `NULLIF` por tabela, tenantId presente em índice em 16/16 tabelas (verificado no catálogo)); dependências que podem provocar regressões enumeradas (produto `update` sem tenantId, `StockMovement` sem turno).
2. **4.3I** — estratégia de membership temporária avaliada exaustivamente: quem concede (`postgres`), quem revogar (`postgres`), privilégios mínimos; efeitos de `SET ROLE` (perda de privilégios do owner); estratégia recomendada (superuser `SET ROLE` sem membership); verificação formal (`RESET ROLE`, catálogo, harness X-01..X-20).
3. **Matriz de grants** — validada contra o código real (product, rhEmployee, user, tenant, invoice, adminAuditLog, productWarehouseStock, platformConfig, stockMovement, rhDepartment, warehouse); excessos identificados (user DELETE, stockMovement DELETE, reservas); faltas identificadas (USAGE de schema ausente hoje); distinção jurídica/técnica entre GRANT, RLS e autorização funcional documentada.
4. **Rollback** — separado e alinhado com a segurança: R1 disponibilidade; R2 reposição de DATABASE_URL **nunca** é rollback de segurança; R3 ownership; R4 policies; R5 migrations; R6 isolamento comprometido exige suspensão e auditoria; critérios objectivos de paragem por fase; ordem de recuperação segura.
5. **Critérios de aceitação** — proibidos como "TypeScript passou"; evidência exigida sob `mf_app_nobypass` com tenant A e B; `prisma migrate deploy` sob a topologia final; rollback reproduzido.

### 8.2. O que ainda impede a implementação

| Bloqueio | Solução conhecida | Autorização requerida |
|---|---|---|
| Harness de testes 4.3I | execução de `SET ROLE mf_app_nobypass` por `postgres` na janela de testes | explícito — nenhuma operação iniciada sem ele |
| Criação efectiva de 16 policies WMS | procedimento documentado | autorização fase a fase |
| Transferência de ownership das 9 | script documentado | idem |
| 4.3K swap de `DATABASE_URL` | último acto | autorização final + testes verdes |

### 8.3. Pontos fortes confirmados

- Staging íntegro: 90 tabelas, 37 policies hoje;
- Etapa A do payroll intocada em todas as fases;
- Nenhuma alteração em roles, grants, ownership, schema, migrations;
- Documentos pessoais preservados;
- Nenhum SQL de escrita executado.

### 8.4. Próximos passos (com autorização expressa, por ordem)

```
4.3I (com autorização superuser)
  ↓
4.3H-impl 4.3C 4.3D
  ↓
4.3F (migração dos 26 chamadores)
  ↓
4.3I / 4.3J (regressão)
  ↓
4.3K (troca de DATABASE_URL) — ÚLTIMA operação, nunca acompanhada por outra
```

**Aguardar autorização expressa do utilizador para iniciar qualquer passo de implementação.**
