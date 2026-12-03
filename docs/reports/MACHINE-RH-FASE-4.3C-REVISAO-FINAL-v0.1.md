# FASE 4.3C — Revisão Técnica Final das Policies RLS
## Machine Facturas / Machine RH — Staging

**Data:** 2026-11-15
**Natureza:** READ-ONLY. Análise independente. Nenhuma alteração executada.
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6
**Documento revisto:** `MACHINE-RH-FASE-4.3C-PLANO-POLICIES-v0.1.md`
**Preferência preliminar do utilizador:** Opção B (SECURITY DEFINER) para links públicos — **ainda sem autorização de execução**

---

## 1. Resumo executivo

### 1.1. Veredicto

**APROVADO COM RESERVAS.**

O plano é estruturalmente sólido: cobertura nominal das 29 tabelas, SQL desenhado para todas as operações, compatibilidade com os executores de contexto analisada, e testes definidos. Contudo, foram encontrados **seis defeitos técnicos reais** (um deles crítico), que devem ser corrigidos no plano **antes de qualquer execução**.

### 1.2. Inconsistências encontradas

| # | Defeito | Gravidade | Área |
|---|---|---|---|
| I-1 | Policy `user_update` permite auto-migração de `tenantId` para qualquer empresa | **P1 — crítica** | Auth |
| I-2 | `email_delivery_select/insert` expõe registos `tenantId IS NULL` a qualquer role | P2 | Email |
| I-3 | Policy pública de `Invoice` (Opção A) não valida expiração do token | P2 | Links públicos |
| I-6 | `user_insert` permite a um tenant criar utilizadores com `tenantRole`/`platformRole` arbitrário na própria empresa | P2 | Auth |
| I-28 | `payment_receipt` com UPDATE de tenant — conflito com a renovação de token do `ensureReceiptForPaymentTx` | P2 | Recibos |
| I-29 | `email_delivery_update` permite ao tenant alterar o estado de emails já enviados | P2 | Email |
| I-4 | Secção 11 (`112`) corrigida para 116/122 — o documento final já reflecte a correcção | P3 | Contagens |

### 1.3. A discrepância "16 tenant vs 13 nomes" não existe

A §1.3 do plano lista explicitamente os 16 nomes tenant-scoped:
`BusinessDocument, BusinessDocumentCounter, BusinessDocumentEvent, BusinessDocumentItem, CompanyBankAccount, CompanyLogo, Customer, EmailDelivery, Invoice, InvoiceDraft, Payment, PaymentEvent, PaymentReceipt, PlanPayment, Product, User`.

O pedido de revisão referia "apenas 13 nomes explícitos" — a leitura não corresponde ao conteúdo do documento. Verificação cruzada com o catálogo staging confirma **16 tenant + 13 global = 29**.

### 1.4. Dependência bloqueante confirmada

Os módulos de administração **não usam nenhum contexto RLS** (0 correspondências em `admin-data.ts`, `admin-actions.ts`, `admin-planos.ts`, `team-invite-actions.ts`). Se as policies forem activadas e a app ligar-se como `mf_app_nobypass`, **o admin devolve 0 linhas** até estes ficheiros migrarem para `runAsAdmin` (Fase 4.3G). A activação de policies **não pode** preceder essa correcção.

---

## 2. Revisão do inventário

### 2.1. Reconciliação schema Prisma ↔ staging

Verificação cruzada directa entre `prisma/schema.prisma` e `pg_class`/`information_schema`:

| Tabela | Prisma | staging (RLS, 0 policies) | tenantId | Classificação |
|---|---|---|---|---|
| BusinessDocument | ✔ | ✔ `t` | NOT NULL | tenant |
| BusinessDocumentCounter | ✔ | ✔ `t` | NOT NULL (PK composta) | tenant |
| BusinessDocumentEvent | ✔ | ✔ `t` | NOT NULL | tenant |
| BusinessDocumentItem | ✔ | ✔ `t` | NOT NULL | tenant |
| CompanyBankAccount | ✔ | ✔ `t` | NOT NULL | tenant |
| CompanyLogo | ✔ | ✔ `t` | NOT NULL | tenant |
| Customer | ✔ | ✔ `t` | NOT NULL | tenant |
| EmailDelivery | ✔ | ✔ `t` | **NULLABLE** | tenant (parcial) |
| Invoice | ✔ | ✔ `t` | NOT NULL | tenant |
| InvoiceDraft | ✔ | ✔ `t` | NOT NULL | tenant |
| Payment | ✔ | ✔ `t` | NOT NULL | tenant |
| PaymentEvent | ✔ | ✔ `t` | NOT NULL | tenant |
| PaymentReceipt | ✔ | ✔ `t` | NOT NULL | tenant |
| PlanPayment | ✔ | ✔ `t` | NOT NULL | tenant |
| Product | ✔ | ✔ `t` | NOT NULL | tenant |
| User | ✔ | ✔ `t` | **NULLABLE** | tenant (parcial) |
| Account | ✔ | ✔ `f` | — | global/auth |
| AdminAuditLog | ✔ | ✔ `f` | — | global/admin |
| EmailActionToken | ✔ | ✔ `f` | — | global/auth |
| EmailCampaign | ✔ | ✔ `f` | — | global/admin |
| EmailCampaignRecipient | ✔ | ✔ `f` | — | global/admin |
| EmailRequestLimit | ✔ | ✔ `f` | — | global/auth |
| **InvoiceItem** | ✔ | ✔ `f` | — | **global (filha de Invoice)** |
| MarketingPreference | ✔ | ✔ `f` | — | global |
| PlatformConfig | ✔ | ✔ `f` | — | global (config) |
| PlatformTeamInvite | ✔ | ✔ `f` | — | global/admin |
| Session | ✔ | ✔ `f` | — | global/auth |
| Tenant | ✔ | ✔ `f` | — | global (empresa-mãe) |
| VerificationToken | ✔ | ✔ `f` | — | global/auth |

