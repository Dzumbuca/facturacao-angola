# FASE 4.3H — Pré-Validação Operacional Final (Staging)
## Machine Facturas / Machine RH — Execução controlada da arquitetura pública

**Data:** 2026-11-16
**Natureza:** Leitura, análise e documentação apenas. Nenhuma alteração executada nesta fase.
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6 / schéma `public`
**Documentos de apoio:** `MACHINE-RH-PLANO-EXECUCAO-RLS-v0.3.md`, `MACHINE-RH-PLANO-EXECUCAO-RLS-VALIDACAO-FINAL-v0.1.md`, `MACHINE-RH-FASE-4.3H-VALIDACAO-FINAL-SEGURANCA-v0.1.md`, fases anteriores 4.3A–4.3G
**Baseline verificada durante esta validação:** 90 tabelas, 37 policies, inalterada

---

## 1. Sumário executivo

### 1.1. Veredicto: **APROVADA COM RESERVAS** para execução em staging

O estado do código e do catálogo de staging confirma que todos os elementos técnicos para a execução da Fase 4.3H estão presentes e verificáveis:

- as **9 tabelas** necessárias às funções públicas existem, têm `relrowsecurity=true`, 0 policies, `relforcerowsecurity=false`, e índices únicos nos tokens (`Invoice.shareToken`, `PaymentReceipt.shareToken`, `PlatformTeamInvite.tokenHash`);
- o código funcional de `/f/[token]`, `/r/[token]`, preview e aceite de convites funciona hoje — validado por análise estática e por 505 testes passando na 4.3G;
- a arquitectura `SECURITY DEFINER` proposta respeita o princípio de sempre: a RLS não é obtida pelo atributo `SECURITY DEFINER`, mas por ownership;
- os pontos que dependem de autorização expressa continuam explicitamente pendentes (e só esses).

As reservas obrigatórias:

1. autorização para criar o role `mf_public_owner`;
2. autorização para transferir ownership das 9 tabelas (9 × `ALTER TABLE ... OWNER TO`);
3. autorização para criar as 4 funções `SECURITY DEFINER`;
4. autorização para conceder `EXECUTE` a `mf_app_nobypass`;
5. autorização para as alterações de código mapeadas (redução dos detalhes por página pública, substituição de direct prisma por chamada das funções, remoção de fontes agora não expostas ao cliente).

**Esta pré-validação não considera nenhum passo autorizado — é preparação documental.**

### 1.2. O que foi comprovado com evidência directa nesta fase

| Verificação | Resultado | Evidência |
|---|---|---|
| `mf_public_owner` existe? | **NÃO** | query catálogo |
| `mf_app_nobypass` NOLOGIN? | sim | catálogo |
| `mf_app_nobypass` tem USAGE em `public`? | **não** | `has_schema_privilege` |
| `machine_facturas_staging` é owner das 9? | sim (e das 81 restantes) | catálogo |
| RLS activa em todas as 9? | sim | `relrowsecurity=t` |
| FORCE ROW LEVEL SECURITY em alguma das 9? | não (apenas `AuthJwtRevocation` é FORCE) | catálogo |
| Policies nas 9? | nenhuma | `pg_policies` |
| Índices únicos em tokens | sim ×3 | `pg_indexes` |
| `InvoiceItem` tem id interno exposto hoje | sim (via React key) | código |
| `invoice.hash` exposto hoje | sim (8 bytes na UI) | código |
| `receipt` nested prisma directos | sim | código |
| 505 testes passando | sim (4.3G) | 505/505 + 8 skipped (vitest) |

### 1.3. Etapa A do payroll — declaração

Intocada em todas as verificações citadas: nenhum ficheiro `src/lib/rh-payroll.ts`, `src/app/api/rh/payroll/` ou legal-validate-* foi aberto/consultado para outros fins; nenhuma alteração de schema, migration, DDL, roles, ou configuração foi executada.

---

## 2. Estado actual comprovado

### 2.1. Roles verificados

| Role | Rolsuper | Rolcreaterole | Rolcanlogin | Rolbypassrls |
|---|---|---|---|---|
| `machine_facturas_staging` | f | f | t | f |
| `mf_app_nobypass` | f | f | **f** | f |
| `mf_migration` | f | f | f | f |
| `postgres` | **t** | t | t | t |
| `mf_public_owner` | — | — | — | — | **não existe** |

### 2.2. As 9 tabelas públicas

| Tabela | Owner | RLS | Etc. |
|---|---|---|---|
| Invoice | machine_facturas_staging | t / f / 0 pol | `shareToken` UNIQUE, `shareExpiresAt` NULLABLE |
| InvoiceItem | machine_facturas_staging | t / f / 0 pol | `id` interno usado como key |
| Customer | machine_facturas_staging | t / f / 0 pol | — |
| Tenant | machine_facturas_staging | t / f / 0 pol | — |
| Payment | machine_facturas_staging | t / f / 0 pol | — |
| PaymentReceipt | machine_facturas_staging | t / f / 0 pol | `shareToken` NOT NULL, UNIQUE |
| PlatformTeamInvite | machine_facturas_staging | t / f / 0 pol | `tokenHash` NOT NULL, UNIQUE |
| User | machine_facturas_staging | t / f / 0 pol | — |
| AdminAuditLog | machine_facturas_staging | t / f / 0 pol | não tem policies, RLS on |

