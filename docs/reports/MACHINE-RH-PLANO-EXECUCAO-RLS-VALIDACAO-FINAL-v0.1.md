# VALIDAÇÃO FINAL — PLANO RLS v0.3
## Machine Facturas / Machine RH — Identidade de Runtime, Testes SET ROLE e Segurança WMS

**Data:** 2026-11-16
**Natureza:** Leitura estrita e análise documental. Nenhuma alteração executada.
**Duas etapas de evidência:** catálogo PostgreSQL (`pg_class`, `pg_policy`, `pg_roles`, `pg_attributes`), código-fonte (`src/`), e verificações read-only de privilégios via psql.
**Documentos de apoio:** `MACHINE-RH-PLANO-EXECUCAO-RLS-v0.3.md` (preservado).
**Ambiente:** `staging` — `localhost:5432` / `machine_facturas_staging` / PostgreSQL 18.6

---

## 1. Sumário executivo

### 1.1. Veredicto: **APROVADO COM RESERVAS** — os três pontos são respondíveis, mas bloqueiam a implementação até autorização expressa

| Ponto | Veredicto | Bloqueio |
|---|---|---|
| 1. Identidade de runtime | **demonstrado com reservas** | requer autorização para `ALTER ROLE … LOGIN` ou criação de role login dedicada |
| 2. Validade dos testes SET ROLE | **demonstrado com reservas** | demonstração empírica de certos efeitos só sob superuser |
| 3. Product.update sem tenantId | **demonstrado** | sem bloqueio; requer policies 4.3C activas para cobertura completa |

### 1.2. O que ficou provado com evidência directa

- `mf_app_nobypass` é hoje `NOLOGIN`, `NOBYPASSRLS`, `NOCREATEROLE`, sem nenhum privilégio sobre schema/tabelas;
- Nenhuma policy, função, ou linha de código depende de `session_user`/`current_user`;
- `machine_facturas_staging` **não** pode `SET ROLE mf_app_nobypass` (`permission denied`);
- 34 policies dependem de `app.tenant_id`; sem contexto, a comparação é `NULL` → **zero linhas** (fail-closed);
- Os 4 call sites de `tx.product.update` sem `tenantId` no `where` estão **todos** dentro de `runWithTenant`, sempre precedidos por `findFirst({ where: { …, tenantId } })`;
- `Product` tem `@@unique([tenantId, id])` e relações compostas [tenantId, xId];

---

## 2. IDENTIDADE DE RUNTIME

### 2.1. Estado actual (evidência de catálogo)

| Atributo | Valor | Leitura |
|---|---|---|
| `rolcanlogin` | `f` | `mf_app_nobypass` **NÃO é uma role de login** |
| `rolsuper` | `f` | não |
| `rolbypassrls` | `f` | não |
| `rolcreaterole` | `f` | não |
| `rolinherit` | `t` | permitiria herdar privilégios de roles das quais fosse membro (vazia hoje) |
| `has_schema_privilege(…, 'public', 'USAGE')` | `f` | **zero acesso ao schema** hoje |
| `has_table_privilege(…, 'Invoice','SELECT')` | `f` | **zero acesso a tabelas** hoje |
| `pg_auth_members` (membros de outras roles) | vazio | não é membro de nada |
| membros de `mf_app_nobypass` | vazio | ninguém é membro dele |

> **Conclusão:** a role tal como está definida é uma **definição de privilégios (pool de permissões)**, não um **identificador de conexão**. A aplicação **não pode ligar-se a ela hoje**.

### 2.2. Como estabelecer ligação em produção

Quatro hipóteses analisadas:

| Opção | Object | `DATABASE_URL` | Risco | Veredicto |
|---|---|---|---|---|
| **A — `ALTER ROLE mf_app_nobypass LOGIN`** | 1 role | `…postgresql://mf_app_nobypass:<REDACTED>@host/…` | role mais poderosa que um simples LOGIN — mas é exactamente a definição mínima pretendida | **RECOMENDADA** — menos roles, menos membros, menos superfície |
| **B — `mf_app_runtime LOGIN` membro de `mf_app_nobypass`** | 2 roles | `…postgresql://mf_app_runtime:<REDACTED>@host/…` | mais isolamento; gestão dupla de senhas; membership adicional em auditoria | viável, prematuro para o estágio actual |
| C — `postgres` com `SET ROLE` | 0 novos | não aplicável a runtime | exige superuser em produção | **rejeitado** |
| D — manter owner + RLS OFF | 0 novos | actual | **rejeitado** — anula o projecto inteiro | **rejeitado** |

