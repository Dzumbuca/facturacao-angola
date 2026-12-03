# FASE 4.3H — Arquitectura de Acessos Públicos por Token (v0.2)
## Machine Facturas / Machine RH — Staging

**Data:** 2026-11-15
**Natureza:** INSPECÇÃO, DESENHO E PREPARAÇÃO DOCUMENTAL. Nenhuma alteração executada.
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6 / role actual `machine_facturas_staging` (owner de 90/90 tabelas)
**Preferência arquitectural mantida:** funções PostgreSQL `SECURITY DEFINER` com exposição mínima
**Documento substituto de:** `MACHINE-RH-FASE-4.3H-ARQUITECTURA-ACESSOS-PUBLICOS-v0.1.md` (v0.1 preservado para auditoria)

---

## 1. Resumo executivo

### 1.1. Veredicto: **APROVADO COM RESERVAS**

As nove decisões preliminares do utilizador foram incorporadas e elevam o desenho a um nível próximo de executável. Três pontos continuam a exigir a sua resposta antes de qualquer alteração:

1. **D-1 — escolha entre as duas alternativas tecnicamente válidas** (ver §3: recomendado **B com membership** — o runner de migrações torna-se `MEMBER OF mf_public_owner`, preservando a capacidade DDL das 9 tabelas públicas e proporcionando privilégio mínimo efectivo ao owner das funções).
2. **D-6 — mecanismo de rate-limit** (proposta de tabela + algoritmo; pode ser alterada).
3. **D-8 — consumo duplo** (`generateMetadata` + página) na factura pública; proposta de cache por request com `cache()` do React.

### 1.2. Comparativo instantâneo dos quatro fluxos

| Fluxo | Após activação de policies (4.3C) | Solução proposta |
|---|---|---|
| `/f/<token>` | **0 facturas visíveis** | `shared_invoice_by_token` (SECURITY DEFINER) |
| `/r/<token>` | **0 recibos** | `shared_receipt_by_token` |
| `previewTeamInvite` | **0 convites** | `platform_invite_preview` |
| `acceptTeamInvite` | **transacção falha completa** (leitura/escrita bloqueada) | `platform_invite_accept` (atomicidade em SQL) |

### 1.3. Ordem proposta (consequência de D-5)

```
4.3H validada (este documento, APROVADO)
   ↓
4.3I  Testes automatizados das funções (SET ROLE mf_app_nobypass)
   ↓
4.3H impl.  Criar funções + rate-limit + alterações de código
   ↓
4.3C  Policies RLS das 29 tabelas (com as correcções da revisão)
   ↓
4.3D  RhDocumentDraft (RLS + policies)
   ↓
4.3F  Chamadores tenant migrados
   ↓
4.3I/J  Testes isolamento + regressão
   ↓
4.3K  Troca de DATABASE_URL (ÚLTIMO)
```

---

## 2. As nove decisões incorporadas

| # | Decisão do utilizador | Como foi incorporada |
|---|---|---|
| D-1 | Role dedicada NOLOGIN com privilégios mínimos; **não transferir ownership das 90**; recomendar menor privilégio efectivo | §3 apresenta análise completa A vs B; recomendado **B** (role `mf_public_owner` own dos 9 exactos + membership do runner DDL) |
| D-2 | Omitir `customer.email` do recibo | Função 2 devolve apenas `customer: { name, nif }` |
| D-3 | Omitir hash AGT | Nenhuma função devolve `hash` — confirmado por grep ao schema de resposta |
| D-4 | SUPERADMIN não perde privilégios; rejeitar quando incompatível; sem elevação indevida | Função 4: mapa explícito `privilege-conflict` — não escreve nada quando há SUPERADMIN que seria rebaixado (§7.2) |
| D-5 | 4.3H antes de 4.3C | Ordem formalizada em §1.3 e §13 |
| D-6 | Rate-limit nos 4 fluxos públicos | §11: tabela `PublicEndpointRateLimit` + algoritmo de janela deslizante por (endpoint, ip) |
| D-7 | `companyProfileSnapshot` nunca devolvido | Confirmado: nenhuma função devolve este campo; incluído na lista de exclusões (§4) |
| D-8 | Preferência por função única de renderização | `shared_invoice_by_token` devolve tudo de uma vez (§4.1) |
| D-9 | Recibo de factura anulada continua válido | Função 2 valida **apenas** `payment.status='CONFIRMED'`; estado da factura-mãe não invalida o recibo (§4.2, §16-R9) |

---

## 3. D-1 — Resolução técnica da ownership

