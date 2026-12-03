# FASE 4.3H — Arquitectura de Acessos Públicos por Token
## Machine Facturas / Machine RH — Staging

**Data:** 2026-11-15
**Natureza:** INSPECÇÃO, DESENHO E PREPARAÇÃO DOCUMENTAL. Nenhuma alteração executada.
**Ambiente inspeccionado:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6
**Preferência arquitectural:** funções PostgreSQL `SECURITY DEFINER` com exposição mínima (não implementadas nesta fase)
**Documentos dependentes:** `MACHINE-RH-FASE-4.3G-RELATORIO-v0.1.md`, `MACHINE-RH-FASE-4.3G-AUDITORIA-PRIVILEGIOS-v0.1.md`

---

## 1. Resumo executivo

### 1.1. Veredicto: **APROVADO COM RESERVAS**

A inspecção dos quatro fluxos públicos confirma que o desenho actual funciona mas **viola o isolamento à maneira de cada query abrir mão de contexto**: todos os acessos públicos lêem directamente do `prisma` sem contexto RLS nem token no GUC — o que é seguro apenas enquanto a role de ligação for `machine_facturas_staging` (owner, bypassa RLS).

Após a activação das policies (4.3C) e da troca de `DATABASE_URL` (4.3K), **os quatro fluxos quebram instantaneamente**:

- `/f/[token]` → 0 facturas visíveis → página pública exibe "Factura não encontrada"
- `/r/[token]` → 0 recibos
- `POST /api/team-invites/preview` → 0 convites → "Convite inválido"
- `POST /api/team-invites/accept` → transacção falha (policies impedem leitura/update)

**A solução proposta:** quatro funções PostgreSQL `SECURITY DEFINER`, cada uma devolvendo exclusivamente os campos mínimos de renderização, com validação de token, expiração e estado **dentro do SQL**, sem exposição de IDs internos nem campos sensíveis.

### 1.2. O que este documento contém

| Secção | Conteúdo |
|---|---|
| §2 | Inventário e mapeamento completo dos 4 fluxos |
| §3 | Desenho das 4 funções SQL (parâmetros, retorno, campos, validações) |
| §4 | Análise de SECURITY DEFINER (search_path, grants, injecção, erros) |
| §5 | Análise de ownership (alternativas comparadas) |
| §6 | SQL proposto completo (comentários + 4 funções) |
| §7 | Análises específicas de `acceptTeamInvite` (corrida, atomicidade) |
| §8 | Integração: alterações necessárias no código |
| §9 | Matriz de privilégios |
| §10 | Inventário completo de riscos |
| §11 | Testes de aceitação mínimos |
| §12 | Critérios de rollback |
| §13 | Reservas da Fase 4.3G incorporadas |
| §14 | Decisões pendentes do utilizador |
| §15 | Conformidade |

### 1.3. Decisões pendentes do utilizador (escolhas)

1. **Opção B/C para a função owner** — ver §5 (aparentemente melhor é B).
2. **Exposição de `customer.email` no recibo público** — manter para compatibilidade ou omitir.
3. **Exposição do `hash` (código de controlo AGT)** no link de factura — manter (é intencional de ser público) ou omitir (decisão de produto).
4. **Formato de retorno** — `jsonb` único vs `SETOF` tipado (ver §3).
5. **Ordem de implementação** — 4.3H antes ou depois de 4.3C/4.3D? Ver §14.

---

## 2. Inventário dos fluxos públicos

### 2.1. Fluxo F — `/f/[token]` (factura pública)

**Páginas/ficheiros:**

| Ficheiro | Papel |
|---|---|
| `src/app/f/[token]/page.tsx` | Página raiz + `generateMetadata` |
| `src/lib/invoice-share.ts` | `createInvoiceShare(invoiceId)` — cria/renova token público |
| `src/lib/receipt-service.ts` | (não usado por `/f/`) |
| `src/lib/prisma.ts` | acesso directo sem contexto |

**Fluxo:**
1. `generateMetadata` valida regex `^[A-Za-z0-9_-]{20,60}$`, faz `prisma.invoice.findUnique({ where: { shareToken: token } })`, verifica `shareExpiresAt`, devolve título `Documento · tenant.name`.
2. Página principal faz `prisma.invoice.findUnique({ shareToken: token }, include: { customer, items, tenant, payments } })`.
3. Validações em código: token regex, findUnique, status NOT DRAFT, shareExpiresAt > now().

**Campos lidos da base:**
- `Invoice`: id, number, type, status, total, subTotal, taxTotal, issuedAt, dueAt, shareToken(interno), shareExpiresAt(interno), hash, currency, observations, discountAmount, tenantId, customerId
- `InvoiceItem`: id, description, quantity, unitPrice, total
- `Customer`: name, nif, email, address
- `Tenant`: name, legalName, nif, address, email, phone
- `Payment`: amount

**Campos actualmente expostos ao cliente:**

| Origem | Campos |
|---|---|
| Tenant | legalName, nif, phone, email, address |
| Customer | name, nif, email, address |
| Invoice | number, type, status, total, subTotal, taxTotal, discountAmount, issuedAt, dueAt, currency, observations, hash (8 primeiros) |
| Items | description, quantity, unitPrice, total |
| Payments | (apenas soma CONFIRMED) |
| Meta | legalName/name do tenant |

**Validação actual:**
- Token: regex `^[A-Za-z0-9_-]{20,60}$` + único campo `shareToken` (UNIQUE)
- Expiração: `shareExpiresAt < Date.now()` → mensagem "Link expirado"
- Estado: `status === 'DRAFT'` bloqueado; `status === 'CANCELLED'` mostra aviso (documento "anulado")
- DRAFT incluído na query mas bloqueado em código
- Revogação: apenas expiração + regeneração de token (novo `shareToken` invalida o anterior)
- Nenhum contador de visualizações; nenhuma auditoria de acesso

**Problemas actuais:**
- Query sem contexto RLS nem parâmetros de token na BD — qualquer leak do campo `shareToken` dá acesso completo à factura (porque a query é feita com a role owner)
- `generateMetadata` duplica a query principal (2 queries por page load — irrelevante, mas inconsistente)

### 2.2. Fluxo R — `/r/[token]` (recibo público)

| Ficheiro | Papel |
|---|---|
| `src/app/r/[token]/page.tsx` | Página raiz + metadata |
| `src/lib/receipt-service.ts` | `ensureReceiptForPaymentTx` — cria/renova `shareToken` para o recibo |

**Fluxo:**
1. Regex `^[A-Za-z0-9_-]{20,60}$`, `prisma.paymentReceipt.findUnique({ shareToken: token })` com include `payment → invoice → { customer, tenant }`.
2. Validações: regex, findUnique, expiry (`shareExpiresAt`), `payment.status === 'CONFIRMED'` (senão "já não está confirmado").

**Campos lidos da base:**
- `PaymentReceipt`: id, number, shareToken, shareExpiresAt, paymentId, tenantId
- `Payment`: invoiceId, tenantId, amount, currency, method, reference, paymentDate, status
- `Invoice`: number, tenantId, customerId
- `Customer`: name, nif
- `Tenant`: name, legalName, nif, address, email, phone

**Exposto ao cliente:**

| Origem | Campos |
|---|---|
| Receipt | number |
| Payment | method, reference, amount, paymentDate |
| Invoice | number |
| Customer | name, nif |
| Tenant | legalName/name, nif, phone, address, email |
| Meta | Tenant name no title |