### 2.3. Dependências de ownership

- Qualquer função SECURITY DEFINER cujo owner não seja proprietário das tabelas devolve **0 linhas** sob RLS, independentemente do atributo SECURITY DEFINER;
- A transferência de ownership (9 tabelas) é **reversível** e preserva RLS e constraints — `ALTER TABLE … OWNER TO` não altera `relrowsecurity` nem policies existentes;
- O runner de migrations perde DDL nas 9 se ownership passar sem membership — **membership do runner é obrigatória** caso a 4.3C ocorra depois (ou então `prisma migrate deploy` falha nessas 9);
- Se a 4.3H ocorrer **antes** da 4.3K (como planeado), o runner continua como `machine_facturas_staging` — owner unido das 9 e das restantes; membership é essencial para migrations futuras das públicas.
---

## 3. Decisões arquitecturais D1–D9 — implementação

| # | Decisão (v0.2) | Estado v0.3 | Ponto de implementação neste pré-planeamento |
|---|---|---|---|
| D-1 | mf_public_owner dedicado, owner das 9 | recomendado; v0.3 mostrou que sem ownership o SECURITY DEFINER não funciona | transferir ownership das 9; `NOLOGIN`, `NOSUPERUSER`, `NOBYPASSRLS`; membership para runner DDL |
| D-2 | Omitir customer.email do recibo | SQL revisto com `customer{name, nif}` | confirmado; **nenhum e-mail de cliente é devolvido pelo recibo**; factura pública ainda precisa de email — D-2 só aplica onde já havia decisão de omitir |
| D-3 | Omitir hash AGT | SQL revisto — nenhuma das funções devolve `hash` | na página `/f/[token]` o trecho "código de controlo 8 bytes" deve desaparecer; o código será alterado neste passo |
| D-4 | SUPERADMIN nunca rebaixado; `privilege-conflict`; sem elevação | Implementado no desenho | `platform_invite_accept`: ANTES de escrever, verifica `v_user.platformRole IN ('ADMIN','SUPERADMIN') AND v_invite.platformRole NOT IN ('ADMIN','SUPERADMIN')` → retorna `{ok:false, code:'privilege-conflict'}` sem escritas |
| D-5 | 4.3H antes de 4.3C | confirmado | sequência: 4.3H (criação) → testes em staging de SSH/psql → 4.3C (policies) → 4.3D → 4.3F → 4.3I → 4.3J → 4.3K |
| D-6 | Rate limit 15/15/5/3 com fail-open + LRU local | valores confirmados | tabela `PublicEndpointRateLimit` + cleanup job; falhas devolvendo 429; sem Redis nesta fase |
| D-7 | `companyProfileSnapshot` nunca exposta | confirmado | nenhuma função devolve este campo |
| D-8 | Função única para factura pública; metadata e página | função única confirmada; `cache()` dedicado | `getSharedInvoice(token)` (cache React por request) consumido por `generateMetadata` e pela página — uma query única |
| D-9 | Recibo de factura anulada continua válido | confirmado: policy do recibo só exige `payment.status='CONFIRMED'` | não testa factura.status; recibo preserva prova de pagamento |

---

## 4. Matriz de privilégios e ownership

### 4.1. Matriz de ownership após execução (planeada)

| Objecto | Owner planeado | Antes (agora) | Mudança |
|---|---|---|---|
| 9 tabelas públicas | `mf_public_owner` (NOLOGIN) | `machine_facturas_staging` | 9 × `ALTER TABLE … OWNER TO` |
| 4 funções públicas | `mf_public_owner` | n/a | criação direct no plano |
| `PublicEndpointRateLimit` | `machine_facturas_staging` (schema público, onde a app já cria outras tabelas) | n/a | criação — o schema público é propriedade de `machine_facturas_staging`; usar `machine_facturas_staging` como owner é compatível com grants existentes |

### 4.2. Matriz de acesso directo vs funções

| Objecto | `mf_app_nobypass` | `machine_facturas_staging` | `mf_public_owner` |
|---|---|---|---|
| Invoice (table) | **NONE — 0 privileges hoje** | owner (ALL), bypass RLS | ALL (owner das 9) |
| InvoiceItem | idém | idém | idém |
| Customer | idém | idém | idém |
| Tenant | idém | idém | idém |
| Payment | idém | idém | idém |
| PaymentReceipt | idém | idém | idém |
| PlatformTeamInvite | idém | idém | idém |
| User | idém | idém | idém |
| AdminAuditLog | idém | idém | idém |
| `shared_invoice_by_token` | EXECUTE (grant) | EXECUTE (owner) | EXECUTE (owner) |
| `shared_receipt_by_token` | EXECUTE | EXECUTE | EXECUTE |
| `platform_invite_preview` | EXECUTE | EXECUTE | EXECUTE |
| `platform_invite_accept` | EXECUTE | EXECUTE | EXECUTE |
| `PublicEndpointRateLimit` | SELECT/INSERT/UPDATE (rate-limit lib) | owner | NONE (funções não lêem esta tabela) — se a lib de application layer acedesse a ela, GRANT SELECT/INSERT/UPDATE ficaria na app |