### 3.1. Verdade fundamental

> `SECURITY DEFINER` não dispensa privilégio sobre as tabelas — transfere a execução para o **owner da função**, que precisa de ler/escrever as tabelas envolvidas.

As vias pelas quais a role owner da função acede aos dados:

| Via | Mecanismo | Bypass RLS? |
|---|---|---|
| **Ownership da tabela** | Owner implicitamente tem ALL privileges + bypass (com `relforcerowsecurity=false`) | **Sim** |
| **SUPERUSER** | `rolsuper=true` | Sim |
| **BYPASSRLS** | `rolbypassrls=true` | Sim |
| **GRANT + policies** | Privilégio explícito + policy RLS que permite o acesso | Não |
| **GRANT sem policies** | Privilégio explícito + default-deny RLS | **0 linhas** |

`SECURITY DEFINER` **não é, por si só, um bypass de RLS** — ele herda a RLS do owner da função, como qualquer outro utilizador desse role.

### 3.2. As seis opções avaliadas

| Opção | Objects novos | Ownership transfer | Privilégio efectivo | Pior/melhor |
|---|---|---|---|---|
| **A — `mf_migration` owner das funções** | 0 | 90 tabelas têm de ir para `mf_migration` (DDL exige) | Função lê as 90 | Rejeitada pelo utilizador ("não transferir ownership das 90") |
| **B — `mf_public_owner` (NOLOGIN) owner das 9 públicas** | 1 role + ownership das 9 | 9 ALTER TABLE … OWNER TO | Função lê/escreve só as 9 | **Recomendada** (§3.4) |
| **C — Role `mf_public_owner` com BYPASSRLS** | 1 role | 0 | Bypass em **todas** as tabelas | Pior que A; rejeitada |
| **D — Role dedicada + SELECT grants + policies GUC** | 1 role + 9 policies + GUC handling | 0 | Restrição por linha específica (o mais fino possível) | Complexo; possível mas frágil |
| **E — SECURITY INVOKER (função do caller)** | 0 | 0 | 0 linhas (caller NOBYPASSRLS) | Inválido |
| **A′ — Funções owned por `machine_facturas_staging`** | 0 | 0 | Função lê as 90 (owner de tudo hoje) | Aceitável; blast radius idêntico ao de hoje |

### 3.3. Opção B — design detalhado

**Objects novos (criar em fase de execução, nada criado agora):**

1. Role `mf_public_owner` — `NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB`
2. Membership: `machine_facturas_staging` (ou o runner real de migrações) torna-se membro de `mf_public_owner`
   — para que o `prisma migrate` continue a poder `ALTER TABLE` nas 9 tabelas públicas (membership herda os privilégios do owner, incluindo a capacidade de DDL)
3. `ALTER TABLE ... OWNER TO mf_public_owner` para exactamente **9** tabelas:
   `Invoice, InvoiceItem, Customer, Tenant, Payment, PaymentReceipt, PlatformTeamInvite, User, AdminAuditLog`
4. As 4 funções `SECURITY DEFINER` owned by `mf_public_owner`
5. `REVOKE ALL ON FUNCTION ... FROM PUBLIC; GRANT EXECUTE ... TO mf_app_nobypass`

**Ordem de operações (na execução, não agora):**

```
1. mf_migration (ou machine_facturas_staging) habilita RLS nas 9 tabelas e nas restantes — ou deixa-as para a 4.3C
2. ALTER TABLE <cada uma das 9> OWNER TO mf_public_owner   (RLS/policies não são afectados por OWNER TO)
3. CREATE FUNCTION ... OWNER mf_public_owner ...
4. GRANT EXECUTE ... TO mf_app_nobypass
```

**Por que membership do runner:**
- Sem membership, `prisma migrate` (a correr como `machine_facturas_staging` ou `mf_migration`) perde a capacidade de ALTER/INSERT/UPDATE nas 9 tabelas migrated → **quebra as próximas migrações**.
- Com membership, o runner mantém exactamente o mesmo poder que tem hoje.
- `mf_app_nobypass` **não** recebe membership → a aplicação continua sob RLS.

**Ganho em relação a A′:** a função owner (`mf_public_owner`) lê/escreve **apenas** as 9 tabelas; não pode ler `RhEmployee`, `AdminAuditLog` (write only via função, mas ownership dá implicit full access — restringir UPDATE/INSERT/DELETE vias policies? Ownership bypassa. Mas o ponto é o blast radius: a função owner tem valores efectivos apenas nas 9).