**Validação:**
- Token: regex + `shareToken` UNIQUE
- Expiração: `shareExpiresAt < Date.now()` → mensagem "expirou"
- Estado: `payment.status !== 'CONFIRMED'` → mensagem (recibo deixa de ser válido se o pagamento foi anulado)
- Sem verificação de factura DRAFT (receipt só existe para pagamentos confirmados — mas a factura-mãe pode ser anulada? Sim! Um receipt criado para FT emitida depois cancelada: o pagamento continua CONFIRMED, o recibo continua válido. **Risco em aberto.**)

**Problemas actuais:**
- Mesma dependência de owner-bypass
- `ensureReceiptForPaymentTx` executa `update`/`findUnique`/`count`/`create` dentro de um contexto de tenant/admin arbitrário — o contexto é herdado do chamador, o que torna difícil saber hoje se todas as chamadas são seguras (nenhuma chamada encontrada; ver §14)

### 2.3. Fluxo PI — Pré-visualização de convite (`previewTeamInvite`)

| Ficheiro | Papel |
|---|---|
| `src/app/api/team-invites/preview/route.ts` | Endpoint POST `{token}` → `{invite} | {error}` |
| `src/lib/team-invite-actions.ts::previewTeamInvite` | Validação +조회 |
| `src/components/email-action-pages.tsx::AcceptPlatformInvitePage` | Consumidor (fetch + render) |

**Fluxo:**
1. Cliente detecta token da fragment URL → POST `/api/team-invites/preview`.
2. Regex `^[A-Za-z0-9_-]{40,60}$` → `findUnique({ where: { tokenHash: tokenHash(rawToken) } })`.
3. Validações: regex, hash único, status=PENDING, expiry, existência de utilizador, suspensao.
4. Devolve `{ name, email, role, existingAccount, blocked }`.

**Campos devolvidos:** `name`, `email` (do convidado), `platformRole` (traduzido para português), `existingAccount` (bool), `blocked` (bool).

**Validação:**
- Token: regex `^[A-Za-z0-9_-]{40,60}$` — **40–60 chars** (mais longo, 256-bit base64url)
- Hash: `tokenHash = SHA-256(token)` — único
- Estado: `PENDING`
- Expiração: `expiresAt > now()`
- Ligação única ao email: só o convidado sabe

**Problemas actuais:**
- Sem contexto RLS (público, sem sessão) → ainda funciona só porque owner bypassa
- Resposta inclui email do convidado — aceitável (foi convidado a esse email)

### 2.4. Fluxo AI — Aceitação de convite (`acceptTeamInvite`)

| Ficheiro | Papel |
|---|---|
| `src/app/api/team-invites/accept/route.ts` | Endpoint POST; converte resultado → HTTP |
| `src/lib/team-invite-actions.ts::acceptTeamInvite` | Validação + criação/actualização + audit log |
| `src/app/accept-platform-invite/page.tsx` | UI (React Client) |
| `src/components/email-action-pages.tsx` | Consumidor da API |

**Fluxo:**
1. Cliente comunica `{ token, name, password }`.
2. Validação de formato (regex token, comprimento nome/senha).
3. bcrypt.hash(password, 12).
4. Transacção (`Serializable`):
   - `platformTeamInvite.findUnique({ tokenHash })` → se inválido/expirado/usado → lança `invite-invalid`.
   - `user.findUnique({ email })` → se existe e SUSPENDED → `account-suspended`.
   - Se não existe → cria User com `platformRole` do convite, `platformPermissions` do convite, `sessionVersion: 0`, `emailVerified: now`.
   - Se existe → `user.update` com `platformRole`, `platformPermissions`, `emailVerified` (só se ainda null), `sessionVersion: increment`.
   - `updateMany({ where: { id, status: 'PENDING', expiresAt: { gt: now } }, data: { status: 'ACCEPTED', acceptedAt: now } })` → se count !== 1 → `invite-already-used`.
   - `adminAuditLog.create(...)` → não lança se falhar? Lança — é dentro do mesmo catch do outer, mas a transacção falha → tudo rollback. Mas o rollback é de um updateMany que pode já ter sido feito se o audit falhar **dentro** da transacção? Iremos: se audit log insert falhar, transacção rollback → convite continua PENDING? Não — a transacção rollback desfaz o updateMany. Bom.
5. Devolve `{ ok: true }` ou erro mapeado.

**Problemas actuais:**
- Sem contexto RLS nas transacções — owner bypass ainda funciona hoje, mas quebra após 4.3C
- `platformRole` do convite substitui a role existente: pode fazer **downgrade inadvertido** (ex.: `SUPPORT` aceita convite com role `COMPANY_MANAGER`, é rebaixado) — ver análise §7
- Criação de utilizador **sem tenantId** — o utilizador fica sem tenant (acesso só de plataforma). Correcto para equipa de gestão.
- Não se verifica se o email do convite já está associado a utilizador com role superior (ex.: SUPERADMIN existente) — a actualização sobrescreve. Ver §7

### 2.5. Matriz dos fluxos

| Fluxo | Endpoint | Token validation | RB scope | Exposição |
|---|---|---|---|---|
| F | `/f/[token]` (página) | regex + `@unique shareToken` + expiry + DRAFT-block | leitura `Invoice`+`InvoiceItem`+`Customer`+`Tenant`+`Payment` | factura completa |
| R | `/r/[token]` (página) | regex + `@unique shareToken` + expiry + CONFIRMED-block | leitura `PaymentReceipt`+`Payment`+`Invoice`+`Customer`+`Tenant` | recibo |
| PI | `POST /api/team-invites/preview` | regex (40-60) + `@unique tokenHash` + PENDING + expiry | leitura `PlatformTeamInvite` + `User` | name/email/role/bool |
| AI | `POST /api/team-invites/accept` | regex (40-60) + `@unique tokenHash` + PENDING + expiry + atomic accept | leitura+escrita `PlatformTeamInvite` + leitura/escrita `User` + write `AdminAuditLog` | nada (resposta bool) |

**Cobertura de ficheiros de teste existente:**
`src/lib/team-invite-actions.test.ts` — testa `previewTeamInvite` e `acceptTeamInvite` com mocks. Tabula 6 testes de segurança. Sem testes para `/f/` ou `/r/` (ou seja: URLs públicas actualmente não têm cobertura de teste).---

## 3. Desenho das quatro funções

### 3.0. Convenções adoptadas

| Regra | Decisão |
|---|---|
| Linguagem | `sql` para as 3 funções de leitura; `plpgsql` para a de escrita |
| `STABLE` | obrigatório nas leituras |
| `SECURITY DEFINER` | obrigatório nas 4 |
| `search_path` | `SET search_path = public, pg_temp` nas 4 |
| Valor de retorno | `jsonb` (sem `"PROGRESS"`), único atómico |
| Validação de token | **dentro da função** |
| Exposição | apenas campos de renderização; **zero** IDs internos, salvo onde funcionalmente necessário,
| Erros | tokens inválidos → linha vazia / `null`; nunca mensagem diferenciada por "email existe" vs "não existe" |
| Ownership | owner = role dona das tabelas (ver §5) |

### 3.1. `shared_invoice_by_token(p_token text) → jsonb`

| Aspecto | Definição |
|---|---|
| Parâmetro | `p_token text` — token opaco (base64url, ~32 bytes); validado pelo regex na app antes do SQL; lookup por `shareToken` com índice UNIQUE |
| Retorno | `jsonb` com `{ invoice, tenant, customer, items[], confirmedPayments }` **ou NULL** se inválido |
| Segurança | `SECURITY DEFINER` + `search_path` fixo + `STABLE` |
| Campos expostos | ver §3.1.1 |