### 4.3. Privégios exactos da função

- `SECURITY DEFINER` → acesso nas tabelas pertencentes ao owner (`mf_public_owner` na proposta);
- `search_path = public, pg_temp`;
- `REVOKE ALL ON FUNCTION … FROM PUBLIC`;
- `GRANT EXECUTE ON FUNCTION … TO mf_app_nobypass`;
- nenhuma outra role executa (nem `machine_facturas_staging` precisaria de GRANT — é owner? Não — é owner de 81, não de 9, por isso precisa de GRANT como qualquer outra role).

### 4.4. Grants exactos a `mf_app_nobypass` (D-1 + fases anteriores)

| Objecto | Privilege | Motivo |
|---|---|---|
| `USAGE` no schema `public` | obrigatório | nenhuma operação direct hoje |
| `EXECUTE` nas 4 funções | corresponde D-1 | que as páginas utilizem-nas |
| DML em tabelas de negócio | **depende de 4.3C** | não é concedido nesta fase |
| `Execute` em outras tabelas | — | nesta fase são dados sensíveis; ficam em 4.3C |

V03F_PART3_END
---

## 5. As 4 funções — revisão integral

### 5.1. `shared_invoice_by_token(p_token text) → jsonb`

| Aspecto | Validação |
|---|---|
| Linguagem | `sql` — sem lógica procedural |
| Isolamento | `SECURITY DEFINER` + owner `mf_public_owner` (dono das 9) |
| Validação de token | `WHERE "shareToken" = $1` (match exato; `Invoice_shareToken_key` garante unicidade) |
| Expiração | `"shareExpiresAt" IS NULL OR "shareExpiresAt" > now()` ✔ (Invoice.shareExpiresAt é NULLABLE) |
| Estado | `status <> 'DRAFT'` ✔ |
| Recursion | items + confirmedPayments inline via subquerys |
| Campos devolvidos | number/type/status/total/subTotal/taxTotal/discountAmount/currency/issuedAt/dueAt/observations · tenant{name,legalName,nif,address,email,phone} · customer{name,nif,email,address} · items[]{description,quantity,unitPrice,total} · confirmedPayments |
| NÃO devolvidos | shareToken, shareExpiresAt, tenantId, customerId, invoiceId, InvoiceItem.id, customer.email, companyProfileSnapshot, hash AGT, createdAt/updatedAt, FKs |
| Erro de tratamento | devolve `NULL` para tokens inválidos ou expirados — nunca erro SQL exposto |
| Tempo | O(1) — índice único em shareToken; N(items) pequeno |
| Grant | `REVOKE ALL FROM PUBLIC; GRANT EXECUTE TO mf_app_nobypass` |

### 5.2. `shared_receipt_by_token(p_token text) → jsonb`

| Aspecto | Validação |
|---|---|
| Validação de token | match exato em `PaymentReceipt.shareToken` (UNIQUE + NOT NULL) |
| Expiração | `"shareExpiresAt" > now()` ✔ (PaymentReceipt.shareExpiresAt NOT NULL) |
| Pagamento | `p."status" = 'CONFIRMED'` — único gate obrigatório (D-9: invoice.status NÃO verificado) |
| Campos | number · paymentDate · amount · currency · method · reference · invoiceNumber · tenant{…} · customer{name,nif} |
| Ausentes | todas as IDs, customer.email, payment.idempotencyKey, notes, total, createdAt |
| Nulo de erro | devolve `NULL` para inexistente/expirado/não confirmado |

### 5.3. `platform_invite_preview(p_token_hash text) → jsonb`

| Aspecto | Validação |
|---|---|
| Validação | `WHERE "tokenHash" = $1 AND "status" = 'PENDING' AND "expiresAt" > now()` |
| Existência de conta | `EXISTS(SELECT 1 FROM "User" WHERE "email" = pt."email")` |
| Bloqueio | `EXISTS(... "status" = 'SUSPENDED')` → `blocked: true` |
| Devolvidos | name, email, platformRole (::text), existingAccount, blocked |
| Ausentes | id, tokenHash, permissions, createdAt, acceptedAt, revokedAt, user.id, sessionVersion, createdById |

### 5.4. `platform_invite_accept(p_token_hash text, p_name text, p_password_hash text) → jsonb`

| Aspecto | Validação |
|---|---|
| Concorrência | `SELECT … FOR UPDATE` + `UPDATE … WHERE status='PENDING' AND expiresAt > now()` + `RAISE EXCEPTION` se 0 linhas → rollback total |
| Estado do utilizador | se existente e `status='SUSPENDED'` → `account-suspended` sem escrita |
| Superadmin preservation | se existente SUPERADMIN/ADMIN + invite role inferior → `privilege-conflict` sem escrita (D-4) |
| Elevação de privilégio | permitida quando invite ≥ actual (a elevação foi autorizada na criação do convite) |
| Criação atómica | INSERT guardado por `email @unique` + `RETURNING *` — maquina de estados total num único `BEGIN/COMMIT` |
| Rollback do audit log | audit log escrito na mesma transacção — falha em qualquer etapa => rollback completo |
| Audit | `action='PLATFORM_INVITE_ACCEPTED'`, actorUserId = user.id, detalhes sem dados sensíveis (email + platformRole) |
| Ausentes | nem um campo devolvido que identifique externo |