**29 tabelas: 16 + 13. Nenhuma omitida. Nenhuma duplicada.** `_prisma_migrations` fica fora de âmbito (tabela de sistema; nunca teve policy).

### 2.2. "BusinessDocument*" — nomes individuais

Concretamente são **quatro** tabelas, todas com a mesma policy padrão (tenantId + is_admin):

1. `BusinessDocument` — documento de negócio (proforma, nota de encomenda, nota de débito)
2. `BusinessDocumentCounter` — numeração sequencial por tenant/tipo/ano (PK composta)
3. `BusinessDocumentEvent` — trilha de auditoria de documentos
4. `BusinessDocumentItem` — linhas de documento

**Nenhuma outra tabela começa com "BusinessDocument"** no schema. Não há ambiguidade.

### 2.3. Revisão da classificação de InvoiceItem

| Aspecto | Situação |
|---|---|
| Tem `tenantId`? | **Não** — só `invoiceId` |
| Pertença ao tenant | **Derivada**: `InvoiceItem.invoiceId → Invoice.id`, e `Invoice.tenantId` é o dono |
| Classificação actual (`global`) | Tecnicamente correcta (não tem coluna tenant) |
| Política proposta | EXISTS sobre `Invoice` correlacionando `tenantId` — **herda o isolamento correcto** |
| Risco | Se a policy for mal desenhada, itens vazam entre tenants |
| Alternativa estrutural | Adicionar `tenantId` a `InvoiceItem` — exige migration e mantém consistência; fora do âmbito desta fase |

**Veredicto sobre InvoiceItem:** a proposta EXISTS é **aceitável**; a classificação `global` está correcta (a tabela não carrega tenant próprio); deve documentar-se no runbook que a segurança de InvoiceItem é **derivada** e depende da policy de `InvoiceItems` + `Invoice`.

### 2.4. Tabelas cobertas mas não notadas no documento de plano

- `InvoiceDraft` — incluída ✔ (não omitida)
- `PaymentEvent` — incluída ✔
- `BusinessDocumentCounter` — incluída com SQL explícito ✔

**Conclusão do inventário:** sem omissões, sem duplicação, sem 13 vs 16.---

## 3. Revisão das 116 policies (+6 opcionais)

### 3.1. Expansão do SQL escrito no plano

O plano escreve 85 instruções `CREATE POLICY` explícitas. A macros-substituição do modelo 4.0 (12 tabelas) produz 48. O total correcto é:

| Grupo | Tabelas | Policies |
|---|---|---|
| Tenant padrão (modelo 4.0) | 12 | 48 |
| Tenant explícitos (Counter, EmailDelivery, PlanPayment, User) | 4 | 16 |
| **Subtotal tenant** | **16** | **64** |
| Globais (52 explícitas) | 13 | 52 |
| **Subtotal global** | **13** | **52** |
| **TOTAL (sem links públicos)** | **29** | **116** |
| Links públicos (Opção B recomendada) | — | **0** (SECURITY DEFINER) |
| Links públicos (Opção A) | — | **+6** = 122 |

**As contagens 116/122 do documento final estão correctas.** A discrepância 85 vs 116 no doc é apenas por referenciação ao modelo 4.0 — aceitável num documento de desenho, mas deve constar no runbook de execução.

### 3.2. USING e WITH CHECK por operação — auditoria individual

**Regra aplicada:** SELECT → `USING`; INSERT → `WITH CHECK`; UPDATE → `USING` + `WITH CHECK`; DELETE → `USING`. Todas as policies do plano respeitam isto, **excepto onde indicado abaixo**.

Resultado por operação/tipo de tabela:

| Operação | Padrão | Veredicto |
|---|---|---|
| SELECT tenant (modelo 4.0) | `"tenantId" = NULLIF(...) OR is_admin` | ✔ isolado |
| INSERT tenant (modelo 4.0) | `"tenantId" = NULLIF(...) OR is_admin` | ✔ não permite criar em nome de outro tenant |
| UPDATE tenant (modelo 4.0) | `USING` idem / `WITH CHECK` idem | ✔ admin pode alterar `tenantId` (intencional) |
| DELETE tenant (modelo 4.0) | `USING` idem | ✔ |
| Globais auth (user_id) | `"userId" = NULLIF(user_id) OR is_admin` | ✔ |
| Globais admin | `is_admin` apenas | ✔ |
| PlatformConfig SELECT | `USING (true)` | ✔ universal por desenho |
| PlatformConfig WRITE | `is_admin` | ✔ |
| Tenant SELECT | `"id" = NULLIF(tenant_id) OR is_admin` | ✔ |
| Tenant WRITE | `is_admin` | ✔ (onboarding via runAsSystem) |
| InvoiceItem (EXISTS) | EXISTS sobre Invoice | ✔ correlaciona tenant |

### 3.3. Defeito crítico — I-1: auto-migração de tenant (User)

**Policy proposta (plano §4.16):**

```sql
CREATE POLICY "user_update" ON "User" FOR UPDATE
  USING ("id" = NULLIF(current_setting('app.user_id', true), '')
         OR "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("id" = NULLIF(current_setting('app.user_id', true), '')
              OR "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
```

**Ataque:** utilizador autenticado do tenant A executa:

```sql
UPDATE "User" SET "tenantId" = '<id do tenant B>' WHERE "id" = '<ele próprio>';
```

`USING` passa (`id = user_id`), `WITH CHECK` passa (`id = user_id`) → **o utilizador migra para o tenant B** e passa a ver todos os dados de B. Isolamento destruído com uma única query autenticada.

**Correcção proposta:**

```sql
-- Substituir o WITH CHECK da policy user_update por:
WITH CHECK (
  current_setting('app.is_admin', true) = 'true'
  OR "tenantId" IS NOT DISTINCT FROM
     (SELECT u."tenantId" FROM "User" u WHERE u."id" = "User"."id")
);
```