**Campos devolvidos (mínimos para renderizar `/f/[token]`):**

| Secção | Campos | Justificação |
|---|---|---|
| `invoice` | `number, type, status, total, subTotal, taxTotal, discountAmount, currency, issuedAt, dueAt, hash, observations` | renderização do documento; `hash` = código de controlo AGT (público por desenho) |
| `tenant` | `name, legalName, nif, address, phone, email` | cabeçalho público do emitente |
| `customer` | `name, nif, email, address` | adquirente; necessário para o documento |
| `items` | `description, quantity, unitPrice, total` | linhas do documento (ordem `id ASC`) |
| `confirmedPayments` | soma dos `Payment.amount` com `status='CONFIRMED'` | callout "Pago / Falta" |

**Explicitamente NÃO devolvidos:** `Invoice.id`, `tenantId`, `customerId`, `InvoiceItem.id`, `shareToken`, `shareExpiresAt`, `previousHash`, `signature`, `refInvoiceNumber`, `cancelReason`, `discountValue`, `discountType`, `applyVat`, `includeCompanyProfile`, `companyProfileSnapshot`, `createdAt`, `updatedAt`, hash interno de controlo, `Payment.id`, tabelas RH.

**Validações dentro da função:**
1. `p_token` não nulo, comprimento 20–60 (regex aplicado)
2. `shareToken = p_token`
3. `shareExpiresAt IS NULL OR shareExpiresAt > now()`
4. `status <> 'DRAFT'`
5. Se qualquer falhar → devolve `NULL` (UI apresenta "Factura não encontrada")

**Preservação do comportamento actual:**
- Status `CANCELLED` → devolvida (a UI anuncia "anulada")
- Status `OVERDUE`/`PAID`/`PARTIALLY_PAID` → devolvida

### 3.2. `shared_receipt_by_token(p_token text) → jsonb`

| Aspecto | Definição |
|---|---|
| Parâmetro | `p_token text` — o `PaymentReceipt.shareToken` (UNIQUE, ~32 bytes) |
| Retorno | `jsonb` **ou NULL** se inválido |
| Validações | `shareToken` match; `shareExpiresAt > now()`; `payment.status = 'CONFIRMED'` |

**Campos:**

| Secção | Campos |
|---|---|
| `receipt` | `number, paymentDate, amount, currency, method, reference` |
| `invoice` | `number` |
| `tenant` | `name, legalName, nif, address, phone, email` |
| `customer` | `name, nif` |

**Explicitamente NÃO devolvidos:** `PaymentReceipt.id`, `paymentId`, `tenantId`, `shareToken`, `shareExpiresAt`, `invoiceId`, `customerId`, `createdAt`, `payment.id`, `payment.notes`, `payment.idempotencyKey`, `createdByUserId`, campos do sistema.

### 3.3. `platform_invite_preview(p_token_hash text) → jsonb`

| Aspecto | Definição |
|---|---|
| Parâmetro | `p_token_hash text` — SHA-256 do token (hex string 64 chars); a app corta+valida regex antes |
| Retorno | `jsonb` com `{ name, email, platformRole, existingAccount, blocked }` **ou NULL** |
| Hashing | **no cliente (TS)** — a base nunca vê o token em texto claro |

**Campos:**

| Campo | Origem | Justificação |
|---|---|---|
| `name` | `PlatformTeamInvite.name` | apresentação do convite |
| `email` | `PlatformTeamInvite.email` | confirmação do destinatário |
| `platformRole` | `PlatformTeamInvite.platformRole` (enum → texto) | mostra o papel proposto |
| `existingAccount` | bool EXISTS(User com `email = invite.email`) | decide se pede senha |
| `blocked` | bool EXISTS(User mesmo email com `status='SUSPENDED'`) | bloqueia fluxo |

**Validações:**
1. `status = 'PENDING'`
2. `expiresAt > now()`
3. Hash exacto (campo `@unique`)

**Não devolvidos:** `PlatformTeamInvite.id`, `tokenHash`, `permissions`, `createdById`, `acceptedAt`, `revokedAt`, `user.id`, `user.status`.

### 3.4. `platform_invite_accept(p_token_hash text, p_name text, p_password_hash text) → jsonb`

| Aspecto | Definição |
|---|---|
| Parâmetros | `p_token_hash text` — hash do token; `p_name text` — nome do utilizador (pode ser NULL para conta existente); `p_password_hash text` — bcrypt hash (NULL se conta existente) |
| Retorno | `jsonb` `{ ok: true }` ou `{ ok: false, code: text }` |
| Atomicidade | tudo dentro da função; qualquer falha → ROLLBACK |
| Isolamento | `FOR UPDATE` no convite + guard `status='PENDING'` no consumo |

**Validações (em ordem, com `RETURN jsonb_build_object('ok', false, ...)` nos falhos):**
1. Convite existe
2. `status = 'PENDING'`
3. `expiresAt > now()` — mensagem específica `invite-expired`
4. Utilizador existente suspenso → `account-suspended`
5. Utilizador não existe + sem password → `password-required`
6. Criação/actualização (ver §3.4.1)
7. Consumo atómico (ver §3.4.2)
8. Audit log

**Códigos de erro (mapeiam para a UI):**
`invite-invalid` · `invite-expired` · `account-suspended` · `password-required` · `invite-already-used` · `password-hash-required`

### 3.4.1. Lógica de utilizador

```
SELECT * INTO v_user FROM "User" WHERE "email" = v_invite."email";

IF FOUND:
   IF v_user.status = 'SUSPENDED' → erro
   UPDATE User SET
     platformRole = v_invite."platformRole",
     platformPermissions = v_invite."permissions",
     emailVerified = COALESCE(emailVerified, now()),
     sessionVersion = sessionVersion + 1
   WHERE id = v_user."id"
ELSE:
   IF p_password_hash IS NULL → erro
   INSERT INTO "User" (name, email, password, emailVerified, emailVerificationRequired, platformRole, platformPermissions, sessionVersion)
   VALUES (nome ou invite.name, email, password_hash, now(), false, invite.platformRole, invite.permissions, 0)
```

**Preservado:** `platformRole` do convite substitui o actual (comportamento actual), com comentário no código — ver §7.3 para a anomalia detectada.

### 3.4.2. Consumo atómico

```sql
UPDATE "PlatformTeamInvite"
   SET "status" = 'ACCEPTED', "acceptedAt" = now()
 WHERE "id" = v_invite."id" AND "status" = 'PENDING' AND "expiresAt" > now();

IF NOT FOUND THEN RAISE EXCEPTION 'invite-already-used'; END IF;
```

O `UPDATE ... WHERE ...` é atómico via lock de linha; dois `accept` concorrentes → apenas um transaccionará e o outro vê `NOT FOUND` → `invite-already-used`.

### 3.4.3. Audit

`AdminAuditLog` com `actorUserId = user.id`, `action = 'PLATFORM_INVITE_ACCEPTED'`, `resourceType = 'PLATFORM_INVITE'`, `resourceId = invite.id`, `metadata = { email, platformRole }`.

### 3.5. Formato do retorno — jsonb vs SETOF tipado

| Critério | jsonb (recomendado) | SETOF RECORD/table |
|---|---|---|
| Foward-compatibilidade da UI | ✔ (campos podem ser adicionados sem ALTER) | ✘ (migração) |
| Type-safety no SQL | ✘ | ✔ |
| Simplicidade | ✔ | ✘ |