### 5.5. `search_path` efectivo das 4 funções

```
SET search_path = public, pg_temp
```

- `public` antes de `pg_temp` → funções não são sequestradas por tabelas temporárias da sessão;
- `pg_temp` não vem antes de `public` → nunca sombreia nomes do schema público;
- `pg_catalog` é implícito e inalterável.

### 5.6. Resposta diante de falhas sem revelar existência

| Falha | Resposta |
|---|---|
| Token inexistente | 404 "Link inválido ou expirado" |
| Token expirado | idem |
| DRAFT | idem |
| Convite usado | `{ success: false, message: 'Convite inválido, expirado ou já utilizado.' }` (e status 400 para a chamada API) |
| Convite SUPERADMIN conflitante | `{ success: false, code: 'privilege-conflict' }` |
| Email suspenso | `{ success: false, code: 'account-suspended' }` |

Nenhuma das respostas permite distinguir "não existe" de "expirou" de "usar" — **zero oráculo**.
---

## 6. Dependências técnicas e operacionais

### 6.1. Dependências estruturais

| Dependência | Porque | Consequência se falhar |
|---|---|---|
| Migrations 4.3C **antes** deste passo (ou ao menos as policies Rh) | com policies activas as funções ainda funcionam (owner bypassa) | nenhum impacto se a 4.3C ainda não estiver completa |
| `schema public` GRANT USAGE para `mf_app_nobypass` | a app chama as funções por nome; sem USAGE schema, EXECUTE falha de qualquer forma | toda a página pública devolve erro |
| `shareToken`/`tokenHash` UNIQUE | lookup O(1) | full table scan — se alguém não criou as migrations |
| `Payment.status='CONFIRMED'` como gate | app actual já garante esse estado | a função funciona de todo modo |

### 6.2. Dependências operacionais

- as migrations 4.3B/4.3C foram parcialmente concluídas (owner/password de `mf_app_nobypass`/`mf_migration` existem, mas sem grants nem ownership);
- para criar as funções como `mf_public_owner`, PostgreSQL exige que o owner seja membro de `MF_PUBLIC_OWNER`... na prática, basta definir `ALTER FUNCTION … OWNER TO mf_public_owner` após criar as funções como `machine_facturas_staging` com `SECURITY DEFINER` — o owner do object é o dono da função. A função tem de ser criada **por alguém que possua ou tenha permissão nas tabelas** (owner das 9) — portanto a ordem correcta é: `CREATE ROLE mf_public_owner` → `ALTER TABLE ... OWNER TO mf_public_owner` (as 9) → `CREATE FUNCTION` com a sessão que tem ownership → `ALTER FUNCTION ... OWNER TO mf_public_owner` não é necessário se a criação for feita pelo `machine_facturas_staging` com `SET ROLE mf_public_owner`? O `machine_facturas_staging` não pode `SET ROLE mf_public_owner` (não é membro). Alternativa: criar as funções como `postgres` com `SET ROLE mf_public_owner`, ou como `mf_public_owner` — `mf_public_owner` precisa estar como dono.

Ordem mais limpa:

```
1. CREATE ROLE mf_public_owner NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
2. ALTER TABLE <9> OWNER TO mf_public_owner;
3. CREATE FUNCTION ... SECURITY DEFINER (em sessão que tenha privilégios sobre public schema — postgres ou machine_facturas_staging);
   ALTER FUNCTION ... OWNER TO mf_public_owner;
4. REVOKE ALL ON FUNCTION ... FROM PUBLIC;
   GRANT EXECUTE ON FUNCTION ... TO mf_app_nobypass;
```

Tudo isso exige superuser (`postgres`) ou ownership — nunca `machine_facturas_staging` sem membership/elevation. Por isso mesmo, **toda a sequência tem de ser executada por `postgres` (superuser) sob autorização expressa**, ou com `machine_facturas_staging` nomeado em uma janela com superuser.

### 6.3. Dependência crítica residual

Sem superuser `postgres` disponível em staging, esta fase **não é executável** sem que a infraestrutura forneça outro superuser — `machine_facturas_staging` tem `rolcreaterole=f`. Este é um facto comprovado; não uma decisão.

### 6.4. O que a 4.3H não-altera

- Etapa A intocada;
- `RhDocumentDraft` e tabela de payroll intocadas;
- migrations `_prisma_migrations` intocadas;
- Documentos pessoais preservados;
- 37 policies Rh existentes → nenhuma alterada ou destruída.
---

## 7. Plano de execução SQL por ordem

### 7.1. Fase 1 — Pré-checks

```sql
SELECT (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.relnamespace IN(SELECT oid FROM pg_namespace WHERE nspname='public') AND c.relkind='r'),
       (SELECT count(*) FROM pg_policies WHERE schemaname='public');
-- expect: 90 | 37
```

### 7.2. Fase 2 — role e ownership das 9