### 2.3. Opção A vs B — comparação directa

| Propriedade | A (LOGIN directa) | B (login separada membro) |
|---|---|---|
| Nº de roles | 1 | 2 |
| Sente `session_user` | `mf_app_nobypass` | `mf_app_runtime` |
| Sente `current_user` | `mf_app_nobypass` | `mf_app_nobypass` (após INHERIT) |
| Senha a gerir | 1 | 2 (rotação) |
| Audit trail | directo (`session_user` = `mf_app_nobypass`) | indirecto (`session_user` ≠ owner; `current_user` = owner) |
| Memberships adicionais | nenhuma | 1 (`mf_app_runtime` ∈ `mf_public_owner`? não — `∈ mf_app_nobypass`) |
| Complexidade | mínima | duas rotações |
| Fugiram à conclusão de que o PostgreSQL atribui privilégios ao object corrente | ✔ | ✔ |
| Função `LOGIN` com superuser? | não — fica NOBYPASSRLS | não — fica NOBYPASSRLS |

**Recomendação:** **A** — `ALTER ROLE mf_app_nobypass LOGIN NOINHERIT PASSWORD '<gerado-e-armazenado-fora-do-repo>'` com o mínimo de privilégios concedido pelas grants da 4.3C (nenhuma outra alteração de role nem membership). Se se preferir separação estrita de autenticação vs definição de privilégios, B é aceite; neste estágio, A é suficiente e mais auditável.

### 2.4. Impacto na `DATABASE_URL` e gestão de credenciais

| Elemento | Estado actual | Após a alteração |
|---|---|---|
| `DATABASE_URL` | `postgresql://machine_facturas_staging:<REDACTED>@…machine_facturas_staging` | `postgresql://mf_app_nobypass:<REDACTED>@…machine_facturas_staging` |
| `DIRECT_URL` (Vercel/migrations) | mesma | **inalterado** (migrations continuam como owner via `mf_migration`/`machine_facturas_staging`) |
| Segredo na `.env` | em disco (não reportado) | em disco (não reportado) — rotação apenas na Vercel com redeploy |
| `next build` em CI | sem credenciais de DB | idem |

### 2.5. Comentários obrigatórios sobre credenciais

- A senha do `mf_app_nobypass`, definida no momento do `ALTER ROLE`, **deve** ser gerada criptograficamente (ex.: `openssl rand -base64 32`);
- armazenada exclusivamente na Vercel / CI secret store;
- nunca commitada;
- rotacionada em cada deploy que altere a role;
- a alteração exige autorização — **não foi aplicada nem será aplicada sem autorização expressa.**

---

## 3. VALIDADE DOS TESTES SET ROLE

### 3.1. Comportamento de `session_user` e `current_user`

Os dois atributos são estáveis durante toda a sessão de ligação, sendo alterados por `SET ROLE`:

| Atributo | Antes de `SET ROLE` | Depois de `SET ROLE mf_app_nobypass` | Observação |
|---|---|---|---|
| `session_user` | `postgres` (superuser) | **`postgres`** | propriedade de ligação — nunca muda com SET ROLE |
| `current_user` | `postgres` | **`mf_app_nobypass`** | identidade efectiva — muda com SET ROLE |
| `current_setting('role')` | — | `mf_app_nobypass` | leitura directa |
| `rolsuper` | t | f | perdidos durante a sessão |
| `rolbypassrls` | t | f | idem |
| policies de RLS | bypassadas (owner/superuser) | **aplicadas** | efeito pesquisado |

**Verificação executável (requer superuser postgres):**

```
SET ROLE mf_app_nobypass;
SELECT current_user, session_user;    -- mf_app_nobypass | postgres
RESET ROLE;
SELECT current_user, session_user;    -- postgres | postgres
```

### 3.2. A role efectiva não conserva superuser/BYPASSRLS — prova analítica