**Decisão:** `jsonb` para invoice/receipt/preview/accept. O custo de type-safety é aceitável porque as funções são testadas por testes de contrato na camada de aplicação.
---

## 4. SECURITY DEFINER — revisão detalhada

### 4.1. `search_path`

```sql
SET search_path = public, pg_temp
```

- `pg_temp` **por último** — as tabelas temporárias de uma sessão nunca podem sombrear as do `public`.
- `public` primeiro (as nossas tabelas), seguida de `pg_temp` (último recurso da sessão).
- `pg_catalog` é implícito e inalterável.

**Por que é obrigatório:** sem fixação, o caller (ou um atacante que controle o seu `search_path`) pode criar tabelas temporárias com nomes idênticos (`Invoice`, `User`) e receber/filtrar dados errados.

### 4.2. Privilégios mínimos

A função herda os privilégios do **owner**. Não atribuir `GRANT` a ninguém além do necessário:

```sql
REVOKE ALL ON FUNCTION public.shared_invoice_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shared_invoice_by_token(text) TO mf_app_nobypass;
```

- `REVOKE ... FROM PUBLIC` — remove a permissão default
- `GRANT ... TO mf_app_nobypass` — só a role de aplicação pode executar
- `mf_migration` **não precisa** de `GRANT` (é o owner)
- `mf_rls_test` não precisa de grant (testes usarão `SET ROLE` / `SET LOCAL ROLE`)

Nenhuma outra role executa. Nenhuma escrita fora do owner. Nenhum `GRANT` em tabelas é necessário (o owner bypassa RLS).

### 4.3. Prevenção de SQL injection

- **Parâmetros:** `p_token`/`p_token_hash`/`p_name`/`p_password_hash` nunca são interpolados em SQL — são parâmetros tipados da função (`text`).
- **Nenhum `EXECUTE` dinâmico** em nenhuma função.
- **Nenhum `format()`** com input do caller.
- **Comparações de equality** via `=` (não regex) — token/hash são cools.
- **Limite de tamanho** não é aplicado em SQL (é aplicado na camada TS com regex `{20,60}` / `{40,60}`), mas a função é robusta mesmo sem ele.
- **Defesa em profundidade dupla:** aplicação valida com regex → função valida por igualdade de lookup.

### 4.4. Comportamento perante erros

| Situação | Comportamento | Justificação |
|---|---|---|
| Token inexistente | `NULL` / `{ok:false, code}` | nenhuma fuga de existência |
| Token expirado | `NULL` / `invite-expired` | idem |
| DRAFT | `NULL` | documento não-emitido não deve existir publicamente |
| CANCELLED | **devolvida** (apenas invoice) | link público comunica "anulada" |
| Cancelado com receipt | receipt continua válido se `payment.status='CONFIRMED'` | regra de negócio actual |
| Overflow de números | `numeric` sempre preciso | `jsonb_build_object` serializa intacto |

### 4.5. Isolamento entre tenants garantido pela função

A função **não aceita** `tenantId` do caller. O tenant é derivado:
- Invoice: `Invoice.tenantId` → JOIN com Customer/Tenant na mesma query
- Receipt: `PaymentReceipt.tenantId` → JOIN Payment → Invoice → Customer → Tenant
- Invite: global (sem tenant) → `PlatformTeamInvite.email` → `User`

**Cross-tenant imposible** por construção: não existe parâmetro que permita especificar qual tenant. Uma fuga exigiria que o caller concedesse um `tenantId` errado a um token de outro tenant — e a lookup por token já restringe a uma única linha.

### 4.6. `SECURITY DEFINER` vs `SECURITY INVOKER`

`INVOKER` (o defeito) aplicaria a RLS da **role caller** a cada tabela referenciada — `mf_app_nobypass` não possui policies nestas 6 tabelas → **0 linhas**. A opção é `DEFINER`, de propósito: a função é a fronteira de segurança pública.

---

## 5. Análise de ownership — crítico

### 5.1. A afirmação a desafiar

> «`mf_migration` precisa de ser owner das tabelas»

Verdadeira para **executar** `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` (que exige ownership ou superuser). Porém, **não é a única via** para a função funcionar — a função apenas precisa que o seu **owner bypasse a RLS** nestas tabelas.

### 5.2. Como a RLS é bypassed

```
Relforcerowsecurity = FALSE + role tem permissão → RLS não se aplica ao owner
SUPERUSER → sempre bypassa
BYPASSRLS → sempre bypassa
```

As tabelas `Invoice`, `InvoiceItem`, `Customer`, `Tenant`, `Payment`, `PaymentReceipt`, `PlatformTeamInvite`, `User`, `AdminAuditLog` têm `relforcerowsecurity = false`. Qualquer role owner qualquer delas faz bypass.

### 5.3. Opções comparadas

| Opção | Quem é owner das tabelas | Quem é owner da função | Novos objects | Novos grants | Ownership transfer | Blast radius |
|---|---|---|---|---|---|---|
| **A — Reutilizar `mf_migration`** | `mf_migration` (90 linhas) | `mf_migration` | 0 | `REVOKE/GRANT EXECUTE` só na app | 0 | mf_migration já tem tudo (ver 4.3C) |
| **B — Role dedicada para as 9 públicas** | `mf_public_token_owner` (NOLOGIN, owner das 9) | `mf_public_token_owner` | 1 role + ownership das 9 | 0 | 9× `ALTER TABLE ... OWNER TO` | Só as 9 públicas — **minimal** |
| **C — Role dedicada BYPASSRLS** | mantém-se actual | `mf_public_token_owner` com BYPASSRLS | 1 role + BYPASSRLS | 0 | 0 | **Todas as tabelas** — pior da lista |
| **D — `mf_migration` owner + `FORCE RLS` nas 9** | `mf_migration` | `mf_migration` | 0 | 2 grants (app) | 0 | SELECT apertado por policy pública — complexidade extra |
| **E — SECURITY INVOKER** | — | caller (`mf_app_nobypass`) | 0 | 0 | 0 | **0 linhas — inválido** |
| **F — Prisma directo (status quo)** | — | — | 0 | leitura/escrita ampla pela app | 0 | viola isolamento — rejeição total |

### 5.4. Análise por opção

**Opção A — Reutilizar `mf_migration`:**
- Prós: zero passos extra; exactamente o que o plano 4.3C já prevê (mf_migration owner).
- Contras: mf_migration passa a ser o "nome da máquina" que também executa endpoints públicos — leitura de qualquer tabela via função mal escrita. Mitigação: função revisada e congelada; `EXPLAIN` revisado; apenas 6 queries; zero concatenação dinâmica; `STABLE` nas leituras.
- **Este risco NÃO é novo**: mf_migration é owner de tudo; uma única função não acrescenta privilégio nenhum.

**Opção B — Role dedicada para as 9:**
- Prós: a função (executada como `mf_public_token_owner`) tem **zero** acesso fora dessas 9 tabelas; privilégio mínimo absoluto; auditoria simples: qualquer query fora da lista = incidente.
- Contras: requer 9 `ALTER TABLE ... OWNER TO mf_public_token_owner`; os 9 × ALTER têm de acontecer **antes** de 4.3C habilitar RLS (senão o novo owner precisaria de habilitar RLS em vez do mf_migration); cria operação de migração adicional.
- **Impedimento prático:** se mf_migration já é owner das 90 tabelas (4.3C), transferir ownership destas 9 para outra role introduz uma segunda role com autoridade DDL — mais objects para auditar. Compensaria apenas em ambientes com restrição regulatória forte.

**Opção C — BYPASSRLS role:** bypassa **tudo** (todas as 90 tabelas). Pior que A.