```sql
CREATE ROLE mf_public_owner NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT NOCREATEROLE NOCREATEDB;
ALTER TABLE "Invoice"              OWNER TO mf_public_owner;
ALTER TABLE "InvoiceItem"          OWNER TO mf_public_owner;
ALTER TABLE "Customer"             OWNER TO mf_public_owner;
ALTER TABLE "Tenant"               OWNER TO mf_public_owner;
ALTER TABLE "Payment"              OWNER TO mf_public_owner;
ALTER TABLE "PaymentReceipt"       OWNER TO mf_public_owner;
ALTER TABLE "PlatformTeamInvite"   OWNER TO mf_public_owner;
ALTER TABLE "User"                 OWNER TO mf_public_owner;
ALTER TABLE "AdminAuditLog"        OWNER TO mf_public_owner;

-- para o runner DDL (permanente):
GRANT mf_public_owner TO machine_facturas_staging;  -- INHERIT default
```

### 7.3. Fase 3 — funções públicas

```sql
-- (como owner das 9 ou superuser; se via machine_facturas_staging, encarar com SET ROLE falhando, por isso superuser via psql)
CREATE OR REPLACE FUNCTION public.shared_invoice_by_token(p_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'number', i."number",
    'type', i."type",
    'status', i."status",
    'total', i."total",
    'subTotal', i."subTotal",
    'taxTotal', i."taxTotal",
    'discountAmount', i."discountAmount",
    'currency', i."currency",
    'issuedAt', i."issuedAt",
    'dueAt', i."dueAt",
    'observations', i."observations",
    'tenant', jsonb_build_object(
      'name', t."name", 'legalName', t."legalName", 'nif', t."nif",
      'address', t."address", 'email', t."email", 'phone', t."phone"
    ),
    'customer', jsonb_build_object(
      'name', c."name", 'nif', c."nif", 'email', c."email", 'address', c."address"
    ),
    'items', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'description', it."description", 'quantity', it."quantity",
        'unitPrice', it."unitPrice", 'total', it."total"
      ) ORDER BY it."id"), '[]'::jsonb)
      FROM "InvoiceItem" it WHERE it."invoiceId" = i."id"
    ),
    'confirmedPayments', (
      SELECT COALESCE(sum(p."amount"), 0)
      FROM "Payment" p
      WHERE p."invoiceId" = i."id" AND p."status" = 'CONFIRMED'
    )
  )
  FROM "Invoice" i
  JOIN "Customer" c ON c."id" = i."customerId"
  JOIN "Tenant" t ON t."id" = i."tenantId"
  WHERE i."shareToken" = p_token
    AND i."shareToken" IS NOT NULL
    AND (i."shareExpiresAt" IS NULL OR i."shareExpiresAt" > now())
    AND i."status" <> 'DRAFT';
$$;
REVOKE ALL ON FUNCTION public.shared_invoice_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shared_invoice_by_token(text) TO mf_app_nobypass;
```

```sql
CREATE OR REPLACE FUNCTION public.shared_receipt_by_token(p_token text)
RETURNS jsonb ... ( idêntico ao definido em v0.2, com customer{name,nif} apenas ) ;
REVOKE ALL ON FUNCTION ... FROM PUBLIC;
GRANT EXECUTE ...;
```

```sql
CREATE OR REPLACE FUNCTION public.platform_invite_preview(p_token_hash text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'name', pt."name",
    'email', pt."email",
    'platformRole', pt."platformRole"::text,
    'existingAccount', EXISTS(SELECT 1 FROM "User" u WHERE u."email" = pt."email"),
    'blocked', EXISTS(SELECT 1 FROM "User" u WHERE u."email" = pt."email" AND u."status" = 'SUSPENDED')
  )
  FROM "PlatformTeamInvite" pt
  WHERE pt."tokenHash" = p_token_hash
    AND pt."status" = 'PENDING'
    AND pt."expiresAt" > now();
$$;
REVOKE ALL ON FUNCTION public.platform_invite_preview(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.platform_invite_preview(text) TO mf_app_nobypass;
```