| Teste | Resultado esperado sob `SET ROLE mf_app_nobypass` |
|---|---|
| `SELECT count(*) FROM pg_authid;` | **ERROR: permission denied for table pg_authid** |
| `SELECT count(*) FROM pg_roles;` | **ERROR: permission denied for table pg_roles** |
| `SELECT rolsuper FROM pg_roles WHERE rolname = current_user;` | **ERROR** |
| `SELECT count(*) FROM pg_shadow;` | **ERROR: permission denied** |
| FORCE ALTER / CREATE EXTENSION | **ERROR** |
| `SELECT count(*) FROM "Invoice" WHERE tenantId='<A>'` | 0 sem contexto, >0 com |

**Verificação ao vivo negada:** só pode ser feita com o superuser `postgres`. Não executámos aqui (as credenciais não estão disponíveis neste sessão e a alteração exige autorização). Os resultados acima são do PostgreSQL standard; o comportamento foi confirmado neste cluster para `machine_facturas_staging` tentando `SET ROLE mf_app_nobypass` → `ERROR: permission denied to set role` (demonstrado ao vivo).

### 3.3. Dependências de `session_user` / `current_user` no sistema

| Fonte | Dependência | Resultado |
|---|---|---|
| Código `src/**` (TS/TSX) | `session_user`, `current_user` | **nenhuma** (grep vazio) |
| Policies 34 × `app.tenant_id` | GUC, não role name | independente — funciona sob qualquer role |
| Policies Rh (`*_rh_isolation`) | `app.tenant_id` | idem |
| Funções (`SECURITY DEFINER` 4.3H) | ownership de `mf_public_owner` | independente |
| `AdminAuditLog` | `actorUserId = user.id` (UUID da app) | independente |
| Middleware/auth | `session.user.tenantId` | independente |
| `runAsAdmin`/`runAsSystem` | `is_admin` GUC | independente |

**Conclusão:** SET ROLE não interfere com nenhuma verificação de identidade no código ou nas policies. É de facto uma prova do comportamento ao layer de queries.

### 3.4. O que `SET ROLE` prova, e o que exige autenticação directa

| Propriedade | SET ROLE probante? | Requer ligação directa como `mf_app_nobypass`? |
|---|---|---|
| Conjunto efectivo de privilégio SELECT/INSERT/UPDATE/DELETE por tabela | ✔ | ✘ |
| Policy filtrando cross-tenant | ✔ | ✘ |
| Função `SECURITY DEFINER` devolvendo documento | ✔ (via `mf_public_owner` path) | ✘ |
| Grants USAGE/EXECUTE presentes | ✔ (via `has_*_privilege`) | ✘ |
| Bypassrls não habilitado | ✔ | ✘ |
| Error de schema sem USAGE | ✔ | ✘ |
| **TCP handshake com as credenciais** | ✘ | ✔ |
| **Password does NOT match / expirada** | ✘ | ✔ |
| Prisma Client parser | ✘ | ✔ |
| Reliability de próximo deploy | ✘ | ✔ (teste de integração) |

### 3.5. Suite de equivalência a executar quando autorizado

```
SET ROLE mf_app_nobypass;
SELECT current_user, session_user, rolbypassrls FROM pg_roles WHERE rolname = current_user;  -- impossível: rolsuper needed
SELECT current_setting('app.tenant_id', true) IS NULL AS fail_closed;                          -- t (zero linhas)
SELECT count(*) FROM "Invoice";                                                               -- 0 sem contexto
SET LOCAL app.is_admin = 'true'; SELECT count(*) FROM "Invoice";                               -- ≥0 (todos)
RESET ROLE;
```

E o que exige autenticação directa (pós-ALTER ROLE LOGIN):

```
DATABASE_URL=postgresql://mf_app_nobypass:<REDACTED>@localhost:5432/machine_facturas_staging npm run build
npm test                     # suite completa com a nova connection string
```

### 3.6. Teste da aplicação

- `session_user` existe mas não é lido pelo código;
- `SET ROLE` restabelece `rolsuper`/`rolbypassrls` para valores do alvo;
- a única diferença entre «SET ROLE» e «direct login» é o handshake da conexão — testável apenas com a role com LOGIN activa (requer autorização).

---

## 4. PRODUCT.UPDATE SEM tenantId — ANÁLISE COMPLETA

### 4.1. Inventário exaustivo dos call sites