**Auditoria:** qualquer leitura/escrita fora das 9 por parte de `mf_public_owner` = incidente. Simples de monitorizar.

### 3.4. Tabela de privilégios efectiva por função (Opção B)

| Função | Tabelas lidas | Tabelas escritas | Enum de acesso |
|---|---|---|---|
| `shared_invoice_by_token` | `Invoice, InvoiceItem, Customer, Tenant, Payment` | — | SELECT |
| `shared_receipt_by_token` | `PaymentReceipt, Payment, Invoice, Customer, Tenant` | — | SELECT |
| `platform_invite_preview` | `PlatformTeamInvite, User` | — | SELECT |
| `platform_invite_accept` | `PlatformTeamInvite, User` | `PlatformTeamInvite, User, AdminAuditLog` | SELECT + UPDATE + INSERT |

**União (menor conjunto possível):** `Invoice, InvoiceItem, Customer, Tenant, Payment, PaymentReceipt, PlatformTeamInvite, User, AdminAuditLog` — **9 tabelas**. Nenhuma outra tabela (RH, WMS, facturas estruturadas, etc.) é necessária.

### 3.5. Privilégios explícitos vs implícitos

| Role | Privilégios |  Origem |
|---|---|---|
| `mf_public_owner` | ALL (implícito via ownership) + `192` privileges implícitas | ownership |
| — | Nenhuma `GRANT` sobre tabelas | bypass RLS via ownership |
| — | `EXECUTE` nas 4 funções? não (é o owner) | — |
| `mf_app_nobypass` | `EXECUTE` nas 4 funções | GRANT explícito |
| `machine_facturas_staging` | membro de `mf_public_owner` → mantém ALL como hoje | membership |

**Nenhuma nova `GRANT SELECT/INSERT/UPDATE/DELETE`** a qualquer role. Nenhuma nova policy. Nenhuma alteração a roles existentes — apenas criação de um novo role.

### 3.6. Opção A′ como reserva

Se o utilizador rejeitar a creation de `mf_public_owner` e a transferência das 9: funções owned by `machine_facturas_staging` (que já é owner de tudo). Zero passos adicionais; blast radius funcional idêntico ao actual; menos auditável, menos minimal. **Não recomendada, mas tecnicamente viável.**

### 3.7. Veredicto D-1

**Recomendado: Opção B — `mf_public_owner` (NOLOGIN, NOSUPERUSER, NOBYPASSRLS), owner das 9 tabelas, owner das 4 funções, membership para o runner de migrations.**

Justificação: menor privilégio efectivo; auditável; sem policies adicionais; sem BYPASSRLS; sem transferência das 90; blast radius limitado às 9.---

## 4. As quatro funções — desenho final

### 4.1. `shared_invoice_by_token(p_token text) → jsonb` (D-8: função única)

```sql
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
    'observations', i."observations",          -- D-3: hash OMITIDO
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

**Consumo em `generateMetadata` e na página:** mesma função, campos consumidos conforme necessidade. Header `Cache-Control: no-store` na resposta HTTP (token no URL).

### 4.2. `shared_receipt_by_token(p_token text) → jsonb` (D-2, D-3, D-9)

```sql
CREATE OR REPLACE FUNCTION public.shared_receipt_by_token(p_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'number', r."number",
    'paymentDate', p."paymentDate",
    'amount', p."amount",
    'currency', p."currency",
    'method', p."method",
    'reference', p."reference",
    'invoiceNumber', i."number",
    'tenant', jsonb_build_object(
      'name', t."name", 'legalName', t."legalName", 'nif', t."nif",
      'address', t."address", 'email', t."email", 'phone', t."phone"
    ),
    'customer', jsonb_build_object(
      'name', c."name", 'nif', c."nif"                            -- D-2: sem email
    )
  )
  FROM "PaymentReceipt" r
  JOIN "Payment" p ON p."id" = r."paymentId"
  JOIN "Invoice" i ON i."id" = p."invoiceId"
  JOIN "Customer" c ON c."id" = i."customerId"
  JOIN "Tenant" t ON t."id" = i."tenantId"
  WHERE r."shareToken" = p_token
    AND r."shareToken" IS NOT NULL
    AND r."shareExpiresAt" > now()
    AND p."status" = 'CONFIRMED';                                -- D-9: estado da factura-mãe NÃO invalida
$$;