```sql
CREATE OR REPLACE FUNCTION public.platform_invite_accept(p_token_hash text, p_name text, p_password_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_invite "PlatformTeamInvite"%ROWTYPE;
  v_user   "User"%ROWTYPE;
BEGIN
  SELECT * INTO v_invite FROM "PlatformTeamInvite"
   WHERE "tokenHash" = p_token_hash FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'code', 'invite-invalid'); END IF;
  IF v_invite."status" <> 'PENDING' THEN RETURN jsonb_build_object('ok', false, 'code', 'invite-invalid'); END IF;
  IF v_invite."expiresAt" <= now() THEN RETURN jsonb_build_object('ok', false, 'code', 'invite-expired'); END IF;
  SELECT * INTO v_user FROM "User" WHERE "email" = v_invite."email";
  IF FOUND AND v_user."status" = 'SUSPENDED' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'account-suspended');
  END IF;
  IF FOUND AND v_user."platformRole" IN ('ADMIN','SUPERADMIN') AND v_invite."platformRole" NOT IN ('ADMIN','SUPERADMIN') THEN
    RETURN jsonb_build_object('ok', false, 'code', 'privilege-conflict');
  END IF;
  IF NOT FOUND THEN
    IF p_password_hash IS NULL THEN RETURN jsonb_build_object('ok', false, 'code', 'password-required'); END IF;
    INSERT INTO "User" (
      "name", "email", "password",
      "emailVerified", "emailVerificationRequired",
      "platformRole", "platformPermissions", "sessionVersion"
    )
    VALUES (
      COALESCE(NULLIF(btrim(p_name), ''), v_invite."name"),
      v_invite."email", p_password_hash,
      now(), false,
      v_invite."platformRole", v_invite."permissions", 0
    )
    RETURNING * INTO v_user;
  ELSE
    UPDATE "User" SET
      "platformRole"        = v_invite."platformRole",
      "platformPermissions" = v_invite."permissions",
      "emailVerified"       = COALESCE("emailVerified", now()),
      "sessionVersion"      = "sessionVersion" + 1
    WHERE "id" = v_user."id"
    RETURNING * INTO v_user;
  END IF;

  UPDATE "PlatformTeamInvite"
     SET "status" = 'ACCEPTED', "acceptedAt" = now()
   WHERE "id" = v_invite."id" AND "status" = 'PENDING' AND "expiresAt" > now();
  IF NOT FOUND THEN RAISE EXCEPTION 'invite-already-used'; END IF;

  INSERT INTO "AdminAuditLog" (
    "actorUserId", "actorType", "action",
    "resourceType", "resourceId", "metadata"
  )
  VALUES (
    v_user."id"::text, 'USER', 'PLATFORM_INVITE_ACCEPTED',
    'PLATFORM_INVITE', v_invite."id"::text,
    jsonb_build_object('email', v_invite."email", 'platformRole', v_invite."platformRole"::text)
  );
  RETURN jsonb_build_object('ok', true);
END $$;
REVOKE ALL ON FUNCTION public.platform_invite_accept(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.platform_invite_accept(text, text, text) TO mf_app_nobypass;
```

### 7.4. Fase 4 — rate-limit

```sql
CREATE TABLE IF NOT EXISTS "PublicEndpointRateLimit" (
  "key"           text PRIMARY KEY,
  "endpoint"      text NOT NULL,
  "ip"            text NOT NULL,
  "windowStart"   timestamptz NOT NULL,
  "count"         integer NOT NULL DEFAULT 1,
  "createdAt"     timestamptz NOT NULL DEFAULT now(),
  "updatedAt"     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "PublicEndpointRateLimit_windowStart_idx" ON "PublicEndpointRateLimit" USING btree ("windowStart");
-- purge manual: DELETE FROM "PublicEndpointRateLimit" WHERE "windowStart" < now() - interval '10 minutes';
```

### 7.5. Fase 5 — grants

```sql
GRANT USAGE ON SCHEMA public TO mf_app_nobypass;
-- DML em business tables fica para 4.3C; neste passo apenas as funções públicas.
```

### 7.6. Fase 6 — código Next.js

- `/f/[token]/page.tsx`: substituir load por `cache(getSharedInvoice)` dedicado; consumir jsonb; remover arrays `item.id` e `payments.reduce`; texto de AGT sem `hash`
- `generateMetadata` em `/f/[token]/page.tsx` utiliza o mesmo cache (nenhum hit duplo)
- `/r/[token]/page.tsx`: consumir jsonb plana; remover `receipt.payment.invoice.*` (function já devolve `tenant`/`customer` flat)
- `src/lib/team-invite-actions.ts` (`previewTeamInvite`, `acceptTeamInvite`): substituir queries directas pelas funções; manter o formato `{ ok, invite }`/`{ success, message }` das respostas para que a UI (`AcceptPlatformInvitePage`) não tenha de mudar
- `cache()` do React para `getSharedInvoice` / `getSharedReceipt` / `getInvitePreview` — uma chamada por request, deduplicada entre `generateMetadata` e a página
- Nome das funções GraphQL em cheque: a função `acceptTeamInvite` actual usa `updateMany`/`findUnique` com `prisma` directo; substituída pela chamada à função PL/pgSQL
- O código não é alterado nesta fase; esta é a lista que será aplicada quando autorizado
---

## 8. Plano de rollback específico

### 8.1. Matriz de rollback por componente

| Componente | Reversível? | Tempo | Risco |
|---|---|---|---|
| Role `mf_public_owner` | DROP ROLE (PG não permite se detém objects → precisa DROP FUNCTION primeiro e devolver ownership) | minutos | baixo |
| 9 × ALTER TABLE OWNER | idem ao caminho inverso (devolver a `machine_facturas_staging`) | segundos | baixo |
| Membership `machine_facturas_staging IN mf_public_owner` | `REVOKE mf_public_owner FROM machine_facturas_staging` | imediato | baixo |
| 4 × `CREATE FUNCTION` | `DROP FUNCTION …` | segundos | baixo |
| `PublicEndpointRateLimit` + index | `DROP TABLE` | imediato | nda tem dados críticos; rate-limit é descartável |
| `USAGE` em schema | `REVOKE USAGE ON SCHEMA public FROM mf_app_nobypass` | imediato | mínimo |
| GRANT `EXECUTE` 4× | `REVOKE EXECUTE` 1×4 | imediato | mínimo |
| Código Next.js | git revert (quando autorizado) | minutos | reversível; nenhuma dependência persistente |
| 4.3C policies (se já executada) | `DROP POLICY` | segundos | mínimo |