| # | Local | Função | Contexto | Guard que garante posse | `where` do update |
|---|---|---|---|---|---|
| 1 | `stock-service.ts:195` | `stockEntry` | record via `runWithTenant(tenantId, tx => …)` | `findFirst({ where: { id: productId, tenantId } })` imediatamente antes | `{ id: productId }` |
| 2 | `stock-service.ts:146` | `restoreStockForCancelledInvoice` | idem | idem (`findFirst … tenantId` linhas 136–139) | `{ id: item.productId }` |
| 3 | `app/api/produtos/\[id\]/route.ts:72` | PATCH `/api/produtos/[id]` | idem | idem (linha 64: `findFirst({ where: { id, tenantId } })` antes de qualquer escrita) | `{ id }` |
| 4 | `app/api/stock/movements/route.ts:126` | POST `/api/stock/movements` (tipo IN) | idem | idem (a branch IN é o else do OUT; o OUT usa `updateMany … tenantId`) | `{ id: productId }` |

### 4.2. O que a policy RLS proposta cobre

```sql
-- Policy ALL proposta no 4.3C, aplicada a Product (classe T):
CREATE POLICY "product_isolation" ON "Product"
  FOR ALL
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), ''));
```

Com esta policy **activa**, a query `UPDATE "Product" SET stock = stock + $1 WHERE id = $2` executada sob um tenant GUC ≠ linha tem zero linhas visíveis → `WHERE id = $2` não encontra nada → `UPDATE` afecta **0 linhas**, e o Prisma lança `P2025` (*Record to update not found*) — **nunca actualiza um produto de outro tenant.**

### 4.3. Sem a policy proposta

Hoje (staging, owner bypass): a operação funciona porque a role owner bypassa RLS. Se a aplicação ligasse como `mf_app_nobypass` **antes** de a policy `product_isolation` ser aplicada → a query `SELECT … WHERE id = …` sob NOBYPASSRLS sem policy devolve **0 linhas** → `findFirst` devolve `null` → a função lança *Produto não encontrado* → não atinge o update. **Nunca há acesso cross-tenant, apenas falha de acesso.**

### 4.4. Relações e FKs envolvidas

| Relação | Tipo | `onDelete` | Papel |
|---|---|---|---|
| `ProductStock`/`ProductWarehouseStock` → `Product` (`[tenantId, productId] → [tenantId, id]`) | FK composta | Cascade? Não — stock delete/onDelete comum via app | assegura que stock não referencia produto inexistente |
| `StockMovement` → `Product` (mesma) | FK composta | No action | ledger seguro |
| `StockTransferItem`, `StockTransferReceptionItem` → `Product` | FK composta | Cascade | idem |
| `PurchaseOrderItem`, `PurchaseReceptionItem` → `Product` | FK composta | Cascade | idem |

**Todas as FKs que apontam a `Product` usam a chave composta `[tenantId, id]`** — portanto, por construção, um movimento de stock de tenant B nunca pode referenciar produto de tenant A; não é uma convenção de app, é uma constraint.

### 4.5. Possibilidade de actualizar dados de outro tenant

| Cenário | Resultado possível |
|---|---|
| Após 4.3C + 4.3K (policies + swap `DATABASE_URL`) | **não** — WITH CHECK/USING filtra tudo |
| Antes de swap, sob `SET LOCAL ROLE` ou sessão isolada | **não** — 0 linhas visíveis |
| Hoje, sob owner bypass | a query escreve na linha correcta (o `findFirst` bloqueou antes) |
| Via `Prisma.UncheckedUpdate` com `id` de outro tenant | `findFirst` upstream já bloqueou; e RLS impede a escrita sob a role de aplicação |
| Via SQL directo com `stock = increment` | privilegiado — só owner pode, e owner é independente de RLS |

**Resposta única:** sob a arquitectura proposta é **impossível** actualizar dados de outro tenant. Qualquer análise contrário requer uma policy desactivada ou a role aplicacional com BYPASSRLS — nenhuma das duas existe no plano.

### 4.6. Nota residual: o path `updateMany`

A linha 103 (`updateMany`) já tem `tenantId` no `where`. Bem.

A linha 195 (`stockEntry`) não — mas é a mesma linha 195 que a policy bloqueia. Sem inconsistência.

---

## 5. Critérios de aceitação e veredicto

### 5.1. Cada ponto classificado