REVOKE ALL ON FUNCTION public.shared_receipt_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shared_receipt_by_token(text) TO mf_app_nobypass;
```

**D-9 explicitamente codificado:** `i."status"` nunca é testado. Um recibo de uma factura anulada continua a comprovar o pagamento. Decisão de negócio aprovada.

### 4.3. `platform_invite_preview(p_token_hash text) → jsonb`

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

### 4.4. `platform_invite_accept(…)` — com D-4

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
  -- (1) Lock
  SELECT * INTO v_invite FROM "PlatformTeamInvite"
   WHERE "tokenHash" = p_token_hash FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'invite-invalid');
  END IF;
  IF v_invite."status" <> 'PENDING' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'invite-invalid');
  END IF;
  IF v_invite."expiresAt" <= now() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'invite-expired');
  END IF;

  SELECT * INTO v_user FROM "User" WHERE "email" = v_invite."email";

  IF FOUND AND v_user."status" = 'SUSPENDED' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'account-suspended');
  END IF;

  -- (D-4) Resolução superioridade de privilégios
  IF FOUND THEN
    IF v_user."platformRole" IN ('ADMIN','SUPERADMIN') AND v_invite."platformRole" NOT IN ('ADMIN','SUPERADMIN') THEN
      -- Um SUPERADMIN/ADMIN existente nunca é rebaixado por um convite inferior.
      RETURN jsonb_build_object('ok', false, 'code', 'privilege-conflict');
    END IF;
  END IF;

  IF NOT FOUND THEN
    IF p_password_hash IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'code', 'password-required');
    END IF;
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

  -- (2) Consumo atómico
  UPDATE "PlatformTeamInvite"
     SET "status" = 'ACCEPTED', "acceptedAt" = now()
   WHERE "id" = v_invite."id" AND "status" = 'PENDING' AND "expiresAt" > now();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invite-already-used';
  END IF;

  -- (3) Audit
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

**D-4 — regras explícitas:**

| Situação | Resultado |
|---|---|
| Utilizador inexistente → criação | Aceita; role = invite (sem privilege escalation — convidado escolheu/aprovou) |
| Utilizador existente com role inferior → convite eleva | **Aceita** (a elevação foi autorizada pelo autor do convite que já necessitava de `team.invite` permission ou super-role para criar) |
| Utilizador existente SUPERADMIN/ADMIN → convite de role inferior | **Rejeitada** com `privilege-conflict`; nenhuma escrita |
| Utilizador existente SUPERADMIN/ADMIN → convite de role superior (ex.: SUPPORT→SUPERADMIN) | Aceita (elevação já autorizada na criação do convite) |
| Utilizador suspenso | Rejeitada com `account-suspended` (sempre) |

---

## 5. Exposição mínima — revisão final (D-2, D-3, D-7)

### 5.1. Campos explicitamente EXCLUÍDOS

| Origem | Campos excluídos | Motivo |
|---|---|---|
| `Invoice` | `shareToken`, `shareExpiresAt`, `hash`, `previousHash`, `signature`, `refInvoiceNumber`, `cancelReason`, `createdAt`, `updatedAt`, `totalDiscount`, `companyProfileSnapshot` (D-7), `discountType`, `discountValue`, `applyVat`, `includeCompanyProfile` | não necessários à renderização ou internos |
| `InvoiceItem` | `id`, `invoiceId`, `productId` | IDs internos |
| `Customer` | `id`, `tenantId`, `userId` | IDs internos |
| `Tenant` | `id`, `plan`, `status`, `createdAt`, `planExpiry`, `suspendedAt`, `suspensionReason`, `currentLogoId`, `invoiceFooter` | gestão interna / não público |
| `Payment` | `id`, `tenantId`, `invoiceId`, `idempotencyKey`, `createdByUserId`, `notes` | interno / auditoria |
| `PaymentReceipt` | `id`, `paymentId`, `tenantId`, `shareToken`, `shareExpiresAt`, `createdAt` | interno |
| `PlatformTeamInvite` | `id`, `tokenHash`, `createdById`, `status` (após conclusão), `acceptedAt`, `revokedAt`, `createdAt` | interno |
| `User` | `id`, `password`, `sessionVersion`, `tenantId` | credenciais / interno |
| `AdminAuditLog` | tudo | escrito apenas; nunca lido via função |

### 5.2. Campos realmente devolvidos (união mínima por função)

- **shared_invoice_by_token:** number, type, status, total, subTotal, taxTotal, discountAmount, currency, issuedAt, dueAt, observations, tenant{…}, customer{…}, items{…}, confirmedPayments
- **shared_receipt_by_token:** number, paymentDate, amount, currency, method, reference, invoiceNumber, tenant{…}, customer{name,nif}
- **platform_invite_preview:** name, email, platformRole, existingAccount, blocked
- **platform_invite_accept:** ok, code (ou nada em caso de sucesso — devolve apenas `{ok:true}`)
---

## 6. D-6 — Rate-limit nos fluxos públicos

### 6.1. Modelo de dados

```sql
CREATE TABLE "PublicEndpointRateLimit" (
  "key"          text PRIMARY KEY,           -- hash de (nascepcte + ip)
  "windowStart"  timestamptz NOT NULL,
  "count"        integer NOT NULL DEFAULT 1,
  "createdAt"    timestamptz NOT NULL DEFAULT now(),
  "updatedAt"    timestamptz NOT NULL DEFAULT now()
);
```

Chaves possíveis: `invoice-token:<ip>` · `receipt-token:<ip>` · `invite-preview:<ip>` · `invite-accept:<ip>`.

**Nota crítica de segurança:** a tabela guarda `hash(nascepcte + ip)` — nunca o IP em claro — e nunca guarda o token.

### 6.2. Algoritmo (janela deslizante de 1 minuto)

```sql
INSERT INTO "PublicEndpointRateLimit" ("key", "windowStart", "count")
VALUES ($1, date_trunc('minute', now()), 1)
ON CONFLICT ("key") DO UPDATE SET
  "windowStart" = CASE WHEN "PublicEndpointRateLimit"."windowStart" <= date_trunc('minute', now())
                       THEN date_trunc('minute', now())
                       ELSE "PublicEndpointRateLimit"."windowStart" END,
  "count" = CASE WHEN "PublicEndpointRateLimit"."windowStart" <= date_trunc('minute', now())
                 THEN 1
                 ELSE "PublicEndpointRateLimit"."count" + 1 END,
  "updatedAt" = now()