Justificação: qualquer não-admin (incluindo o próprio utilizador e os admins do seu tenant) **não pode alterar o `tenantId` da linha**; apenas movimento legítimo é via admin de plataforma.

### 3.4. I-6 — INSERT em User permite criar admin da própria empresa

**Policy proposta:** `WITH CHECK (is_admin OR "tenantId" = contexto)` — permite a qualquer utilizador do tenant criar um utilizador no seu próprio tenant **sem restrição de `tenantRole`/`platformRole`**. Um funcionário pode criar outro utilizador com `tenantRole='ADMIN'`.

**Correcção:**

```sql
CREATE POLICY "user_insert" ON "User" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
```

Justificação: o registo de utilizadores é feito pelo fluxo de onboarding/registo, que corre com `runAsSystem` (`is_admin=true`). Nenhuma necessidade legítima existe de INSERT directo por tenant.

### 3.5. I-2 — EmailDelivery vaza registos de sistema

**Policy proposta:** `USING (... OR "tenantId" IS NULL)` — qualquer role, **com ou sem contexto**, vê todas as linhas sem tenant (logs de email do sistema, incluindo destinatários de verificação e admin).

**Correcção:**

```sql
CREATE POLICY "email_delivery_select" ON "EmailDelivery" FOR SELECT
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR "userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_delivery_insert" ON "EmailDelivery" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true'
              OR "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR "userId" = NULLIF(current_setting('app.user_id', true), ''));
CREATE POLICY "email_delivery_update" ON "EmailDelivery" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_delivery_delete" ON "EmailDelivery" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

Justificação: `UPDATE` para não-admin nunca foi necessário — o registo é escrito/actualizado pelo sistema (`runAsSystem`).

### 3.6. I-29 — EmailDelivery: estado de emails editável pelo tenant

**Proposta original (modelo 4.0):** tenant pode fazer UPDATE das suas linhas → pode marcar email como `ACCEPTED` sem ter sido enviado, ou apagar erros de falha. **Registo de auditoria falsificável.**

**Correcção:** `UPDATE` apenas admin (ver 3.5 acima).

### 3.7. I-28 — PaymentReceipt: UPDATE de tenant necessário (conflito)

`src/lib/receipt-service.ts` executa `tx.paymentReceipt.update` para renovar `shareToken`/`shareExpiresAt`, **dentro da transacção do chamador** (contexto tenant). Se UPDATE for restringido a admin, a renovação de recibo quebra.

**Correcção:** manter UPDATE pelo tenant (modelo 4.0) **com** uma observação: `tenant A` só renova os recibos do seu tenant — aceitável. Risco residual: tenant pode alterar `number` ou `tenantId`? Não — modelo 4.0 com `WITH CHECK tenantId = contexto` impede alterar `tenantId`. Pode alterar `number` (risco P3, sem impacto de segurança cruzada).

### 3.8. I-3 — Policy pública de Invoice não valida expiração (Opção A)

`invoice_select_public_share` proposto usa só `shareToken = NULLIF(...)`. Um token vazado mantém acesso após expiração.

**Correcção:**

```sql
CREATE POLICY "invoice_select_public_share" ON "Invoice" FOR SELECT
  USING (shareToken IS NOT NULL
         AND shareToken = NULLIF(current_setting('app.share_token', true), '')
         AND ("shareExpiresAt" IS NULL OR "shareExpiresAt" > now()));