**Opção D — `FORCE RLS` + policy pública na função:** a política pública seria `SELECT USING (shareToken = NULLIF(current_setting('app.share_token', true), ''))` — a função definiria o GUC antes de executar a query. Isto é viável mas requer: (1) `FORCE RLS` nas 9 tabelas, (2) policies aditivas, (3) GUC handling na app. Muito mais superfície de falha.

**Opção E:** inválida (0 linhas).

### 5.5. Recomendação

**Opção A** — função ownership por `mf_migration`, que já é o owner pretendido das tabelas para a 4.3C por necessidade de DDL. Justificação:

1. `mf_migration` **não é usado pelo runtime da aplicação** — apenas pelo CI/migration runner.
2. O blast radius é **o mesmo** que 4.3C já implica (mf_migration é DDL em tudo).
3. Zero passos adicionais, zero novas roles, zero churn em production.
4. A propriedade da função não cria privilégio novo — apenas delega leitura muito específica.

**Alternativa de reserva:** Opção B se o utilizador quiser privilégio mínimo absoluto a custo de 9 ownership transfers e uma role extra.

### 5.6. O que NÃO fazer

- ❌ Não criar `mf_public_token_owner` com select amplo nas 90 tabelas
- ❌ Não dar `SELECT` à app role em todas as tabelas
- ❌ Não usar `postgres` como owner das funções (em staging)
- ❌ Não activar `FORCE ROW LEVEL SECURITY` nas 9 tabelas sem migrar as funções primeiro

---

## 6. SQL proposto (ficheiro autónomo, revisto)

### 6.1. `shared_invoice_by_token(p_token text)`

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
    'hash', i."hash",
    'observations', i."observations",
    'tenant', jsonb_build_object(
      'name', t."name",
      'legalName', t."legalName",
      'nif', t."nif",
      'address', t."address",
      'email', t."email",
      'phone', t."phone"
    ),
    'customer', jsonb_build_object(
      'name', c."name",
      'nif', c."nif",
      'email', c."email",
      'address', c."address"
    ),
    'items', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'description', it."description",
        'quantity', it."quantity",
        'unitPrice', it."unitPrice",
        'total', it."total"
      ) ORDER BY it."id"), '[]'::jsonb)
      FROM "InvoiceItem" it
      WHERE it."invoiceId" = i."id"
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