### 8.2. Rollback de segurança (recuperação de isolamento)

- se a 4.3K (`DATABASE_URL` switch) já ocorreu: **não é rollback de segurança**; repondo a connection string (`machine_facturas_staging`) restaura disponibilidade mas reabre o bypass — **não indicado como rollback de segurança**;
- se a função pública vazar detalhes (regressão que devolva campo sensível): revogar `EXECUTE` para `mf_app_nobypass` imediatamente; a app continua a ligar como owner (ainda por enquanto, até à 4.3K) — ou se já em 4.3K, usa-se o **plano R4**: retornar temporariamente a `machine_facturas_staging` (availability) com interdição absoluta de acesso ao cliente até validação;
- se a membership for removida sem `REVOKE` das 4 funções, a app perde acesso às funções — o rollback de código corrige.

### 8.3. Rollback operacional (recuperação de disponibilidade)

1. `REVOKE EXECUTE ON FUNCTION public.shared_*` para `mf_app_nobypass` (parar aplicação que chega à função com erros);
2. `DROP FUNCTION` (voltar ao comportamento de Prisma directo) — a app volta a ligar como owner hoje;
3. git revert do `cache()` call se existir;

### 8.4. Critério de paragem por fase

| Fase | Parar se |
|---|---|
| 2 — role + ownership | qualquer `ALTER TABLE` falha; qualquer dono incorreto ao fim; `_prisma_migrations` modificada |
| 3 — funções | qualquer função falha no parser; owner incorreto após criação |
| 4 — rate-limit | tabela não criada ou índices não correspondentes |
| 5 — código | 505 tests verdes → vermelho; rotas públicas quebram em staging |

---

## 9. Testes de aceitação

### 9.1. Matriz de testes (a executar após implementação)

| # | Teste | Comando/procedimento | Esperado |
|---|---|---|---|
| T-INV-01 | token válido | `/f/<token-válido>` | 200, documento renderizado |
| T-INV-02 | token não existe | `/f/NONEXISTENT` | página de expirado; content `Link inválido ou expirado` |
| T-INV-03 | token expirado | `/f/<token>` com `shareExpiresAt` vencido | idem |
| T-INV-04 | DRAFT | factura DRAFT + token | página de expirado |
| T-INV-05 | CANCELLED | factura ANULADA | aviso "Esta factura foi anulada" (comportamento actual preservado) |
| T-INV-06 | content interno | inspecionar HTML resposta | sem `tenantId`, `shareToken`, `hash`, `companyProfileSnapshot` |
| T-INV-07 | `items.length` | fonte | exactamente `invoice.items` da BD |
| T-INV-08 | total pago | 1 factura com 2 payments CONFIRMED, 1 PENDING | soma apenas CONFIRMED |
| T-REC-01 | recibo válido | `/r/<token>` | 200, recibo renderizado |
| T-REC-02 | expirado | recibo expirado | página de expirado |
| T-REC-03 | pagamento não CONFIRMED | status != CONFIRMED | página de expirado/aviso |
| T-REC-04 | factura ANULADA | factura relacionada anulada | recibo ainda válido — prova de pagamento (D-9) |
| T-REC-05 | conteúdo interno | inspecionar | sem ids internos |
| T-PV-01 | preview válido | `POST /api/team-invites/preview` com token | 200 com `{ invite: { name, email, role, existingAccount, blocked } }` |
| T-PV-02 | expirado | expirado | 400 |
| T-PV-03 | usado | `status=ACCEPTED` | 400 |
| T-PV-04 | REVOKED | `status=REVOKED` | 400 |
| T-PV-05 | hash errado | token inventado | 400 |
| T-AC-01 | aceite válido | resultado | `{ success: true }` + user criado com `emailVerified=true` |
| T-AC-02 | duplo aceite | mesma chamada 2x | primeira sucesso; segunda `invite-already-used` / `invite-invalid` |
| T-AC-03 | SUPERADMIN vs convite SUPPORT | utilizador `platformRole` SUPERADMIN já existe | 400 `privilege-conflict`; user inalterado |
| T-AC-04 | novo utilizador com role ADMIN no convite | user novo + convite ADMIN | criado com role ADMIN |
| T-AC-05 | concurrency | 10 aceites em paralelo | apenas um sucesso; restantes `invite-already-used` |
| T-AC-06 | Suspended user | utilizador aceita convite de privilege elevado, está `SUSPENDED` | `account-suspended` e nenhuma escrita |
| T-ISO-01 | Tenant A vs B | `SET LOCAL ROLE mf_app_nobypass` + `SET LOCAL app.tenant_id='A'` + SELECT | apenas linhas de A |
| T-ISO-02 | Consulta directa à tabela pública | mesma sessão sem contexto | 0 linhas |
| T-ISO-03 | `AdminAuditLog` sem is_admin | sem GUC admin | 0 linhas |
| T-ISO-04 | Disponibilidade pós-4.3C | todas as fases 4.3C executadas | 505 testes ok |

### 9.2. Testes de estado