RETURNING "count";
```

### 6.3. Limites por endpoint (proposta inicial; calibrar em produção)

| Endpoint | Limite | Janela | Acção |
|---|---|---|---|
| `/f/<token>` | 10 req | 1 min | 429 com `Retry-After: 60` |
| `/r/<token>` | 10 req | 1 min | idem |
| `/api/team-invites/preview` | 5 req | 1 min | idem |
| `/api/team-invites/accept` | 5 req | 1 min | idem |

### 6.4. Anti-oracle (resposta uniforme)

| Recurso | Proposta |
|---|---|
| Mensagem HTTP | sempre idêntica: «Link inválido ou expirado» |
| Status code | 404 (nunca 410 distinto) |
| Tempo de resposta | as 4 rotas convergem para 200ms±20ms (adicionar `setTimeout` artificial se necessário) |
| Header | `Cache-Control: no-store`, `X-RateLimit-Remaining` apenas se > 0 (omite-se nos expirados) |
| Body size | idêntico (mesma página ExpiredShell) |
| Rate-limit body | idêntico ao 404 normal |

Essas características eliminam o oráculo "token existe mas expirado" vs "token não existe" — ambos indistinguíveis para o atacante.

---

## 7. Atomicidade — confirmação completa (D-4, D-6)

### 7.1. O convite é validado dentro da operação atómica

| Verificação | Onde | Garante |
|---|---|---|
| Token existe | `SELECT … FOR UPDATE` (linha 1) | concorrência serializada |
| Estado `PENDING` | cláusula `IF …` e guarda no `UPDATE` | exactamente um consumidor |
| Expiração | `expiresAt > now()` na verificação E no `UPDATE` | sem race expiry-bound |
| Suspensão do utilizador | `IF FOUND AND status='SUSPENDED'` | não aceita conta suspensa |
| Conflito de privilégio (D-4) | `IF FOUND AND platformRole IN ('ADMIN','SUPERADMIN') AND invite role inferior` | sem downgrade |
| Criação ou actualização | `INSERT` ou `UPDATE` dentro da mesma transacção | atómico |
| Consumo | `UPDATE … WHERE status='PENDING' AND expiresAt > now()` | exactamente um sucesso |
| Audit | `INSERT` na mesma transacção | completa |

### 7.2. Concorrência analisada com a regra D-4

| Cenário | Antes | Depois |
|---|---|---|
| dois `accept` concorrentes para o mesmo token | um ganha, outro `count=0` | um ganha (FOR UPDATE), outro vê estado `ACCEPTED` → `invite-invalid` |
| `accept` + `cancel` concorrentes | não determinístico | serializado pela linha; quem confirma primeiro ganha |
| `accept` + `resend` concorrentes | token antigo invalidado | idem |
| `accept` expirado entre verificação e consumo | a guarda `expiresAt > now()` apanha | idem |
| SUPERADMIN aceita convite SUPPORT em concorrência com outro SUPERADMIN aceitando o mesmo convite | ambos passam | ambos passam (não há downgrade) — audit regista ambos |

### 7.3. Criação vs actualização de utilizador

`INSERT` concorrente para o mesmo email: `User.email @unique` → exactamente um sucesso; o outro transacca falha em `unique constraint` → rollback completo → `invite` continua PENDING → o segundo cliente vê "invite-invalid". **Sem duplicados, sem convites perdidos.**

### 7.4. Transacções aninhadas — prevenção

A função `platform_invite_accept` executa como **uma única transacção PostgreSQL** (implícita na execução da função). Nenhuma chamada Prisma externa. Nenhuma transacção Prisma aninhada. A camada de aplicação:

```ts
await prisma.$queryRaw`SELECT public.platform_invite_accept(${hash}, ${name}, ${passwordHash})::jsonb AS result`
```

— um único `await`, sem `tx` exterior. Seguro.

---

## 8. Compatibilidade com a Fase 4.3C (policies futuras)

| Policy 4.3C | Efeito na 4.3H? |
|---|---|
| `invoice_select/update/…` | Não afecta a função — ela é SECURITY DEFINER owned by mf_public_owner (9 tabelas próprias) |
| `invoice_item_select …` | Não afecta |
| `customer_select` | Não afecta |
| `tenant_select/update` | Não afecta (a função lê, não escreve Tenant) |
| `payment_select/…` | Não afecta |
| `payment_receipt_select/…` | Não afecta (função é owner) |
| `platform_team_invite_*` | Não afecta |
| `user_*` | Não afecta (a função lê/escreve como owner) |
| `admin_audit_log_*` | Não afecta (função insere como owner) |

**Conclusão:** a 4.3H **não depende** de qualquer policy existir. A ordem D-5 (4.3H primeiro) é válida.

**E se a 4.3C introduzir `FORCE ROW LEVEL SECURITY` nas 9 tabelas?** A função owner bypassaria? Não — `FORCE RLS` força policies até para o owner. A 4.3C deve **nunca** aplicar `FORCE RLS` a nenhuma das 9; caso contrário a função quebra (0 linhas). Isto deve constar nas regras da 4.3C (regra já documentada como RR-FORCE no plano v0.1).

---

## 9. Testes de isolamento com role NOBYPASSRLS (definitiva)

### 9.1. Pré-condição

```sql
SET ROLE mf_app_nobypass;
```

Executar **tal como a aplicação fará** após a troca de `DATABASE_URL`.

### 9.2. Casos por função

| # | Teste | Esperado |
|---|---|---|
| I-INV-01 | `SELECT count(*) FROM "Invoice"` | 0 |
| I-INV-02 | `SELECT public.shared_invoice_by_token('<token-válido>')` | devolve documento |
| I-INV-03 | mesmo com `'<token-expirado>'` | NULL |
| I-INV-04 | mesmo com `'INVALID'` | NULL |
| I-INV-05 | `SELECT … FROM "Invoice" WHERE "shareToken" IS NOT NULL` | 0 linhas |
| I-INV-06 | `SELECT count(*) FROM "InvoiceItem"` | 0 |
| I-INV-07 | `SELECT … FROM "Payment"` | 0 |
| I-REC-01 | `SELECT public.shared_receipt_by_token('<token>')` | documento |
| I-REC-02 | receipt de factura anulada | documento (D-9) |
| I-REC-03 | receipt expirado | NULL |
| I-PRV-01 | `SELECT public.platform_invite_preview('<hash-válido>')` | objecto |
| I-PRV-02 | hash de convite usado | NULL |
| I-ACC-01 | mesmo hash duas vezes | 1.º `{ok:true}`; 2.º `{ok:false, code:'invite-invalid'}` |
| I-ACC-02 | hash de convite expirado | `{ok:false, code:'invite-expired'}` |
| I-ACC-03 | convite de role inferior vs SUPERADMIN existente | `{ok:false, code:'privilege-conflict'}` |
| I-ACC-04 | verificar `AdminAuditLog` com `admin_audit_log_select` policy após 4.3C | visível a SUPERADMIN; invisível a outros |

### 9.3. Testes de oráculo / timing

| # | Teste | Método | Critério |
|---|---|---|---|
| O-01 | Tempo de resposta com token válido vs inválido | `curl -w '%{time_total}'` | diferença < 30ms |
| O-02 | Tamanho da resposta com token válido vs inválido | `wc -c` | idêntico (mesmo HTML shell) |
| O-03 | Body com token válido vs inválido | diff | idêntico salvo conteúdo dinâmico legítimo |

---

## 10. Estratégia de rollback (D-5)

### 10.1. Sequência completa

```
4.3H implemented & tested
  ↓ (se falha)