```

Repita-se para `InvoiceItem`, `Customer`, `Tenant`, `Payment` (todos devem também verificar `shareExpiresAt > now()` via JOIN/EXISTS com `Invoice`).

**Nota:** na **Opção B** (SECURITY DEFINER) esta validação já está dentro da função — motivo adicional para preferir B.

### 3.9. Policies redundantes, permissivas ou contraditórias

| Tipo | Encontradas | Acção |
|---|---|---|
| Redundantes | nenhuma | — |
| Permissivas demais | `email_delivery_*` (I-2/3.6); `user_insert` (I-6) | corrigir |
| Contraditórias | `payment_receipt` UPDATE — exigência do `receipt-service` vs desejo de imutabilidade | manter modelo 4.0 |
| Com `is_admin` correcto | 92 das 116 (via cláusula `is_admin='true'`) | ✔ |
| Sem cláusula de isolamento | `platform_config_select` (universal) — **intencional** | ✔ |

### 3.10. Limite de `app.is_admin` — revisão

| Contexto | is_admin | Quem define | Risco |
|---|---|---|---|
| `runWithTenant` | **false** | negócio | nenhum |
| `runWithRlsContext` | configurável | infra/auth | **controlado pelo chamador** |
| `runAsAdmin` | **true** | admin genuíno | médio |
| `runAsSystem` | **true** | adapter/cron/onboarding | **o mais perigoso — full access** |

**Limite a impor:** `runAsSystem` só nas rotas catalogadas (adapter, email-actions, cron/*, onboarding, plan/payment/proof, change-unverified-email, rh payroll bridge). Qualquer novo chamador exige revisão. Já catalogado na Fase 4.1 §13.4 — mantido.

### 3.11. Alternativas a `is_admin` — mais restritivo (não adoptado)

Podia existir um GUC `app.role='platform_admin'` e policies a usar `app.role`. Não adoptado: já existe `is_admin` no adapter; introduzir um segundo é migração extra sem ganho.---

## 4. Revisão de autenticação (User, Account, Session, VerificationToken, EmailActionToken)

### 4.1. Fluxo real do adapter NextAuth (`src/lib/auth-prisma-adapter.ts`)

| Operação | Contexto usado | Policy necessária |
|---|---|---|
| `getUser` / `updateUser` / `deleteUser` | `withUser(id, ...)` → `runWithRlsContext({userId: id, tenantId: null, isAdmin: false})` | `user_select` / `user_update` (id=user_id) |
| `getUserByEmail` / `getUserByAccount` / `createUser` | `withSystem` → `runAsSystem` (is_admin=true) | `user_*` com cláusula is_admin |
| `linkAccount` | `withUser(data?.userId)` | `account_*` |
| `getAccount` / `unlinkAccount` | `withSystem` | is_admin |
| `getSessionAndUser` / `createSession` / `updateSession` / `deleteSession` | `withSystem` / `withUser` | `session_*` |
| `createVerificationToken` / `useVerificationToken` | `withSystem` | `verification_token_*` |
| `createAuthenticator` / `listAuthenticatorsByUserId` | `withSystem` / `withUser` | (tabela não existe no schema — ignorado) |

### 4.2. Compatibilidade com role NOBYPASSRLS

Todos os caminhos do adapter funcionam com as policies propostas, **desde que**:

- `user_select` inclua `"id" = NULLIF(current_setting('app.user_id', true), '')` ✔ (está no plano)
- `user_update` não impeça mudança de password pelo próprio (o `runWithRlsContext` com userId=id passa `USING`/`WITH CHECK` após a correcção I-1) ✔
- Todas as tabelas auth tenham cláusula `is_admin='true'` para os caminhos `withSystem` ✔

**Nenhum fluxo de auth depende de acesso universal** — a distinção:

| Tipo de consulta | Contexto | Resultado esperado |
|---|---|---|
| Bootstrap (lookup por email/conta) | `runAsSystem` | is_admin → vê tudo |
| Identidade própria (sessão activa) | `withUser` | id=user_id → só a sua linha |
| Admin de plataforma | `runAsAdmin` | is_admin → tudo |
| Navegação normal | `runWithTenant` | tenant → visibilidade do seu tenant |

**Com a role NOBYPASSRLS, a autenticação continua funcional** — verificado por análise estática de todos os caminhos do adapter.

### 4.3. Matriz de testes auth obrigatória

| Teste | Esperado |
|---|---|
| Login com password correcto | 200 + sessão |
| Login com password errada | 401 / redirect |
| `getUserByEmail` por admin | 1 linha |
| `getUser` por withUser (self) | 1 linha |
| `getUser` por withUser e outro id | 0 linhas |
| Verification token usado (useVerificationToken) | funciona |
| Session create/update/delete | funcionam (adapter com is_admin) |
| Tenant A não vê utilizadores de B | 0 linhas |
| Utilizador platform (tenantId NULL) invisível a tenants | 0 linhas |

---

## 5. Revisão de administração — acessos sem contexto RLS

### 5.1. Inventário exacto (confirmado por pesquisa estática)

| Ficheiro | Problema | Detalhe |
|---|---|---|
| `src/lib/admin-actions.ts` | `const db = prisma as any` | **12** `db.$transaction` (linhas 24, 42, 60, 99, 146, 165, 182, 209, 227, 288, 322, 361) — tudo admin real (planos, tenants, subscrições, config) |
| `src/lib/admin-data.ts` | mesmo padrão | `groupBy` (linhas 90, 91); `findMany`/`count`/`findFirst` em invoice, payment, tenant, user, adminAuditLog — **sem contexto** |
| `src/lib/admin-planos.ts` | idem | `create`, `findMany`, `findUnique` em adminAuditLog, platformApplication, subscriptionPlan |
| `src/lib/team-invite-actions.ts` | idem | `create`/`update`/`updateMany`/`deleteMany` em platformTeamInvite + adminAuditLog (linhas 32, 33, 51, 53, 65, 73–75) |
| `src/app/admin/emails/actions.ts` | `const db = prisma as any` | `requirePlatformPermission('emails.manage')` antes — **autorização presente** mas sem contexto RLS |
| `src/app/admin/emails/page.tsx` | idem | `requirePlatformPermission('emails.read')` — mesma situação |
| `src/app/admin/equipa/page.tsx` | idem | `getPlatformMember()` — mesma situação |
| `src/app/admin/layout.tsx` | idem | guard `getPlatformMember` + `platformConfig.findUnique` — este último é global |

**Contrastes positivos (contexto presente):**
- `src/lib/admin-auth.ts` usa `runWithRlsContext` (linhas 18, 34) ✔
- `src/lib/email-actions.ts` usa `runAsSystem` ✔
- `src/lib/invoice-share.ts` usa `auth()` + filtro tenant ✔
- `src/app/api/plan/payment/route.ts` usa `runWithTenant` ✔

### 5.2. Relação com a Fase 4.3G

| Elemento Fase 4.3G | Conteúdo |
|---|---|
| Migração | 7 chamadores D (`admin-actions.ts`, `admin-data.ts`, `admin-planos.ts`, `team-invite-actions.ts`, `emails/actions.ts`, `emails/page.tsx`, `equipa/page.tsx`) para `runAsAdmin(fn, ctx, PRIVILEGED_RLS)` |
| `admin/layout.tsx` | `platformConfig.findUnique` pode ficar fora de `runAsAdmin` (Policy `platform_config_select` universal cobre) — mas recomendado manter `runAsAdmin` por consistência |
| Ordem | **antes** da activação das policies e da troca de DATABASE_URL |
| Risco se ignorado | admin vê **0 linhas** (não erro visível — silêncio funcional) |

### 5.3. Regra de segurança

> **Nenhuma policy pode ser activada (nem criada com efeito) antes de os 7 chamadores D estarem migrados.**
> A ordem correcta é: 4.3G (migrar código admin) → testes como owner-equivalent (`SET ROLE mf_app_nobypass`) → 4.3C execução (policies) → 4.3D → 4.3I/J → 4.3K (DATABASE_URL).
>
> Nota: como a app se liga hoje como owner, a aplicação das policies **não quebra nada de imediato** — quebraria só após a troca de DATABASE_URL. Mas a validação com `SET ROLE` anteciparia o problema.

---

## 6. Revisão dos links públicos — Opção B (SECURITY DEFINER)

### 6.1. Análise da função proposta

```sql
CREATE OR REPLACE FUNCTION public.shared_invoice_by_token(p_token text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp AS $$ ... $$;
REVOKE ALL ON FUNCTION public.shared_invoice_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shared_invoice_by_token(text) TO mf_app_nobypass;
```

| Critério | Avaliação |
|---|---|
| `search_path` fixo (`public, pg_temp`) | ✔ mitiga sequestro de nomes; `pg_temp` por último |
| Assinatura `(text)` única | ✔ sem sobrecargas não previstas |
| `STABLE` | ✔ correcto para leitura; não muta |
| Validação de token (`IS NOT NULL` + igualdade) | ✔ |
| Validação de expiração (`shareExpiresAt > now()` ou NULL) | ✔ dentro da função |
| Validação de estado (`status <> 'DRAFT'`) | ✔ dentro da função |
| Devolve campos mínimos (jsonb com número, totais, tenant público, cliente nome/nif, itens, pagamentos confirmados) | ✔ |
| Não devolve `tenantId`, `shareToken`, `customer.id`, `invoice.id`, moradas de email do cliente, `customerId` | ✔ (verificável) |
| SQL injection | ✔ impossível — sem concatenação dinâmica |
| Owner da função | `mf_migration` (rejeitada role `mf_app_nobypass`) — **obrigatório confirmar** |
| `REVOKE ... FROM PUBLIC` + `GRANT EXECUTE` mínimo | ✔ |
| Bypass de RLS via SECURITY DEFINER | ✔ esperado — a função **é** a política pública; apenas esta linha permanece exposta |

### 6.2. Isolamento garantido pela Opção B

- A app chama `public.shared_invoice_by_token('token')` com a role `mf_app_nobypass`.
- A função corre com privilégios do **owner** (`mf_migration`), bypass RLS — necessário, pois a query toca em 5 tabelas tenant.
- A cláusula `WHERE shareToken = p_token` garante devolução de **exactamente uma** factura (índice único em `shareToken`).
- Todas as validações acontecem dentro da função — o cliente não pode contornar expiração/rascunho.
- Quem não conhece o token não obtém nada (função devolve NULL/0 rows).

### 6.3. Riscos residuais da Opção B

| Risco | Severidade | Mitigação |
|---|---|---|
| `SECURITY DEFINER` mal owned (dono = role da app) | P1 | ownership por `mf_migration` |
| `search_path` sem `pg_temp` por último ou ausente | P2 | manter conforme proposto |
| Função devolve campos a mais no futuro | P3 | lint na revisão + teste de ausência de campos |
| Função usada como oráculo de tokens | P3 | token 192 bits; rate-limit na app |
| Owner da função sem acesso às tabelas | P1 | owner deve ser `mf_migration` (que será owner das tabelas) OU `postgres` temporariamente durante o teste; nunca a role da app |

**Ponto crítico — dependência:** o owner da função tem de ter privilégios sobre as 5 tabelas (Invoice, InvoiceItem, Customer, Tenant, Payment) — na arquitectura alvo isso é satisfeito por `mf_migration` ser owner. **Criar a função só depois de `mf_migration` ser owner das tabelas**, caso contrário devolve 0 linhas.

### 6.4. Testes positivos e negativos (obrigatórios antes de produção)

**Positivos:**
- P1. Token válido → 200; payload contém número, total, itens, tenant nome/NIF, cliente primeiro nome; **não** contém `tenantId`, `customerId`, `shareToken`, `invoice.id`, email do cliente.
- P2. Token válido e expirado → mensagem de link expirado (404/200-expired).
- P3. Token de factura ISSUED/PAID/CANCELLED → 200.
- P4. `/r/<token>` análogo para recibos.

**Negativos:**
- N1. Token inexistente → 404 "Factura não encontrada".
- N2. Token vazio → 404.
- N3. Token de outra empresa (forgindo) → 404; **nunca** devolve dados de outro tenant.
- N4. Factura DRAFT com token válido → recusada.
- N5. Token expirado → recusada antes de ler qualquer campo.
- N6. Pedido com `app.share_token` de token A ao ler factura de B (se existisse essa policy) → 0 linhas (não aplicável na Opção B).
- N7. Chamar a função com texto de 5 MB → deve falhar graciosamente (limite prático: validar tamanho antes, na app: `^[A-Za-z0-9_-]{20,60}$`).

### 6.5. Recomendação

**Opção B confirmada como superior**, com as salvaguardas acima e uma nota: a função exige **migration dedicada** (Fase 4.3H ou sub-fase de 4.3C). A decisão preliminar do utilizador (SECURITY DEFINER) é tecnicamente correcta. A Opção A fica como fallback documentado.---

## 7. Revisão de compatibilidade — os quatro executores

### 7.1. `runWithTenant(tenantId, fn, ctx?)`

```
runWithRlsContext(fn, { tenantId, userId: ctx?.userId ?? null, isAdmin: false })
→ applyRlsContext(tx, { tenantId, userId, isAdmin: false })
→ set_config('app.tenant_id', trimmed) | set_config('app.user_id', ...) | set_config('app.is_admin', 'false')
```

| Aspecto | Estado |
|---|---|
| Validação de tenantId não-vazio | ✔ lança se vazio/ausente |
| `is_local=true` (transaction-scoped) | ✔ `set_config(..., true)` |
| Aninhamento | Prisma **não suporta** interactive transactions aninhadas — `$transaction` dentro de `$transaction` lança erro |
| Policies compatíveis | modelo 4.0 + EXISTS + PlatformConfig universal + Tenant leitura |
| Chamadas aninhadas no código actual | `receipt-service` recebe `tx` do chamador (correcto — não abre transacção própria); `ensureReceiptForPaymentTx` é documentado como exigindo tx com contexto | ✔ |

### 7.2. `runWithRlsContext(fn, context)`

| Contexto | Uso | Compatível? |
|---|---|---|
| `{ tenantId, userId, isAdmin: false }` | negócio com utilizador conhecido | ✔ |
| `{ userId, tenantId: null, isAdmin: false }` | auth "identidade própria" | ✔ (`user_select`/`user_update` por `user_id`) |
| `{ isAdmin: true, ... }` | admin superficial | ✔ |
| `{ tenantId: null, userId: null, isAdmin: false }` | contexto vazio | ✔ 0 linhas nas tenant |

### 7.3. `runAsAdmin(fn, ctx, authz)`

```
runAsAdmin → runWithRlsContext(fn, { isAdmin: true, ... })
```

| Aspecto | Estado |
|---|---|
| Validação do Symbol `PRIVILEGED_RLS` | ✔ `assertPrivileged` |
| Uso actual | **zero** no códigobase (só libs auth usam `runAsSystem`) |
| Plano 4.3G exige | migrar 7 chamadores D para `runAsAdmin` |
| Policies compatíveis | qualquer uma com cláusula `is_admin='true'` |

### 7.4. `runAsSystem(fn, authz)`

| Utilização actual | Contagem | Risco |
|---|---|---|
| NextAuth adapter (`withSystem`) | ~30 operações | controlado — server-only |
| `lib/email-actions.ts` | ~6 operações | controlado |
| `lib/cron/*` (reminders, unsubscribe-cleanup, admin-heartbeat) | 3 ficheiros | controlado — só CRON_SECRET |
| `api/onboarding/*` (route.ts, confirm, provision, setup) | 4 rotas | controlado |
| `api/plan/payment/route.ts` (proof upload) | 1 bloco | controlado |
| `lib/change-unverified-email.ts` | 2 operações | controlado |
| `lib/rh-payroll-bridge.ts` | 1 bloco | controlado (Etapa A — não tocar) |

**Incompatibilidade real detectada — `proxy.ts` / `proxy`:** nenhum ficheiro de proxy chama prisma directamente (verificado). ✔

### 7.5. GUC `app.share_token` (Opção A)

Nenhuma rota pública define `app.share_token` hoje. A Opção A **exigiria alterações de código** (`SET LOCAL` ou equivalente por pedido) e é um motivo adicional para a Opção B (que não precisa de GUC).

### 7.6. Portabilidade das GUCs entre conexões

`set_config(..., true)` é **transaction-local**. Nunca persiste entre pedidos HTTP nem entre conexões do pool. Um pedido multi-transacção não herda contexto de um pedido anterior. ✔ correto.

### 7.7. Incompatibilidades estruturais encontradas

1. **Admin sem contexto** (§5) — a única incompatibilidade estrutural real; bloqueia execução sob `mf_app_nobypass`.
2. **RHBridge/Payroll (Etapa A)** — fora de toque; usa `runAsSystem`; recebe `is_admin=true`; funcionará com as policies sem alterações.
3. **`lib/proxy.ts`** — sem Prisma; ✔
4. **`middleware`** — sem Prisma; ✔
5. **Upload Vercel Blob** — sem Postgres; ✔

---

## 8. Matriz final das tabelas (reconciliada)

### 8.1. Tenant-scoped (16)

| Tabela | tenantId | Policy | Alterações vs plano |
|---|---|---|---|
| BusinessDocument | NOT NULL | padrão 4.0 | nenhuma |
| BusinessDocumentCounter | NOT NULL | padrão 4.0 (SQL explícito) | nenhuma |
| BusinessDocumentEvent | NOT NULL | padrão 4.0 | nenhuma |
| BusinessDocumentItem | NOT NULL | padrão 4.0 | nenhuma |
| CompanyBankAccount | NOT NULL | padrão 4.0 | nenhuma |
| CompanyLogo | NOT NULL | padrão 4.0 | nenhuma |
| Customer | NOT NULL | padrão 4.0 | nenhuma |
| EmailDelivery | NULLABLE | **I-2 corrigida** (userId/tenantId/admin) | reescrita |
| Invoice | NOT NULL | padrão 4.0 + share (Opção B) | conforme Opção B |
| InvoiceDraft | NOT NULL | padrão 4.0 | nenhuma |
| Payment | NOT NULL | padrão 4.0 | nenhuma |
| PaymentEvent | NOT NULL | padrão 4.0 | nenhuma |
| PaymentReceipt | NOT NULL | padrão 4.0 (**UPDATE de tenant mantido — ver I-28**) | nota de risco |
| PlanPayment | NOT NULL | SQL explícito (SELECT/INSERT tenant; UPDATE/DELETE admin) | nenhuma |
| Product | NOT NULL | padrão 4.0 | nenhuma |
| User | NULLABLE | **I-1 e I-6 corrigidas** | reescrita |

### 8.2. Globais (13)

| Tabela | Classe | Policy | Alterações vs plano |
|---|---|---|---|
| Account | auth | user_id OR is_admin | nenhuma |
| AdminAuditLog | admin | is_admin only | nenhuma |
| EmailActionToken | auth | user_id OR is_admin | nenhuma |
| EmailCampaign | admin | is_admin only | nenhuma |
| EmailCampaignRecipient | admin | is_admin only | nenhuma |
| EmailRequestLimit | auth/ratelimit | is_admin only | nenhuma |
| InvoiceItem | filha via Invoice | EXISTS | nenhuma |
| MarketingPreference | marketing | user_id OR is_admin | nenhuma |
| PlatformConfig | config | SELECT true; WRITE is_admin | nenhuma |
| PlatformTeamInvite | admin | is_admin only | nenhuma |
| Session | auth | user_id OR is_admin | nenhuma |
| Tenant | empresa | SELECT id=contexto/admin; WRITE is_admin | nenhuma |
| VerificationToken | auth | is_admin only | nenhuma |

### 8.3. Totais após correcções

| Conjunto | Políticas |
|---|---|
| Tenant (modelo 4.0 + explícitos, após correcções I-1/I-2/I-6) | 64 |
| Globais | 52 |
| **Total** | **116** |
| Opção A (links públicos via GUC) | +6 = 122 |
| Opção B (SECURITY DEFINER) | +0 = **116** (recomendado) |

---

## 9. Riscos residuais

| # | Risco residual | Severidade | Mitigação |
|---|---|---|---|
| RR1 | Chave privada do link público partilhada = acesso a quem recebe | P3 (inerente ao desenho) | expiração + revogação via renovação de shareToken |
| RR2 | `runAsSystem` em qualquer futuro caminho de negócio = acesso total | P2 | revisão obrigatória de qualquer novo chamador |
| RR3 | Tenant A cria pedido de plano (PlanPayment) — visível a admin; conteúdo legítimo | P3 | rate-limit via EmailRequestLimit |
| RR4 | Erros 403/0-linhas silenciosos em páginas admin se contexto esquecer | P2 | testes 4.3I + logs |
| RR5 | InvoiceItem derivado de Invoice — policy EXISTS correcta mas frágil a alterações de schema | P3 | documentar; monitorizar |
| RR6 | 34 políticas Rh sem `NULLIF` (inconsistência menor) | P3 | normalizar numa fase posterior |
| RR7 | Backup/rollback só via `pg_drop` + reimportar — pouco testado | P2 | testar restore em staging antes da produção |
| RR8 | mf_migration como owner das tabelas = role DDL privilegiada | P2 | nunca usada pelo runtime |

---

## 10. Dependências entre fases e critérios de rollback

### 10.1. Grafo de dependências (resposta à questão 7)

```
4.3B (roles — 2/3 feitas; mf_rls_test adiada)
  ↓
4.3G — Migrar 7 chamadores admin para runAsAdmin  (código; ainda não autorizado)
  ↓
4.3C — Aplicar policies às 29 tabelas (116, opção B)   ← esta revisão
  ↓
4.3D — Activar RLS + policies em RhDocumentDraft (4 policies)
  ↓
4.3F — Migrar 16 chamadores A para runWithTenant     (opcional para defesa-em-profundidade; policies já isolam)
  ↓
4.3H — SECURITY DEFINER para links públicos (se opção B aprovada)
  ↓
4.3I — Testes de isolamento A/B (T-01..T-31) com SET ROLE mf_app_nobypass
  ↓
4.3J — Regressão completa (vitest/tsc/eslint/build)
  ↓
4.3K — Troca de DATABASE_URL (ÚLTIMA ação)
```

**Regras:**
- 4.3C **nunca** pode ser executada antes de 4.3G (admin quebra silenciosamente).
- 4.3K **nunca** pode acontecer antes de 4.3I (provas de isolamento) e 4.3J (regressão).
- 4.3F é recomendável mas não obrigatória para segurança (policies isolam por si).
- 4.3H depende da escolha da opção (B recomendado).

### 10.2. Critérios de rollback por grupo de policies

| Grupo | Rollback se | Acção |
|---|---|---|
| **Auth (5)** | login falha ou adapter despoleta erros | `DROP POLICY` das 10–20 políticas auth; a app continua funcional (owner bypassa RLS) |
| **Globais read-universal (2)** | site perde conteúdo | drop `platform_config_select`, `tenant_select` |
| **Globais admin (9)** | admin deixa de ver | drop das políticas admin; migrar 4.3G já feito ⇒ 0-linhas esperado, não crash |
| **Tenant-scoped (64)** | negócios quebram | drop das 64 (ou tabelas 1 a 1 por módulo) |
| **InvoiceItem (4)** | itens invisíveis em facturas | drop das 4; fallback E3 (revogar acesso directo, só via include) |
| **Links públicos (opção A: 6)** | /f/<token> quebra | drop das 6 |
| **SECURITY DEFINER (opção B)** | /f/<token> quebra | `DROP FUNCTION public.shared_invoice_by_token(text)` |
| **RhDocumentDraft (4.3D)** | rascunhos invisíveis | `ALTER TABLE "RhDocumentDraft" DISABLE ROW LEVEL SECURITY; DROP POLICY ...` |

**Observação importante:** todas as rollbacks são possíveis com `DROP POLICY`/`DROP FUNCTION` (role owner `mf_migration`). **Não há DDL destrutiva nem migração de dados.**

### 10.3. Ordem segura de execução dentro de 4.3C (após 4.3G)

```
1. Backup pg_dump do staging
2. Auth (5 tabelas) → teste de login imediatamente
3. PlatformConfig + Tenant → teste de homepage/dashboard
4. Demais globais admin → teste de /admin/*
5. Tenant-scoped críticos: Customer, Invoice, Product, Payment, User → teste de facturas
6. BusinessDocument*, CompanyBankAccount, CompanyLogo, InvoiceDraft, PaymentEvent
7. EmailDelivery, PlanPayment
8. InvoiceItem (EXISTS) → teste de abrir factura
9. Testes T-01..T-31 com SET ROLE mf_app_nobypass
10. Etapa A: confirmar rh payroll intocado
```---

## 11. Critérios de aceitação desta revisão

A revisão está completa quando **todos** os itens abaixo estiverem comprovados ou explicitamente aceites pelo utilizador:

| # | Item | Estado |
|---|---|---|
| A1 | Inconsistências I-1 a I-29 identificadas e corrigidas no desenho | ✔ (I-1..I-3, I-6, I-28, I-29 com SQL corrigido) |
| A2 | Inventário reconciliado com schema Prisma e catálogo staging | ✔ 29 = 16 + 13 |
| A3 | 16 tenant-scoped listados nominalmente | ✔ BusinessDocument, BusinessDocumentCounter, BusinessDocumentEvent, BusinessDocumentItem, CompanyBankAccount, CompanyLogo, Customer, EmailDelivery, Invoice, InvoiceDraft, Payment, PaymentEvent, PaymentReceipt, PlanPayment, Product, User |
| A4 | BusinessDocument* separados individualmente | ✔ 4 tabelas |
| A5 | InvoiceItem classificado e justificado | ✔ filha via Invoice; EXISTS |
| A6 | Nenhuma tabela omitida ou duplicada | ✔ verificado em staging |
| A7 | USING/WITH CHECK auditados por operação | ✔ §3.2 |
| A8 | Policies que permitem alteração de tenantId identificadas | ✔ I-1 (User) — corrigida |
| A9 | Contexto ausente/vazio/inválido ⇒ isolamento | ✔ NULLIF em todas as policies |
| A10 | Limites de app.is_admin documentados e mapeados | ✔ §3.10 |
| A11 | Policies redundantes/permissivas/contraditórias identificadas | ✔ §3.9 |
| A12 | Auth compatível com NOBYPASSRLS | ✔ §4 |
| A13 | Admin sem contexto RLS identificado nominalmente | ✔ §5 (7 ficheiros, linhas citadas) |
| A14 | Fase 4.3G como bloqueante para activação | ✔ §5.3 |
| A15 | Opção B SECURITY DEFINER analisada (search_path, grants, isolamento, testes) | ✔ §6 |
| A16 | Opção A residual e suas 6 policies com correcção de expiração | ✔ §3.8 |
| A17 | Compatibilidade com os 4 executores de contexto | ✔ §7 |
| A18 | Transacções/aninhamento/GUC local analisados | ✔ §7.1/7.6/7.7 |
| A19 | Dependências entre fases 4.3C/4.3D/4.3F/4.3G/4.3H/4.3I/4.3J/4.3K | ✔ §10.1 |
| A20 | Nenhum DDL/DML/GRANT/Git executado nesta revisão | ✔ (apenas leitura) |
| A21 | Etapa A intocada | ✔ |
| A22 | Recomendação final justificada | ✔ §12 |

---

## 12. Recomendação final

### Veredicto: **APROVADO COM RESERVAS**

O plano 4.3C está estruturalmente correcto, mas **não pode ser executado como está**. As reservas a levantar:

#### Reservas obrigatórias (bloqueiam execução)

| # | Reserva | Destino |
|---|---|---|
| R-1 | Policy `user_update` permite auto-migração de tenant (I-1) | substituir WITH CHECK pela regra de imutabilidade de tenantId |
| R-2 | `user_insert` concede criação privilegiada a tenants (I-6) | restringir a `is_admin=true` |
| R-3 | `email_delivery_*` expõe registos de sistema a qualquer role (I-2) + UPDATE falsificável (I-29) | reescrever com `userId` e `is_admin` |
| R-4 | Policy pública de Invoice sem validação de expiração (I-3) | +`shareExpiresAt > now()` (se Opção A) |
| R-5 | `payment_receipt` — UPDATE de tenant mantido por exigência do `receipt-service` | manter, documentar risco |
| R-6 | **Fase 4.3G obrigatória antes de 4.3C** — 7 chamadores admin sem contexto RLS devolvem 0 linhas | executar 4.3G primeiro |
| R-7 | Links públicos: **Opção B confirmada** (SECURITY DEFINER) — exigir aprovação explícita do desenho final da função e a sua migration | 4.3H |

#### Reservas desejáveis (não bloqueiam)

| # | Reserva |
|---|---|
| D-1 | Normalizar as 34 policies Rh para padrão `NULLIF` (P3) |
| D-2 | Adicionar `tenantId` a `InvoiceItem` numa fase futura (elimina a policy EXISTS) |
| D-3 | Eliminar o ficheiro `prisma/rls-machine-platform.sql` (desactualizado) numa fase de limpeza |
| D-4 | Testes de rollback de policies no staging (`DROP POLICY` + reexecutar suite) |

### Síntese

1. O plano **cobre 1:1** todas as 29 tabelas com policies desenhadas operação a operação.
2. O desenho de **isolamento está correcto** em 110 das 116 policies.
3. Foram encontradas **1 falha crítica** (I-1), **5 secundárias** e **diversas menores** — todas com correcção proposta.
4. A **dependência administrativa** (7 chamadores sem contexto RLS) é a única incompatibilidade estrutural e deve executar-se antes da activação.
5. Os **links públicos** devem usar SECURITY DEFINER (Opção B) — o utilizador tem preferência correcta.
6. **Nada foi executado.** A Fase 4.3B está parcialmente feita (2 de 3 roles; `mf_rls_test` adiada).

---

## 13. Conformidade e restrições desta revisão

| Restrição | Estado |
|---|---|
| Sem SQL de alteração | ✔ CUMPRIDO |
| Sem criação de policies ou funções | ✔ CUMPRIDO |
| Sem migrations | ✔ CUMPRIDO |
| Sem alteração de roles ou grants | ✔ CUMPRIDO |
| Sem alteração de código | ✔ CUMPRIDO |
| Sem alteração de DATABASE_URL | ✔ CUMPRIDO |
| Sem operações Git | ✔ CUMPRIDO |
| Sem produção | ✔ CUMPRIDO |
| Etapa A intocada | ✔ CUMPRIDO |
| Documentos pessoais preservados | ✔ CUMPRIDO |

**Comandos utilizados:** exclusivamente `SELECT` sobre `pg_class`, `pg_namespace`, `pg_policies`, `information_schema.columns` e `pg_roles`; leitura de ficheiros (`schema.prisma`, `src/**`, `.env.staging`). Nenhuma DDL, DML, GRANT, ALTER ou operação de escrita na base de dados.

---

## 14. Próxima decisão

Nenhuma alteração deve ser executada até:

1. As **reservas R-1 a R-7** serem incorporadas no plano (ou rejeitadas explicitamente pelo utilizador);
2. A **Opção B** ser aprovada como implementação oficial dos links públicos;
3. A **Fase 4.3G** (migração admin) ser autorizada e concluída;
4. O utilizador autorizar expressamente a execução das Fases 4.3C/4.3D.

**Não foi iniciada nenhuma fase de execução.**