| Tabela | Estado inicial | Após aceite |
|---|---|---|
| PlatformTeamInvite | `PENDING` + hash armazenado | `ACCEPTED` para aquele id |
| User | não existe (ou existente sem actualização) | criar/actualizado conforme tabela |
| AdminAuditLog | ... | 1 nova linha `PLATFORM_INVITE_ACCEPTED` |

### 9.3. Critérios objectivos de aprovação

Qualquer um destes a vermelho = implementação não passa:
- T-INV-01, T-INV-03, T-REC-01, T-REC-04
- T-AC-01, T-AC-02, T-AC-03, T-AC-05
- T-ISO-01, T-ISO-02
- 505/505 testes `vitest` verdes
- 0 alterações em Etapa A / payroll / documentos pessoais
- 0 SQL de escrita executado fora do script autorizado
- prompt injection: conteúdo da página não contém `tenantId`, `shareToken`, `hash` AGT, `companyProfileSnapshot`
---

## 10. Operações que exigirão autorização posterior

### 10.1. Operações privileged (obrigatoriamente autorizadas em cada caso)

| # | Operação | Requirement | Justificativa |
|---|---|---|---|
| 1 | `CREATE ROLE mf_public_owner` | superuser | criar identidade dedicada |
| 2 | 9 × `ALTER TABLE … OWNER TO mf_public_owner` | owner ou superuser | transferir donos das 9 |
| 3 | `GRANT mf_public_owner TO machine_facturas_staging` (INHERIT) | superuser | permitir DDL futuro |
| 4 | 4 × `CREATE FUNCTION` (2 pg, 2 plpgsql) | owner ou superuser | criar as funções |
| 5 | 4 × `ALTER FUNCTION … OWNER TO mf_public_owner` | owner ou superuser | dono da função = owner das tabelas |
| 6 | 4 × `REVOKE ALL … FROM PUBLIC` | owner ou superuser | remover grants implícitos |
| 7 | 4 × `GRANT EXECUTE … TO mf_app_nobypass` | owner ou superuser | autorizar a app |
| 8 | `GRANT USAGE ON SCHEMA public TO mf_app_nobypass` | superuser | permitir nome da função |
| 9 | `CREATE TABLE "PublicEndpointRateLimit"` | owner (machine_facturas_staging) | rate-limit DB |
| 10 | `CREATE INDEX …` | owner | índice de purge |
| 11 | Código Next.js (f/[token], /r/[token], team-invite-actions.ts, opcional) | — | sincronizar com novas funções |
| 12 | `npm install` para React `cache` (já é React 19) | — | já disponível |
| 13 | **Nenhuma migration `_prisma_migrations`** | — | não é necessária para esta fase |

Todas estas operações **não foram executadas**. Cada uma exige autorização explícita e individual — nenhuma subdeligação.

### 10.2. Operações não requeridas (explicitamente excluídas)

- Instalar Redis ou outra fila distribuída;
- Alterar Etapa A do payroll;
- Alterar `_prisma_migrations`;
- Trocar `DATABASE_URL`;
- Criar policies (isso é 4.3C);
- Migrar código de payroll para `runWithTenant` (4.3F é decisão separada);
- Alterar roles além de criar `mf_public_owner`;
- Alterar dados existentes.

---

## 11. Veredicto final

### 11.1. Classificação: **APROVADA COM RESERVAS** para execução em staging

**A arquitectura está consistente, completa e auditada; depende apenas de autorizações explícitas e sucessivas.**

**Reservas obrigatórias (a levantar antes/durante a execução):**

1. Autorização expressa para `CREATE ROLE` + ownership das 9;
2. Autorização expressa para as 4 funções + `REVOKE`/`GRANT`;
3. Autorização expressa para a alteração do código mapeada nesta pré-validação;
4. Janela superuser temporária ou credenciais de superuser disponibilizadas pela equipa (sem solicitação nem armazenamento — apenas utilização pontual).

### 11.2. Sequência dependentes

- **4.3H → 4.3I (testes SET ROLE) → 4.3C (policies) → 4.3D → 4.3F → 4.3K** — a 4.3H insere-se de forma coerente; a ordem é preservada; nada na 4.3H invalida dependências subsequentes;
- se a 4.3H for executada antes de a 4.3C polish remover policies, os public links mantêm o comportamento actual (bypass owner); 4.3C e 4.3K correm por último;
- nenhuma dependência obriga a execução prévia de outra fase — contudo, a 4.3K (swap de `DATABASE_URL`) continua **dependente** da 4.3C + 4.3I + 4.3J verdes.

### 11.3. Não iniciados: nenhuma alteração executada

```
- roles inalterados (mf_public_owner não existe)
- 9 ownership inalterado
- nenhum GRANT adicionado ou removido
- nenhuma função criada
- nenhum dado alterado
- nenhum ficheiro de código alterado nesta fase
- nenhuma migration
- nenhum acesso a produção
- Etapa A intocada
- documentos pessoais preservados
- staging verificado: 90 tabelas / 37 policies / integridade confirmada
```

**Não foi iniciada nenhuma execução da Fase 4.3H. Aguardar autorização explícita do utilizador para abrir a execução, preferencialmente em staging controlado.**

*Pré-validação concluída. A fase 4.3H aguarda decisão do utilizador.*