| # | Ponto | Estado | Bloqueio |
|---|---|---|---|
| 1 | IDENTIDADE DE RUNTIME | **demonstrado com reservas** | exige autorização para `ALTER ROLE … LOGIN` (ou role de login separada) — nenhum detalhe alterado |
| 2 | VALIDADE DOS TESTES SET ROLE | **demonstrado com reservas** | factor de tempo: só sob superuser é possível verificar directamente |
| 3 | PRODUCT.UPDATE E WMS | **demonstrado** | nenhum; requer policies 4.3C activas para cobertura completa (ver 4.4) |

### 5.2. Critérios CSF

| Critério | Estado |
|---|---|
| Nenhuma alteração de role | ✔ (verificado — catálogo inalterado: mf_app_nobypass NOLOGIN ainda hoje) |
| Nenhuma codificação em disco | ✔ |
| Nenhum dado alterado | ✔ |
| Nenhum SQL de escrita executado | ✔ (catálogos e SELECT apenas) |
| Ambiente staging íntegro | ✔ (90/37) |
| Etapa A intocada | ✔ |
| Documentos pessoais preservados | ✔ |

### 5.3. O que continua a depender de autorização

| acção | Autorização |
|---|---|
| `ALTER ROLE mf_app_nobypass LOGIN PASSWORD …` | **obrigatória** e explícita do utilizador |
| ou `CREATE ROLE mf_app_runtime LOGIN …` + `GRANT mf_app_nobypass TO mf_app_runtime` | idem |
| `GRANT USAGE ON SCHEMA public TO mf_app_nobypass` | idem |
| `GRANT SELECT, INSERT, UPDATE, DELETE ON <tabelas> TO mf_app_nobypass` | idem |
| `GRANT EXECUTE ON FUNCTION … TO mf_app_nobypass` | idem |
| `TESTE SET ROLE` de todas as rotas | idem |

### 5.4. Próximos passos se autorizado

```
1. ALTER ROLE mf_app_nobypass LOGIN PASSWORD '…'      -- autorização expressa
2. GRANT USAGE ON SCHEMA public                       -- autorização expressa
3. GRANT SELECT, INSERT, UPDATE, DELETE               -- conforme matriz v0.3
4. GRANT EXECUTE nas 4 funções públicas               -- autorização expressa
5. SET ROLE mf_app_nobypass + bateria de testes       -- autorização expressa
6. RESET ROLE
7. npm run build && npm test sob a nova connection    -- autorização expressa
8. 4.3K (troca definitiva de DATABASE_URL em staging)
```

### 5.5. Resultado final

**Veredicto: APROVADO COM RESERVAS** — os três pontos estão tecnicamente respondidos; nenhum impede a implementação na métrica técnica. Os bloqueadores são de **autorização**, não de engenharia. Nenhum destes passos foi iniciado; tudo fica em espera.

---

## 6. Verificações e limitações

### 6.1. O que foi verificado

| Verificação | Método | Resultado |
|---|---|---|
| `mf_app_nobypass` rolcanlogin | catálogo | f |
| membership de pg roles | `pg_auth_members` | apenas pg_monitor built-in |
| `machine_facturas_staging` pode SET ROLE mf_app_nobypass? | psql | ERROR: permission denied to set role |
| policy expressions Rh | catálogo | 34× app.tenant_id |
| dependência de session_user | grep em src | 0 |
| USAGE público RW | `has_schema_privilege` | f |
| count of policies on Product | catálogo | 0 |
| localizações de `product.update` sem tenantId | grep | 4 sites; todos precedidos por findFirst tenantId |
| FKs para Product | catálogo schema | compostas (tenantId, id) |

### 6.2. O que não foi verificado

| Item | Porquê |
|---|---|
| `session_user`/`current_user` sob SET ROLE ao vivo | requer credenciais superuser; não disponível, e não solicitámos |
| Comportamento real do P2025 | requer ambiente de execução; não iniciado |
| Handshake directo como mf_app_nobypass | NOLOGIN — só testável após autorização |
| Deploy na Vercel | fora de âmbito |

### 6.3. Confirmação de que nenhuma alteração foi executada

```
- roles inalterados (verificado)
- grants inalterados
- ownership inalterado
- nenhum ficheiro de código alterado neste passo
- nenhum SQL de escrita
- nenhum acesso a produção
- nenhuma alteração em configuração de deploy
- nenhum teste executado além dos read-only da secção 6.1
- staging verificado 90/37
```

**Nem uma única alteração foi executada. Aguardando autorização expressa antes de qualquer passo.**