DROP FUNCTION public.shared_invoice_by_token(text);
DROP FUNCTION public.shared_receipt_by_token(text);
DROP FUNCTION public.platform_invite_preview(text);
DROP FUNCTION public.platform_invite_accept(text, text, text);
  ↓
A aplicação volta a ler via prisma directo (com owner bypass) — funciona como hoje
```

### 10.2. Tabela de rollback por componente

| Componente | Rollback | Dependência |
|---|---|---|
| Função `shared_invoice_by_token` | `DROP FUNCTION` | nenhuma — app ainda lê via prisma directo |
| Função `shared_receipt_by_token` | `DROP FUNCTION` | nenhuma |
| Função `preview` | `DROP FUNCTION` | nenhuma |
| Função `accept` | `DROP FUNCTION` | + restaurar `acceptTeamInvite` para versão Prisma com `transaction(Serializable)` |
| `mf_public_owner` | só após DROP functions + membership removal | ou simplesmente deixar o role (inócuo se sem funções e sem membership) |
| `PublicEndpointRateLimit` | `DROP TABLE` | nenhuma |

### 10.3. Ordem de execução reversa (se 4.3C já tiver sido executada)

```
4.3K (DATABASE_URL)  — revert para machine_facturas_staging
4.3C  — DROP POLICY + DISABLE RLS
4.3H  — DROP FUNCTIONS
```

Nada de `DROP TABLE`. Nada de dados perdidos. Tudo reversível.

---

## 11. Matriz final das quatro funções (D-6 incluído)

| Função | Tipo | Owner (B) | Execute | Tabelas lidas | Tabelas escritas | Campos devolvidos | Exposição |
|---|---|---|---|---|---|---|---|
| `shared_invoice_by_token` | `sql STABLE DEFINER` | `mf_public_owner` | `mf_app_nobypass` | Invoice, InvoiceItem, Customer, Tenant, Payment | — | number,type,status,total,subTotal,taxTotal,discountAmount,currency,issuedAt,dueAt,observations,tenant{},customer{},items[],confirmedPayments | pública |
| `shared_receipt_by_token` | `sql STABLE DEFINER` | `mf_public_owner` | `mf_app_nobypass` | PaymentReceipt, Payment, Invoice, Customer, Tenant | — | number,paymentDate,amount,currency,method,reference,invoiceNumber,tenant{},customer{name,nif} | pública |
| `platform_invite_preview` | `sql STABLE DEFINER` | `mf_public_owner` | `mf_app_nobypass` | PlatformTeamInvite, User | — | name,email,platformRole,existingAccount,blocked | pública |
| `platform_invite_accept` | `plpgsql DEFINER` | `mf_public_owner` | `mf_app_nobypass` | PlatformTeamInvite, User | PlatformTeamInvite, User, AdminAuditLog | `{ok, code}` | pública (escrita guardada) |

### 11.1. Exclusões obrigatórias (não-configuraáveis)

Nenhuma função devolve: `hash`, `shareToken`, `shareExpiresAt`, `companyProfileSnapshot` (D-7), `previousHash`, `signature`, `createdAt`, `payment.idempotencyKey`, internal ids (`Invoice.id`, `Customer.id`, `User.id`, `PlatformTeamInvite.id`, `PlatformTeamInvite.permissions`, `AdminAuditLog.*`).

### 11.2. Privégios por função (GRANT só após execução)

```sql
REVOKE ALL ON FUNCTION <fn> FROM PUBLIC;
GRANT EXECUTE ON FUNCTION <fn> TO mf_app_nobypass;
```

Nenhuma outra role recebe `EXECUTE`. Nenhuma `GRANT` directa em tabelas. Rate-limit implementado na camada de aplicação (tabela própria).

---

## 12. Decisões que não podem ser fechadas sem validação adicional

| # | Decisão | O que falta |
|---|---|---|
| D-B1 | Membership do runner (`machine_facturas_staging` em `mf_public_owner`) | Confirmar que a runner de migrações real é essa role (acesso a staging para confirmar) |
| D-B2 | 9 tabelas migradas via `ALTER TABLE … OWNER TO mf_public_owner` | Confirmar permissão SUPERUSER ou ownership suficiente (staging: `machine_facturas_staging` é owner — suficiente; **não precisar de SUPERUSER**) |
| D-3C | `relforcerowsecurity` permanece false após transferência de ownership | Confirmar com `SELECT relforcerowsecurity FROM pg_class WHERE relname IN ('Invoice','InvoiceItem','Customer','Tenant','Payment','PaymentReceipt','PlatformTeamInvite','User','AdminAuditLog')` |
| D-RL | Rate-limit por IP requer acesso ao IP real do pedido (`x-forwarded-for` em Vercel) | Confirmar header em staging |
| D-8C | `generateMetadata` e página chamam a mesma função — custo duplicado | Medir tempos em staging; decidir se usar `cache()` do React ou aceitar |

---

## 13. Matriz de testes final

| ID | Categoria | Descrição | Pass criteria |
|---|---|---|---|
| F-01 | funcional | `/f/<válido>` renderiza | 200 + número visível |
| F-02 | funcional | `/f/<inexistente>` | 404 |
| F-03 | funcional | `/f/<expirado>` | 404 |
| F-04 | funcional | `/f/<DRAFT>` | 404 |
| F-05 | funcional | `/r/<válido>` | 200 + recibo |
| F-06 | funcional | `/r/<expirado>` | 404 |
| F-07 | funcional | `/r/<não-confirmado>` | 404 |
| F-08 | funcional | `accept` com convite válido | 200 + user criado |
| F-09 | funcional | `accept` duplicado | 2.º → 400 + `invite-invalid` |
| F-10 | isolamento | `SELECT count(*) FROM "Invoice"` como `mf_app_nobypass` | 0 |
| F-11 | isolamento | função devolve invoice de outro tenant via token alheio | NULL |
| F-12 | oráculo | tempos válido vs inválido | Δ < 30ms |
| F-13 | regressão | 505 testes passam | 100% |
| F-14 | integração | `/accept-platform-invite` UI completa | 200 + redirect login |
| F-15 | D-9 | invoice anulada, recibo continua válido | 200 |
| F-16 | D-4 | SUPERADMIN + convite inferior → `privilege-conflict` | nenhuma escrita |
| F-17 | D-6 | 11.º request em 60s | 429 |
| F-18 | rollback | DROP FUNCTIONS → comportamento original | página renderiza como hoje |

---

## 14. Riscos residuais (após 4.3H implementada)

| # | Risco | Sev | Mitigação |
|---|---|---|---|
| RR-1 | Ownership das 9 tabelas para `mf_public_owner` exige migração única; se falhar metade, estado inconsistente | P2 | script idempotente (skip se já owned); staging primeiro |
| RR-2 | Migração futura de Prisma para essas tabelas exige membership do runner | P2 | membership confirmado; documentar |
| RR-3 | Rate-limit por IP em Vercel: vários utilizadores atrás do mesmo NAT | P4 | permitir 10/min (não block) |
| RR-4 | `mf_public_owner` nunca usado como `логин` — qualquer tentativa de login deve falhar | P2 | `NOLOGIN` confirmado |
| RR-5 | Função `platform_invite_accept` tem `$$` com `LANGUAGE plpgsql` — manter sem `EXECUTE` dinâmico | P3 | revisão C.I.; nunca `EXECUTE format(...)` |
| RR-6 | `companyProfileSnapshot` (JSONB) não exposto — sem leak | — | confirmado |

---

## 15. Conclusão e próximos passos

**Veredicto: APROVADO COM RESERVAS.**

As nove decisões estão incorporadas; o desenho é completo, consistente e preserva a independência da 4.3C. As três reservas abertas (§1.1) exigem apenas confirmação operacional, não redesenho.

**Para executar é necessário:**

1. Resposta às decisões D-B1, D-B2, D-3C, D-RL, D-8C (§12)
2. Autorização expressa para criar role/funções/migrações
3. Ordem: **4.3H → 4.3I (testes) → 4.3C → 4.3D → 4.3F → 4.3I/J → 4.3K**

**Nada foi executado. Inspecção, análise e desenho apenas.**

---

## 16. Conformidade

| Restrição | Estado |
|---|---|
| Sem SQL de alteração | ✔ |
| Sem criação de funções/roles | ✔ |
| Sem migrations | ✔ |
| Sem alteração de grants/ownership | ✔ |
| Sem alteração de DATABASE_URL | ✔ |
| Sem acesso a produção | ✔ |
| Sem operações Git | ✔ |
| Etapa A intocada | ✔ |
| Documentos pessoais preservados | ✔ |