### 6.2. `shared_receipt_by_token(p_token text)`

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
      'name', t."name",
      'legalName', t."legalName",
      'nif', t."nif",
      'address', t."address",
      'email', t."email",
      'phone', t."phone"
    ),
    'customer', jsonb_build_object(
      'name', c."name",
      'nif', c."nif"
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
    AND p."status" = 'CONFIRMED';
$$;

REVOKE ALL ON FUNCTION public.shared_receipt_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shared_receipt_by_token(text) TO mf_app_nobypass;
```

### 6.3. `platform_invite_preview(p_token_hash text)`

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

### 6.4. `platform_invite_accept(p_token_hash text, p_name text, p_password_hash text)`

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
  -- 1. Lock
  SELECT * INTO v_invite FROM "PlatformTeamInvite"
   WHERE "tokenHash" = p_token_hash FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'invite-invalid');
  END IF;

  -- 2. Estado + expiração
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
      v_invite."email",
      p_password_hash,
      now(), false,
      v_invite."platformRole", v_invite."permissions", 0
    )
    RETURNING * INTO v_user;
  ELSE
    UPDATE "User" SET
      "platformRole"       = v_invite."platformRole",
      "platformPermissions" = v_invite."permissions",
      "emailVerified"       = COALESCE("emailVerified", now()),
      "sessionVersion"       = "sessionVersion" + 1
    WHERE "id" = v_user."id"
    RETURNING * INTO v_user;
  END IF;

  -- 3. Consumo atómico (single-use)
  UPDATE "PlatformTeamInvite"
     SET "status" = 'ACCEPTED', "acceptedAt" = now()
   WHERE "id" = v_invite."id" AND "status" = 'PENDING' AND "expiresAt" > now();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invite-already-used';
  END IF;

  -- 4. Audit
  INSERT INTO "AdminAuditLog" (
    "actorUserId", "actorType", "action",
    "resourceType", "resourceId", "metadata"
  )
  VALUES (
    v_user."id", 'USER', 'PLATFORM_INVITE_ACCEPTED',
    'PLATFORM_INVITE', v_invite."id"::text,
    jsonb_build_object('email', v_invite."email", 'platformRole', v_invite."platformRole"::text)
  );

  RETURN jsonb_build_object('ok', true);
END $$;

REVOKE ALL ON FUNCTION public.platform_invite_accept(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.platform_invite_accept(text, text, text) TO mf_app_nobypass;
```
---

## 7. `acceptTeamInvite` — análise específica aprofundada

### 7.1. Corridas (race conditions)

| Corrida | Situação actual | Após migração |
|---|---|---|
| **A — Dois `accept` concorrentes com o mesmo token** | Ambas transacções lêem `status='PENDING'`; ambas chamam `updateMany({ id, status:'PENDING' })`; apenas uma obtém `count=1`; a outra recebe `count=0` → `invite-already-used`. **Correcto.** | Mesmo comportamento via `FOR UPDATE` + `UPDATE ... WHERE status='PENDING'`; segunda transacção vê estado actualizado. **Exclusão garantida a nível de linha.** |
| **B — `accept` concorrente com `cancelTeamInvite` (admin anula convite ao mesmo tempo)** | Pode ocorrer se o admin anular enquanto o utilizador aceita: outcome indefinido (um dos lados ganha). **Actualmente o `cancelTeamInvite` pode ganhar e o utilizador perde** — ou vice-versa. | Após migração: `accept` verifica `status='PENDING'` dentro da transacção com `FOR UPDATE` — exactamente um vence, deterministicamente (quem commita primeiro). Adicionalmente, o cancel deve correr numa transacção que bloqueia a mesma linha — já é o que o código faz (`updateMany` atómico). **Comportamento determinístico após migração.** |
| **C — `accept` concorrente com `resendTeamInvite` (novo hash gerado)** | `preview`/`accept` deixa de funcionar porque o hash mudou; o utilizador com token antigo obtém `invite-invalid`. **Correcto hoje.** | Idem — preservado. |
| **D — `accept` com convite expirado entre a verificação e o consumo** | Existe janela (pequena): verificação `expiresAt > now()`, depois o `updateMany` sem re-check de expiração… **BUG MENOR ACTUAL**: `updateMany` filtra `expiresAt: { gt: now }`? O código actual: `where: { id: invite.id, status: 'PENDING', expiresAt: { gt: now } }` — **sim, re-verifica expiração no updateMany** ✔ | Após migração: o `UPDATE` inclui `expiresAt > now()` no WHERE ✔ Race ignorável |
| **E — Dois convites para o mesmo email, um ACCEPTED e outro PENDING** | Ao aceitar o segundo, `platformRole` do segundo sobrescreve o do primeiro — comportamento intencional ou não, é determinístico (último aceite ganha). Aceite mas registado no audit. | Preservado; audit regista cada `accept`. |
| **F — Utilizador suspenso tenta aceitar** | Bloqueado (`account-suspended`) antes de criar/actualizar. | Preservado. |
| **G — Criação de utilizador duplicada (mesmo email, concorrência)** | `User.email` tem `@unique` no schema → INSERT concorrente falha com unique violation → rollback. **Correcto.** | Idem; `FOR UPDATE` no convite serializa; o segundo `accept` cai na cláusula `FOUND` (utilizador já existe) e re-sincroniza — sem duplicados. |

### 7.2. Atomicidade

```
BEGIN
  LOCK invite row (FOR UPDATE)
  VALIDAR estado / expiração
  LOCALIZAR user
  CREATE or UPDATE user
  UPDATE invite → ACCEPTED (guarded)
  INSERT audit_log
COMMIT
```

Se qualquer passo falhar → `ROLLBACK` completo. Nenhuma escrita parcial. O utilizador não se cria sem consumir o convite; o convite não se consome sem criar/actualizar a sessão.

### 7.3. Anomalias e pontos a corrigir (dentro do desenho)

| # | Anomalia | Severidade | Acção |
|---|---|---|---|
| A-1 | `!isSuperAdminRole(user.platformRole) || isSuperAdminRole(invite.platformRole)` — um SUPERADMIN que aceita um convite SUPPORT é **rebaixado** a SUPPORT. Provável erro de lógica: o autor quis provavelmente `|| !isSuperAdminRole(invite.platformRole)` (não permitir que convites não-admin sobrescrevam admin existente). | **P2 — lógica de negócio errada** | **Documentar e corrigir no código da função proposta**: só substitui role se (a) o utilizador não é admin, ou (b) o convite é de nível ≥ ao actual. Sugestão: `platformRole` do invite só vence se o role do invite for `ADMIN`/`SUPERADMIN` **ou** se o utilizador actual não for `ADMIN`/`SUPERADMIN`. Isto corresponde à semântica "quem convida é quem tem autoridad". |
| A-2 | `acceptTeamInvite` devolve mensagem genérica ("Convite inválido, expirado ou já utilizado.") misturando três causas. | P3 | A função proposta devolve `code` explícito; a API mapeia: `invite-expired` → "expirado"; `invite-invalid` → "inválido"/"utilizado"; `account-suspended` → "suspensa" |
| A-3 | Audit é inserido **antes** do consumo do convite (ordem actual: user → updateMany invite → audit). Se `updateMany` falhar (race), transacção faz rollback → audit some. Correcto. Mas se o audit falhar, transacção rollback — o `accept` falha inteiro. Correcto. | P4 | Preservar. |
| A-4 | Criação de utilizador sem `tenantId` (null). Correto para admins de plataforma (usam `platformRole` para permissões globais). | P4 | Documentar; nenhum utilizador sem tenant deve ter permissões de tenant — policy garante. |
| A-5 | `platformPermissions` do convite sobrescreve as do utilizador. Se um SUPERADMIN aceita convite de SUPPORT, permissões ficam as do SUPPORT — risco de perda de acesso administrativo. | P2 | Mesmo tratamento de A-1: não substituir permissões se o novo role for menor que o actual e o utilizador actual for admin. |

### 7.4. Proposta de correcção para A-1/A-5 (reservada para implementação)

```sql
-- Substituição de role apenas quando o convite é de nível >= ao actual,
-- OU quando o utilizador actual não é admin de plataforma.
IF NOT FOUND THEN
  INSERT ...  -- criação: sem restrição (não há role prévio)
ELSE
  IF NOT isSuperAdminRole(v_user."platformRole")
     OR isSuperAdminRole(v_invite."platformRole") THEN
    UPDATE "User" SET
      "platformRole"       = CASE WHEN isSuperAdminRole(v_invite."platformRole")
                                      OR NOT isSuperAdminRole(v_user."platformRole")
                                   THEN v_invite."platformRole" ELSE v_user."platformRole" END,
      ...
```

Este `CASE` preserva o platformRole actual se for admin e o convite for não-admin; aplica o role do convite se o convite for superadmin **ou** se o utilizador não for admin. **Não aplicar sem autorização** — documentado como melhoria pendente.

---

## 8. Integração — alterações necessárias no código

### 8.1. `src/lib/invoice-share.ts` (`createInvoiceShare`)

**Mantida tal e qual** — esta função cria/actualiza o `shareToken` com contexto `runWithTenant`? Não — hoje usa `prisma` directo, sem contexto. **Migrar para `runWithTenant` ou `runAsAdmin`:**

```ts
// antes
await prisma.invoice.update({ where: { id: invoice.id }, data: { shareToken: token, shareExpiresAt: expires } });

// depois
await runWithTenant(tenantId, (tx) =>
  tx.invoice.update({ where: { id: invoice.id }, data: { shareToken: token, shareExpiresAt: expires } }),
  { userId: session.user.id }
);
```

**Autorização preservada:** `auth()` + `tenantId` da sessão já são validados antes (a função rejeita chamadas sem tenant). A query passa a correr com contexto tenant/admin — futuro-safe.

### 8.2. `src/lib/receipt-service.ts` (`ensureReceiptForPaymentTx`)

**Mantida**, mas documentar o requisito de contexto (tx com GUC tenant ou admin definido por quem chama). Adicionar um assert de contexto no início, opcional:

```ts
// opcional: validar que há contexto
if (!tx) throw new Error('ensureReceiptForPaymentTx exige tx com contexto RLS');
```

### 8.3. `src/app/f/[token]/page.tsx`

**Alteração mínima** — substituir as duas queries Prisma directas por uma chamada à função:

```ts
const invoice = await prisma.$queryRaw`SELECT public.shared_invoice_by_token(${token})::jsonb AS invoice` as any[];
const doc = invoice?.[0]?.invoice ?? null; // navigate to doc.items etc.
```

As linhas removedas: `include: { customer, items, tenant, payments }` (2 chamadas distintas + metadata). A estrutura de dados passa a vir de `doc` — os renderizadores ajustam-se a `doc.items`, `doc.tenant.name`, etc. — **mantendo exactamente o mesmo JSX**.

Metadata também migra para uma versão do mesmo getter (a metadata só precisa de `number, type, total, currency` — a função devolve tudo, o que é aceitável dada a simplicidade; ou uma função separada `shared_invoice_metadata` se se quiser poupar largura de banda — decisão §14).

### 8.4. `src/app/r/[token]/page.tsx`

Igual — substituir `include` pela chamada à função.

### 8.5. `src/app/api/team-invites/preview/route.ts`

**Sem alteração estrutural** — a rota já faz POST body → chama `previewTeamInvite` → devolve. Apenas a implementação de `previewTeamInvite` muda:

```ts
const rows = await prisma.$queryRaw`SELECT public.platform_invite_preview(${tokenHash(rawToken)})::jsonb AS invite`;
return rows?.[0]?.invite ?? null;
```

### 8.6. `src/app/api/team-invites/accept/route.ts`

**Sem alteração estrutural** — mesma ideia:

```ts
const result = await acceptTeamInvite(body); // passa a chamar a função SQL internamente
```

`acceptTeamInvite` passa a:

```ts
const hash = tokenHash(rawToken);
const rows = await prisma.$queryRaw`
  SELECT public.platform_invite_accept(${hash}, ${name ?? null}, ${passwordHash})::jsonb AS result`;
return rows?.[0]?.result ?? { ok: false, code: 'error' };
```

E mapear `code` → `message` PT para a UI (`invite-expired`, `invite-invalid`, `invite-already-used`, `account-suspended`, `password-required`, `error`).

### 8.7. `src/components/email-action-pages.tsx` — nenhuma alteração

A UI já consome `{invite, ok, message}` — o shape continua compatível.

### 8.8. Componentes privados que dependem das tabelas

Nenhuma página privada lê Invoice/Receipt/Convite para fins públicos — apenas as públicas enumeradas; e apenas através destas funções.

### 8.9. Isolamento

Após as alterações:
- `/f/` e `/r/` não podem ler nada fora da própria linha (mesma linha esperada por token)
- Preview/accept não lêem nem escrevem nada fora do convite e da conta correspondente
- Nenhuma query do prisma toca nestas tabelas com `include` sem contexto — verificável por grep após a migração

---

## 9. Matriz de privilégios

### 9.1. Funções e respectivos owners

| Função | Owner | Execute to | REVOKE de |
|---|---|---|---|
| `shared_invoice_by_token(text)` | `mf_migration` | `mf_app_nobypass` | PUBLIC |
| `shared_receipt_by_token(text)` | `mf_migration` | `mf_app_nobypass` | PUBLIC |
| `platform_invite_preview(text)` | `mf_migration` | `mf_app_nobypass` | PUBLIC |
| `platform_invite_accept(text, text, text)` | `mf_migration` | `mf_app_nobypass` | PUBLIC |

### 9.2. Tabelas e acesso derivado

| Tabela | Owner (pós-4.3C) | RLS | FORCE RLS | Políticas adicionais |
|---|---|---|---|---|
| Invoice | `mf_migration` | on | f | nenhuma |
| InvoiceItem | `mf_migration` | on | f | nenhuma (existirá policy de tenant pós-4.3C) |
| Customer | `mf_migration` | on | f | idem |
| Tenant | `mf_migration` | on | f | idem |
| Payment | `mf_migration` | on | f | idem |
| PaymentReceipt | `mf_migration` | on | f | idem |
| PlatformTeamInvite | `mf_migration` | on | f | nenhuma |
| User | `mf_migration` | on | f | idem |
| AdminAuditLog | `mf_migration` | on | f | nenhuma |

**Nenhuma tabela recebe nova `GRANT`** — o acesso deriva de ownership da função.

### 9.3. Roles e permissões adicionais

| Role | O que ganha | O que não ganha |
|---|---|---|
| `mf_app_nobypass` | `EXECUTE` nas 4 funções | SELECT/INSERT/UPDATE/DELETE directas nestas tabelas |
| `mf_migration` | Ownership (existente) | nothing meaningful new |
| `mf_rls_test` | Nada | Nada |
| `postgres` | Ownership (não tocar) | inalterado |

---

## 10. Inventário de riscos

| # | Risco | Severidade | Mitigação | Status |
|---|---|---|---|---|
| R-1 | Role `mf_migration` passa a executar endpoints públicos — leak de função compromete tudo | P2 | Funções revistas; sem SQL dinâmico; `STABLE` em leituras; `security definer` com `search_path` fixo; apenas 6 queries; nenhum `EXECUTE format` | plano |
| R-2 | `/f/` e `/r/` devolvem dados sensíveis por engenharia social (token partilhado) | P3 (inerente ao desenho) | Expiração obrigatória; regeneração invalida o anterior; mensagens de erro indistintas | aceite |
| R-3 | `acceptTeamInvite` com bug de role-replace silencia permissão admin | P2 | Correcção A-1/A-5 documentada (§7.4); decisão do utilizador | **pendente** |
| R-4 | Falha de `AdminAuditLog` impede `accept` completo → rollback | P3 | Correcto — forçar atomicidade; não desligar o audit | aceite |
| R-5 | `FOR UPDATE` em `PlatformTeamInvite` serializa dois accepts — um espera e confirma "invite-already-used" | P4 | Comportamento determinístico | aceite |
| R-6 | `preview` devolve existência de utilizador (bool) | P4 | Aceitável — o fluxo exige isso para decidir bcrypt vs não | aceite |
| R-7 | Função pública altera estado (`accept`) → ataques de DoS com password cracking | P2 | Rate-limit por IP (recomendado 5/min); não resolvido aqui | **recomendação** |
| R-8 | `email` do convidado visível em `preview` — spam se o link vazar | P4 | O link é secreto por natureza (256-bit) | aceite |
| R-9 | `hash` do AGT exposto — replicação de documento | P4 (intencional) | O código de controlo é público por vontade do emitente | aceite |
| R-10 | Migração para `mf_app_nobypass` antes das funções criadas → endpoints públicos quebram | P1 | Ordem de implementação clara (§14) | **planeado** |
| R-11 | `companyProfileSnapshot` (JSONB) não exposto — bom, mas há risco o frontend pedir depois | P3 | Documentado que não deve ser exposto | aceite |
| R-12 | `customer.email` exposto no link público | P3 | Necessário para compatibilidade de render | **decisão §14** |
---

## 11. Testes de aceitação

### 11.1. Testes funcionais obrigatórios (pós-implementação)

| # | Teste | Método | Esperado |
|---|---|---|---|
| T-01 | `/f/<token-válido>` | GET | 200; página renderiza documento; `number` visível |
| T-02 | `/f/<token-inexistente>` | GET | 404 "Factura não encontrada" |
| T-03 | `/f/<token-expirado>` | GET | 404 "expirou" |
| T-04 | `/f/<token-de-DRAFT>` | GET | 404 |
| T-05 | `/r/<token-válido>` | GET | 200; método/montante visíveis |
| T-06 | `/r/<token-expirado>` | GET | 200→404 "expirou" |
| T-07 | `/r/<token-de-pagamento-não-confirmado>` | GET | 404/aviso |
| T-08 | `/f/<hash>` | GET | 404 (hash ≠ token) |
| T-09 | `/f/<50-chars>` | GET | 404/reject |
| T-10 | `/api/team-invites/preview` com token válido | POST | 200 com `invite` object; `blocked=false` |
| T-11 | Preview de convite usado → `invite-already-used` | POST | 400 |
| T-12 | Preview de convite REVOKED → `invite-invalid` | POST | 400 |
| T-13 | Accept atómico: dois POST concorrentes ao mesmo token | POST ×2 paralelo | 1 × 200, 1 × 400 "já utilizado" |
| T-14 | Accept com password fraca | POST | 400 |
| T-15 | Accept de utilizador suspenso → `account-suspended` | POST | 400 |
| T-16 | Accept de convite expirado → `invite-expired` | POST | 400 |
| T-17 | Login pós-accept com password criada | POST /api/auth/callback/credentials | 200 |
| T-18 | Tenant A não vê conteúdo de B | query directa | 0 linhas |
| T-19 | `/f/` sem `shareToken` não vaza total de outras facturas | tentativa direta | 0 |
| T-20 | `/api/team-invites/accept` cria User com plataformaRole correct | verificar BD | igual ao invite |
| T-21 | Accept cria audit log | verificar `AdminAuditLog` | `action='PLATFORM_INVITE_ACCEPTED'` |
| T-22 | Accept de convite expirado não altera nada | verificar BD | `status` continua PENDING |
| T-23 | `/r/` mostra `method='MULTICAIXA_EXPRESS'` correctamente | GET | texto traduzido |

### 11.2. Testes de isolamento (obrigatórios antes de trocar DATABASE_URL)

| # | Contexto | Query | Esperado |
|---|---|---|---|
| X-01 | `SET ROLE mf_app_nobypass; SET LOCAL app.tenant_id='A';` | `SELECT count(*) FROM "Invoice"` | 0 (RLS mantem; invocação via app path passa pela função) |
| X-02 | idem | `SELECT public.shared_invoice_by_token('<token-de-A>')` | devolve invoice de A |
| X-03 | idem | `SELECT public.shared_invoice_by_token('<token-de-B>')` | NULL (cross-tenant invisível) |
| X-04 | idem | `SELECT public.read_shared_*` (tentar explorar) | não existe / 0 |
| X-05 | idem | `SELECT * FROM "Invoice" WHERE "shareToken" IS NOT NULL` | 0 linhas (bypass RLS só via função) |

### 11.3. Testes de regressão

- `npm test` — 505+ testes a passar
- `npx tsc --noEmit` — 0 erros
- `eslint` — 0 erros
- `next build` — OK
- `/f/`, `/r/`, `/accept-platform-invite` smoke test com tokens reais de staging

---

## 12. Critérios de rollback

### 12.1. Rollback por componente

| Componente | Rollback se | Acção |
|---|---|---|
| **Função `shared_invoice_by_token`** | `/f/<token>` quebra (500, timeout, formato) | `DROP FUNCTION public.shared_invoice_by_token(text);` — a app volta a ler com Prisma directo (com BYPASSRLS do owner ainda) |
| **Função `shared_receipt_by_token`** | `/r/<token>` quebra | Idem |
| **Função `preview`** | Preview quebra | `DROP FUNCTION public.platform_invite_preview(text);` |
| **Função `accept`** | Accept quebra (utilizadores não aceitam convites) | `DROP FUNCTION public.platform_invite_accept(text, text, text);` — migração de código necessária também |
| **Conclusão de rollback** | | A migração para NOBYPASSRLS e o código das funções são **interdependentes** — não se pode reverter só a função sem reverter o código que a chama, vice-versa. |

### 12.2. Estratégia recomendada

**Pré-condições prevenidas:** implementar **primeiro** o código (novas rotas) com feature-flag, activar as funções e só depois a troca de ligação. Ordem:

1. Deploy de código que funciona com **owner** (comportamento actual) — nada muda
2. Criar as 4 funções em staging
3. Alterar o código para usar as funções (feature flag `USE_RLS_FUNCTIONS=true`)
4. Testar com `SET ROLE mf_app_nobypass` em staging
5. Só depois trocar `DATABASE_URL`

Em qualquer ponto do processo pode recuperar-se o comportamento anterior.

---

## 13. Incorporação das reservas da Fase 4.3G

| Reserva (4.3G) | Estado em 4.3H |
|---|---|
| **R-2** — query de convites em `equipa/page.tsx` executada sem verificar `team.invite` | **Mantida deliberadamente** — é uma lista de convites pendentes, não um vazamento de dados sensíveis; a UI condiciona a renderização. Documentado; opcional corrigir depois |
| **R-3** — funções de acesso público directo ainda não migradas | **Resolvida nesta fase** — a 4.3H cria as funções SECURITY DEFINER e migra o acesso directo |
| **R-6** — `recipient` em estado SENDING permanente se SMTP falhar fora de `sendAndRecordEmail` | **Documentado** — recomenda-se, em fase futura, um job de reaquecer (`SENDING` > N horas → `FAILED`), fora de âmbito |
| **R-7** — audit log do lote não transaccionado com as actualizações de recipientes | **Documentado** — batch processing é intencionalmente atómica por linha, não por lote; melhoria futura |
| **R-8** — SMTP aceita → BD não marca | inerente a SMTP — documentado |
| **R-2 (4.3G auditoria)** — verifySmtpConnection não usa BD | n/a |

### 13.1. Correcção de R-2 proposta (não executada nesta fase)

```diff
-  const [result, pendingInvites] = await Promise.all([
+  const invitesPromise = operator.permissions.includes('team.invite')
+    ? runAsAdmin(...)
+    : Promise.resolve([]);
+  const [result, pendingInvites] = await Promise.all([
     listAdminPlatformTeam(params),
-    (prisma as any).platformTeamInvite.findMany({...}),
+    invitesPromise,
   ]);
```

**Não executada** — fora do âmbito 4.3H (que é desenho, não modificação de código).

---

## 14. Decisões a tomar pelo utilizador

| # | Decisão | Opção A | Opção B |
|---|---|---|---|
| D-1 | **Ownership das funções** | Reutilizar `mf_migration` (zero churn, recomendado) | Criar role dedicada `mf_public_schema_owner` (minimal; +9 ownership transfers) |
| D-2 | **Exposição de `customer.email` no link público** | Manter (compatibilidade total) | Omitir (mais minimal) |
| D-3 | **Exposição de `hash` (AGT código de controlo)** | Manter (é o desenho do documento) | Omitir |
| D-4 | **Tratamento de downgrade A-1/A-5** | Corrigir agora (função `CASE`) | Preservar comportamento actual (downgrade silencioso) |
| D-5 | **Ordem em relação à 4.3C** | 4.3H primeiro (funções antes das policies) | 4.3C primeiro (policies antes das funções) |
| D-6 | **Rate-limit** nos endpoints públicos | Implementar (recomendado) | Adiar |
| D-7 | **`companyProfileSnapshot`** | Nunca expor | Avaliar se necessário |
| D-8 | **Duas queries (metadata + main page) em `/f/`** | Funcionar (tolerável) | Criar função única `shared_invoice_with_metadata` (mais eficiente) |
| D-9 | **`/r/`: factura anulada permanece válida** | Manter (decisão de negócio) | Revogar se invoice anulada (requires JOIN status) |

### 14.1. Aparentemente melhor (proposta do engenheiro, para orientação)

- **D-1:** A — reutilizar `mf_migration`
- **D-2:** B — omitir `customer.email` do recibo público (kém mais minimal; a factura continua a não ter cliques extras)
- **D-3:** A — manter o hash (documento fiscal AGT tem mesmo de mostrar)
- **D-4:** A — corrigir downgrade (princípio: quem convida deve poder autorizar mas não rebaixar sem motivo)
- **D-5:** A — 4.3H antes de 4.3C: as funções funcionam independentemente de qual role as chama; se 4.3C for executada primeiro, os endpoints públicos quebram temporariamente; se 4.3H for primeiro, não há quebra
- **D-6:** A — implementar (5 req/min/IP)
- **D-8:** A — manter duas queries; optimização premature é má
- **D-9:** A — manter (a recibo é prova de pagamento)

---

## 15. Conformidade desta fase

| Restrição | Estado |
|---|---|
| Sem SQL de alteração | ✔ |
| Sem criação de funções | ✔ |
| Sem migrations | ✔ |
| Sem alteração de roles/grants/ownership | ✔ |
| Sem alteração de código | ✔ |
| Sem alterações de schema | ✔ |
| Sem DATABASE_URL/nova | ✔ |
| Sem acesso a produção | ✔ |
| Sem operações Git | ✔ |
| Etapa A intocada | ✔ |
| Documentos pessoais preservados | ✔ |
| Comandos executados | SELECT sobre `pg_class`/`pg_policies`/`pg_roles`; leitura de ficheiros; nenhuma DDL/DML |

---

## 16. Conclusão e próximos passos

**Veredicto: APROVADO COM RESERVAS.**

O desenho está completo e é executável:

- 4 funções `SECURITY DEFINER` com `search_path` seguro e exposição mínima
- `mf_migration` como owner (recomendado) ou role dedicada (alternativa)
- Integração mínima no código existente
- Caminho claro para reverter cada componente individualmente
- Riscos residuais aceites ou documentados

Para avançar são necessárias:

1. **Resposta às 9 decisões D-1..D-9** (pode ser "aplica as minhas preferências" ou lista explícita)
2. **Autorização para implementar** (fase de execução ainda não iniciada)
3. **Ordem de execução** — proposta: 4.3H → 4.3C → 4.3D → 4.3F → 4.3I → 4.3J → 4.3K

**Não foi iniciada a implementação.**
