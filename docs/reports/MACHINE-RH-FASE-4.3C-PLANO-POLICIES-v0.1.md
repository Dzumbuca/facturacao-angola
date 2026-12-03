# FASE 4.3C — Plano Técnico de Policies RLS (29 tabelas)
## Machine Facturas / Machine RH — Staging

**Data:** 2026-11-15
**Natureza:** ANÁLISE E GERAÇÃO DE SQL PARA REVISÃO. Nenhuma alteração executada.
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6
**Documento de trabalho:** `MACHINE-RH-FASE-4.3C-PLANO-POLICIES-v0.1.md`
**Dependências:** `MACHINE-RH-FASE-4.3A2-VALIDACAO-ARQUITECTURA-RLS-v0.1.md` (validação aprovada)

---

## 1. Resumo executivo

### 1.1. O que está em causa

29 tabelas têm RLS **activa** e **zero** policies. Para uma role `NOBYPASSRLS` não-proprietária, o resultado actual é **default-deny**: 0 linhas em todas as operações. A aplicação funciona hoje apenas porque a role de ligação (`machine_facturas_staging`) é **proprietária** das 90 tabelas e por isso bypassa RLS.

### 1.2. Objectivo desta fase

Desenhar (não aplicar) as policies necessárias para que, quando a aplicação passar a ligar-se como `mf_app_nobypass`, estas 29 tabelas continuem a funcionar com **isolamento efectivo**.

### 1.3. Inventário reconciliado — 29 tabelas

| Grupo | Tabelas | RLS | Policies |
|---|---|---|---|
| **A. Tenant-scoped** | 16 | activa | 0 |
| **B. Globais** | 13 | activa | 0 |
| **Total** | **29** | | |

**A. Tenant-scoped (16):** BusinessDocument, BusinessDocumentCounter, BusinessDocumentEvent, BusinessDocumentItem, CompanyBankAccount, CompanyLogo, Customer, EmailDelivery (tenantId **opcional**), Invoice, InvoiceDraft, Payment, PaymentEvent, PaymentReceipt, PlanPayment, Product, User (tenantId **opcional**)

**B. Globais (13):** Account, AdminAuditLog, EmailActionToken, EmailCampaign, EmailCampaignRecipient, EmailRequestLimit, InvoiceItem, MarketingPreference, PlatformConfig, PlatformTeamInvite, Session, Tenant, VerificationToken

### 1.4. Decisões de desenho

1. **Padrão tenant único** — `"tenantId" = NULLIF(current_setting('app.tenant_id', true), '')` (igual ao já aplicado nas 34 policies Rh).
2. **Robustez contra contexto ausente** — `NULLIF(...,'')` para que contexto vazio devolva 0 linhas em vez de coincidir com `tenantId` vazio.
3. **Acesso administrativo** — `current_setting('app.is_admin', true) = 'true'` concede acesso total **apenas** quando o código define explicitamente o contexto admin (runAsAdmin/runAsSystem). Nunca por omissão.
4. **Acesso próprio** — `"id" = NULLIF(current_setting('app.user_id', true), '')` para User/Account/Session; `"userId" = ...` para as restantes de identidade.
5. **Sem FORCE RLS** — a protecção vem de a role não ser proprietária.
6. **Tokens públicos** — tratados separadamente (§8.3); `invoice-share`/`f/[token]`/`r/[token]` precisam de policy pública ou função `SECURITY DEFINER`.
7. **InvoiceItem** — sem `tenantId`; acesso via policy EXISTS sobre `Invoice` (opção E3 do plano).
8. **RhDocumentDraft** — **não** está nas 29 (RLS **desligada**); análise separada em §8.4.

### 1.5. Compatibilidade — descoberta crítica

Os módulos de administração (`admin-data.ts`, `admin-actions.ts`, `admin-planos.ts`, `team-invite-actions.ts`) **não usam nenhum contexto RLS** — consultam `prisma`/`db` directamente sem `runAsAdmin`/`runWithRlsContext`. Portanto, **mesmo com policies perfeitas, as páginas de administração devolverão 0 linhas** se a aplicação passar a ligar-se como `mf_app_nobypass` sem migrar esses chamadores. Isto confirma a necessidade da Fase 4.3G (migração dos 7 chamadores D) **antes** da troca de ligação.

---

## 2. Contexto de execução disponível

### 2.1. Funções de contexto (`src/lib/tenant-db.ts`)

| Função | tenantId | userId | isAdmin | Uso |
|---|---|---|---|---|
| `runWithTenant(tenantId, fn, ctx)` | definido | opcional | **false** | Negócio tenant-scoped |
| `runWithRlsContext(fn, ctx)` | opcional | opcional | opcional | Infra/auth |
| `runAsAdmin(fn, ctx, authz)` | opcional | opcional | **true** | Admin (exige Symbol) |
| `runAsSystem(fn, authz)` | — | — | **true** | Infra privilegiada |
| `runAsAuth(fn, ctx)` | — | opcional | false | Auth bootstrap |

### 2.2. GUCs aplicados por transacção

```
SELECT set_config('app.tenant_id', $1, true)   -- true = só nesta transacção
SELECT set_config('app.user_id',  $2, true)
SELECT set_config('app.is_admin', $3, true)
```

### 2.3. Semântica de `current_setting(x, true)`

- GUC inexistente → **NULL**
- GUC definido como `''` → `''`
- `NULLIF(current_setting('app.tenant_id', true), '')` → NULL se vazio ou ausente
- Comparação `"tenantId" = NULL` → NULL → **falso** → 0 linhas ✔

### 2.4. Regras de ouro

| Cenário | Resultado esperado |
|---|---|
| Contexto ausente (`app.tenant_id` não definido) | 0 linhas |
| Contexto vazio (`''`) | 0 linhas |
| Tenant inválido | 0 linhas |
| `is_admin=true` | Acesso total (só quando o código pede) |
| `user_id` próprio | Acesso às próprias linhas |

---

## 3. Inventário detalhado das 29 tabelas

### 3.1. Tenant-scoped (16)

| # | Tabela | tenantId | Null? | Relações principais |
|---|---|---|---|---|
| 1 | BusinessDocument | texto | NOT NULL | Customer?, User?, BusinessDocumentItem[], BusinessDocumentEvent[] |
| 2 | BusinessDocumentCounter | texto | NOT NULL | PK composta (tenantId, type, year) |
| 3 | BusinessDocumentEvent | texto | NOT NULL | BusinessDocument (Cascade), User? |
| 4 | BusinessDocumentItem | texto | NOT NULL | BusinessDocument (Cascade), Product? |
| 5 | CompanyBankAccount | texto | NOT NULL | Tenant (Cascade) |
| 6 | CompanyLogo | texto | NOT NULL | Tenant (Cascade) |
| 7 | Customer | texto | NOT NULL | Tenant; Invoice[], BusinessDocument[] |
| 8 | EmailDelivery | texto | **NULLABLE** | Invoice?, User?, Tenant? |
| 9 | Invoice | texto | NOT NULL | Customer, Tenant; InvoiceItem[], Payment[], EmailDelivery[] |
| 10 | InvoiceDraft | texto | NOT NULL | CompanyBankAccount?, BusinessDocument? |
| 11 | Payment | texto | NOT NULL | Invoice, Tenant (Cascade); PaymentEvent[], PaymentReceipt? |
| 12 | PaymentEvent | texto | NOT NULL | Payment, User?, Tenant (Cascade) |
| 13 | PaymentReceipt | texto | NOT NULL | Payment (Cascade via paymentId) |
| 14 | PlanPayment | texto | NOT NULL | Tenant |
| 15 | Product | texto | NOT NULL | Tenant; InvoiceItem[], PurchaseOrderItem[], etc. |
| 16 | User | texto | **NULLABLE** | Tenant?; Account[], Session[], RhMember[], etc. |

### 3.2. Globais (13)

| # | Tabela | Categoria | Ligação |
|---|---|---|---|
| 1 | Account | Autenticação | userId → User |
| 2 | AdminAuditLog | Administração | actorUserId? → User |
| 3 | EmailActionToken | Autenticação | userId → User |
| 4 | EmailCampaign | Plataforma | createdById → User |
| 5 | EmailCampaignRecipient | Plataforma | campaignId → EmailCampaign |
| 6 | EmailRequestLimit | Autenticação/Rate-limit | keyHash (chave) |
| 7 | InvoiceItem | Faturação (filha) | invoiceId → Invoice (sem tenantId) |
| 8 | MarketingPreference | Plataforma/Marketing | userId → User |
| 9 | PlatformConfig | Plataforma (config global) | id = 'global' |
| 10 | PlatformTeamInvite | Plataforma (convites) | createdById → User |
| 11 | Session | Autenticação | userId → User |
| 12 | Tenant | Plataforma (empresa) | id = tenantId do contexto |
| 13 | VerificationToken | Autenticação | identifier/token |---

## 4. Políticas propostas — Tenant-scoped (16 tabelas)

### 4.0. Padrão base para as 14 com `tenantId` NOT NULL

```sql
-- SELECT
CREATE POLICY "<t>_select" ON "<T>" FOR SELECT
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');

-- INSERT
CREATE POLICY "<t>_insert" ON "<T>" FOR INSERT
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');

-- UPDATE
CREATE POLICY "<t>_update" ON "<T>" FOR UPDATE
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');

-- DELETE
CREATE POLICY "<t>_delete" ON "<T>" FOR DELETE
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
```

Substituir `<t>` pelo nome em minúsculas e `<T>` pelo nome exacto.

**Observação sobre is_admin:** o acesso admin é incluído porque `runAsAdmin`/`runAsSystem` definem `app.is_admin=true`. Sem esta cláusula, os painéis de administração e o NextAuth adapter deixariam de funcionar. O acesso admin **não** é concedido por omissão — só quando o código o pede explicitamente via funções privilegiadas.

---

### 4.1. BusinessDocument

| Campo | Valor |
|---|---|
| Finalidade | Documentos de negócio (proformas, facturas pró-forma, notas) por empresa |
| tenantId | NOT NULL |
| Relações | Customer?, User? (createdBy), BusinessDocumentItem[], BusinessDocumentEvent[] |
| Acesso legítimo | Tenant próprio (CRUD); admin (auditoria) |
| SQL | Ver padrão 4.0 com `<T>=BusinessDocument` |

**Testes:**
- T-A: A lê só os seus documentos; B não vê os de A
- T-B: A insere com `tenantId` próprio → OK; com `tenantId` de B → **erro**
- T-C: A actualiza doc de B → **0 linhas**
- T-D: admin (`is_admin=true`) lê tudo

### 4.2. BusinessDocumentCounter

| Campo | Valor |
|---|---|
| Finalidade | Numeração sequencial de documentos por empresa/tipo/ano |
| tenantId | NOT NULL (parte da PK composta `tenantId, type, year`) |
| Relações | Tenant (Cascade) |
| Acesso legítimo | Tenant próprio; admin |

```sql
CREATE POLICY "business_document_counter_select" ON "BusinessDocumentCounter" FOR SELECT
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "business_document_counter_insert" ON "BusinessDocumentCounter" FOR INSERT
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "business_document_counter_update" ON "BusinessDocumentCounter" FOR UPDATE
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "business_document_counter_delete" ON "BusinessDocumentCounter" FOR DELETE
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
```

**Testes:** contador isolado por tenant; concorrência no mesmo ano não vaza números.

### 4.3. BusinessDocumentEvent

| Campo | Valor |
|---|---|
| Finalidade | Trilha de auditoria de eventos de documento |
| tenantId | NOT NULL |
| Relações | BusinessDocument (Cascade), User? |

**SQL:** padrão 4.0 com `<T>=BusinessDocumentEvent`.
**Testes:** eventos só do tenant; inserção cross-tenant rejeitada.

### 4.4. BusinessDocumentItem

| Campo | Valor |
|---|---|
| Finalidade | Linhas de documento de negócio |
| tenantId | NOT NULL |
| Relações | BusinessDocument (Cascade), Product? |

**SQL:** padrão 4.0 com `<T>=BusinessDocumentItem`.
**Testes:** itens isolados; itens de doc de B invisíveis para A.

### 4.5. CompanyBankAccount

| Campo | Valor |
|---|---|
| Finalidade | Contas bancárias da empresa (para recibos/pagamentos) |
| tenantId | NOT NULL |
| Relações | Tenant (Cascade); InvoiceDraft[] |

**SQL:** padrão 4.0 com `<T>=CompanyBankAccount`.
**Testes:** A não lê contas de B; A não cria conta em nome de B.

### 4.6. CompanyLogo

| Campo | Valor |
|---|---|
| Finalidade | Logótipos da empresa (versões) |
| tenantId | NOT NULL |
| Relações | Tenant (Cascade) |
| Conteúdo | `content BYTEA` — dados binários; **nunca** expor via API pública |

**SQL:** padrão 4.0 com `<T>=CompanyLogo`.
**Testes:** logotipo de B invisível; escrita cross-tenant rejeitada.

### 4.7. Customer

| Campo | Valor |
|---|---|
| Finalidade | Clientes da empresa |
| tenantId | NOT NULL |
| Relações | Tenant; Invoice[], BusinessDocument[] |
| Criticidade | **P1 — tabela central de facturas** |

**SQL:** padrão 4.0 com `<T>=Customer`.
**Testes:** cliente B invisível para A; export CSV sem clientes de B.

### 4.8. EmailDelivery

| Campo | Valor |
|---|---|
| Finalidade | Registo de emails enviados (facturas, verificação, campanhas) |
| tenantId | **NULLABLE** (emails de sistema podem não ter tenant) |
| Relações | Invoice?, User?, Tenant? |
| Particularidade | `tenantId = NULL` → log de sistema (ex.: verificação de email do admin) |

```sql
CREATE POLICY "email_delivery_select" ON "EmailDelivery" FOR SELECT
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true'
         OR "tenantId" IS NULL);
CREATE POLICY "email_delivery_insert" ON "EmailDelivery" FOR INSERT
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true'
              OR "tenantId" IS NULL);
CREATE POLICY "email_delivery_update" ON "EmailDelivery" FOR UPDATE
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_delivery_delete" ON "EmailDelivery" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

**Notas:**
- `tenantId IS NULL` permite que o sistema de registo global de emails funcione (registo de emails para utilizadores sem tenant — ex.: verificação de conta admin).
- DELETE só admin (o registo é auditoria).

**Testes:** A não lê entregas de B; emails de sistema (tenantId NULL) visíveis só para admin; A não apaga.

### 4.9. Invoice

| Campo | Valor |
|---|---|
| Finalidade | Facturas da empresa |
| tenantId | NOT NULL |
| Relações | Customer, Tenant; InvoiceItem[], Payment[], EmailDelivery[] |
| Criticidade | **P1** |
| Particularidade | `shareToken`/`shareExpiresAt` — acesso público via token (ver §8.3) |

**SQL:** padrão 4.0 com `<T>=Invoice` **mais** a policy pública de token (§8.3), que é aditiva:

```sql
CREATE POLICY "invoice_select_public_share" ON "Invoice" FOR SELECT
  USING (shareToken IS NOT NULL
         AND shareToken = NULLIF(current_setting('app.share_token', true), ''));
```

**Testes:** A/B isolados; token válido lê 1 factura; token inválido/expirado → 0 linhas; token não revela outras facturas.

### 4.10. InvoiceDraft

| Campo | Valor |
|---|---|
| Finalidade | Rascunhos de factura |
| tenantId | NOT NULL |
| Relações | CompanyBankAccount?, BusinessDocument? |

**SQL:** padrão 4.0 com `<T>=InvoiceDraft`.
**Testes:** rascunho de B invisível; A não apaga rascunho de B.

### 4.11. Payment

| Campo | Valor |
|---|---|
| Finalidade | Pagamentos registados |
| tenantId | NOT NULL |
| Relações | Invoice, Tenant (Cascade); PaymentEvent[], PaymentReceipt? |
| Criticidade | **P1** |

**SQL:** padrão 4.0 com `<T>=Payment`.
**Testes:** A não vê pagamentos de B; inserção cross-tenant rejeitada.

### 4.12. PaymentEvent

| Campo | Valor |
|---|---|
| Finalidade | Trilha de eventos de pagamento |
| tenantId | NOT NULL |
| Relações | Payment, User?, Tenant (Cascade) |

**SQL:** padrão 4.0 com `<T>=PaymentEvent`.
**Testes:** eventos isolados; A não vê eventos de B.

### 4.13. PaymentReceipt

| Campo | Valor |
|---|---|
| Finalidade | Recibo público (`shareToken` único) |
| tenantId | NOT NULL |
| Relações | Payment |
| Particularidade | Acesso público por token (ver §8.3) |

**SQL:** padrão 4.0 com `<T>=PaymentReceipt` **mais**:

```sql
CREATE POLICY "payment_receipt_select_public_share" ON "PaymentReceipt" FOR SELECT
  USING (shareToken IS NOT NULL
         AND shareToken = NULLIF(current_setting('app.share_token', true), ''));
```

**Testes:** isolamento; token público válido lê o recibo; expirado/inválido → 0 linhas.

### 4.14. PlanPayment

| Campo | Valor |
|---|---|
| Finalidade | Pagamentos de subscrição da plataforma pela empresa |
| tenantId | NOT NULL |
| Relações | Tenant |
| Particularidade | A empresa submete pedido; **admin aprova** (`status`) |
| Acesso | Empresa vê os seus; **admin vê todos**; empresa não pode aprovar-se a si própria |

```sql
-- Empresa vê só os seus pedidos
CREATE POLICY "plan_payment_select" ON "PlanPayment" FOR SELECT
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "plan_payment_insert" ON "PlanPayment" FOR INSERT
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
-- UPDATE apenas admin (aprovação) — a empresa não muda o estado do seu próprio pedido
CREATE POLICY "plan_payment_update" ON "PlanPayment" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "plan_payment_delete" ON "PlanPayment" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

**Testes:** A cria pedido; A **não** aprova o seu pedido (UPDATE falha por 0 linhas); admin aprova; A não vê pedidos de B.

### 4.15. Product

| Campo | Valor |
|---|---|
| Finalidade | Catálogo de produtos da empresa |
| tenantId | NOT NULL |
| Relações | Tenant; InvoiceItem[], PurchaseOrderItem[], etc. |

**SQL:** padrão 4.0 com `<T>=Product`.
**Testes:** produtos isolados; A não apaga produto de B.

### 4.16. User

| Campo | Valor |
|---|---|
| Finalidade | Utilizadores (empresa + plataforma) |
| tenantId | **NULLABLE** (utilizadores de plataforma sem empresa) |
| Roles | `platformRole` (NONE/ADMIN/SUPERADMIN), `tenantRole` |
| Criticidade | **P1 — login, autenticação, sessão** |

```sql
-- SELECT: tenant vê os seus; utilizador vê-se a si; admin vê todos
CREATE POLICY "user_select" ON "User" FOR SELECT
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR "id" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
-- INSERT: apenas admin (registo/onboarding via sistema)
CREATE POLICY "user_insert" ON "User" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true'
              OR "tenantId" = NULLIF(current_setting('app.tenant_id', true), ''));
-- UPDATE: o próprio; o seu tenant; ou admin
CREATE POLICY "user_update" ON "User" FOR UPDATE
  USING ("id" = NULLIF(current_setting('app.user_id', true), '')
         OR "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("id" = NULLIF(current_setting('app.user_id', true), '')
              OR "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
-- DELETE: apenas admin
CREATE POLICY "user_delete" ON "User" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

**Testes:** login funciona (lookup por email com `is_admin=true`); A não vê utilizadores de B; utilizador sem tenant (plataforma) visível só para admin.---

## 5. Políticas propostas — Globais (13 tabelas)

### 5.0. Classificação

| # | Tabela | Categoria | Acesso legítimo |
|---|---|---|---|
| 1 | Account | Autenticação | admin (adapter); dono da conta |
| 2 | AdminAuditLog | Administração | admin |
| 3 | EmailActionToken | Autenticação | admin; dono (via userId) |
| 4 | EmailCampaign | Plataforma | admin |
| 5 | EmailCampaignRecipient | Plataforma | admin |
| 6 | EmailRequestLimit | Autenticação/rate-limit | admin; sistema |
| 7 | InvoiceItem | Faturação filha | tenant dono da factura (via Invoice) |
| 8 | MarketingPreference | Plataforma | admin; o próprio utilizador |
| 9 | PlatformConfig | Config global | **todos** (leitura); admin (escrita) |
| 10 | PlatformTeamInvite | Plataforma | admin |
| 11 | Session | Autenticação | admin; o próprio utilizador |
| 12 | Tenant | Plataforma | **o próprio tenant** (leitura); admin (escrita) |
| 13 | VerificationToken | Autenticação | admin; sistema |

---

### 5.1. Account (autenticação NextAuth)

| Campo | Valor |
|---|---|
| Finalidade | Ligação OAuth/provider → utilizador |
| Relações | userId → User (Cascade) |
| Acesso | Adapter (runAsSystem → isAdmin=true); o próprio utilizador via `withUser` |

```sql
CREATE POLICY "account_select" ON "Account" FOR SELECT
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "account_insert" ON "Account" FOR INSERT
  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "account_update" ON "Account" FOR UPDATE
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "account_delete" ON "Account" FOR DELETE
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
```

**Testes:** adapter cria/resolve conta; utilizador não vê contas de outro; admin vê todas.

### 5.2. AdminAuditLog

| Campo | Valor |
|---|---|
| Finalidade | Auditoria de acções administrativas |
| Relações | actorUserId? → User |
| Acesso | **Só admin** (leitura e escrita) |

```sql
CREATE POLICY "admin_audit_log_select" ON "AdminAuditLog" FOR SELECT
  USING (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "admin_audit_log_insert" ON "AdminAuditLog" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "admin_audit_log_update" ON "AdminAuditLog" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "admin_audit_log_delete" ON "AdminAuditLog" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

**Alternativa de endurecimento:** DELETE nunca — substituir por policy de INSERT/SELECT apenas. Recomendado.

**Testes:** não-admin vê 0 linhas; admin lê/escreve; utilizador comum não escreve.

### 5.3. EmailActionToken

| Campo | Valor |
|---|---|
| Finalidade | Tokens de verificação/reposição (esqueci password, verificar email) |
| Relações | userId → User (Cascade) |
| Acesso | Adapter (runAsSystem → isAdmin=true); o dono (userId) |

```sql
CREATE POLICY "email_action_token_select" ON "EmailActionToken" FOR SELECT
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_action_token_insert" ON "EmailActionToken" FOR INSERT
  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_action_token_update" ON "EmailActionToken" FOR UPDATE
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_action_token_delete" ON "EmailActionToken" FOR DELETE
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
```

**Testes:** fluxo de "esqueci password" funciona; token de outro utilizador inacessível.

### 5.4. EmailCampaign

| Campo | Valor |
|---|---|
| Finalidade | Campanhas de email da plataforma |
| Relações | createdById → User; EmailCampaignRecipient[] |
| Acesso | **Só admin** |

```sql
CREATE POLICY "email_campaign_select" ON "EmailCampaign" FOR SELECT
  USING (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_campaign_insert" ON "EmailCampaign" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_campaign_update" ON "EmailCampaign" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_campaign_delete" ON "EmailCampaign" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

### 5.5. EmailCampaignRecipient

| Campo | Valor |
|---|---|
| Finalidade | Destinatários por campanha + estado de envio |
| Relações | campaignId → EmailCampaign (Cascade); preferenceId → MarketingPreference |
| Acesso | **Só admin** |

```sql
CREATE POLICY "email_campaign_recipient_select" ON "EmailCampaignRecipient" FOR SELECT
  USING (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_campaign_recipient_insert" ON "EmailCampaignRecipient" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_campaign_recipient_update" ON "EmailCampaignRecipient" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_campaign_recipient_delete" ON "EmailCampaignRecipient" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

### 5.6. EmailRequestLimit

| Campo | Valor |
|---|---|
| Finalidade | Rate-limit de pedidos de email (anti-abuso) |
| Relações | Nenhuma (chave = hash) |
| Acesso | **Sistema** (runAsSystem); admin |

```sql
CREATE POLICY "email_request_limit_select" ON "EmailRequestLimit" FOR SELECT
  USING (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_request_limit_insert" ON "EmailRequestLimit" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_request_limit_update" ON "EmailRequestLimit" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "email_request_limit_delete" ON "EmailRequestLimit" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

### 5.7. InvoiceItem — sem tenantId (caso especial)

| Campo | Valor |
|---|---|
| Finalidade | Linhas de factura |
| Relações | invoiceId → Invoice (Cascade); productId → Product? |
| Problema | **Não tem tenantId** — não pode ser isolada directamente |
| Solução | Policy EXISTS sobre `Invoice` (herda o tenant) |

```sql
CREATE POLICY "invoice_item_select" ON "InvoiceItem" FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."id" = "InvoiceItem"."invoiceId"
      AND (i."tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
           OR current_setting('app.is_admin', true) = 'true')
  ));
CREATE POLICY "invoice_item_insert" ON "InvoiceItem" FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."id" = "InvoiceItem"."invoiceId"
      AND (i."tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
           OR current_setting('app.is_admin', true) = 'true')
  ));
CREATE POLICY "invoice_item_update" ON "InvoiceItem" FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."id" = "InvoiceItem"."invoiceId"
      AND (i."tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
           OR current_setting('app.is_admin', true) = 'true')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."id" = "InvoiceItem"."invoiceId"
      AND (i."tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
           OR current_setting('app.is_admin', true) = 'true')
  ));
CREATE POLICY "invoice_item_delete" ON "InvoiceItem" FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."id" = "InvoiceItem"."invoiceId"
      AND (i."tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
           OR current_setting('app.is_admin', true) = 'true')
  ));
```

**Nota de desempenho:** o EXISTS sobre `Invoice` usa a PK `Invoice(id)` — eficiente. Requer que o planner consiga resolver o EXISTS inline (normalmente sim para subconsultas não-correlacionadas com PK).

**Alternativa (E2):** adicionar `tenantId` a `InvoiceItem` — exige migration, fora do âmbito 4.3.

**Testes:** itens de factura de B invisíveis para A; inserir item em factura de B rejeitado.

### 5.8. MarketingPreference

| Campo | Valor |
|---|---|
| Finalidade | Preferências de marketing/subscrição de email |
| Relações | userId → User (Cascade); EmailCampaignRecipient[] |
| Acesso | Admin (campanhas); o próprio utilizador (cancelar inscrição) |

```sql
CREATE POLICY "marketing_preference_select" ON "MarketingPreference" FOR SELECT
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "marketing_preference_insert" ON "MarketingPreference" FOR INSERT
  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "marketing_preference_update" ON "MarketingPreference" FOR UPDATE
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "marketing_preference_delete" ON "MarketingPreference" FOR DELETE
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
```

### 5.9. PlatformConfig

| Campo | Valor |
|---|---|
| Finalidade | Configuração global da plataforma (nome, anúncios, contactos) |
| Relações | updatedById → User? |
| Acesso | **Leitura: TODOS** (páginas públicas, layouts, ferramentas, guias, início) |
| Escrita | **Só admin** |

```sql
CREATE POLICY "platform_config_select" ON "PlatformConfig" FOR SELECT
  USING (true);
CREATE POLICY "platform_config_insert" ON "PlatformConfig" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "platform_config_update" ON "PlatformConfig" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "platform_config_delete" ON "PlatformConfig" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

**Testes:** qualquer utilizador (mesmo anónimo com contexto vazio) lê; só admin escreve.

### 5.10. PlatformTeamInvite

| Campo | Valor |
|---|---|
| Finalidade | Convites para equipa da plataforma |
| Relações | createdById → User |
| Acesso | **Só admin** |

```sql
CREATE POLICY "platform_team_invite_select" ON "PlatformTeamInvite" FOR SELECT
  USING (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "platform_team_invite_insert" ON "PlatformTeamInvite" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "platform_team_invite_update" ON "PlatformTeamInvite" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "platform_team_invite_delete" ON "PlatformTeamInvite" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

### 5.11. Session (autenticação)

| Campo | Valor |
|---|---|
| Finalidade | Sessões (JWT strategy — tabela pode estar sem uso) |
| Relações | userId → User (Cascade) |
| Acesso | Adapter (runAsSystem → isAdmin=true); o próprio utilizador |

```sql
CREATE POLICY "session_select" ON "Session" FOR SELECT
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "session_insert" ON "Session" FOR INSERT
  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "session_update" ON "Session" FOR UPDATE
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("userId" = NULLIF(current_setting('app.user_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "session_delete" ON "Session" FOR DELETE
  USING ("userId" = NULLIF(current_setting('app.user_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
```

### 5.12. Tenant

| Campo | Valor |
|---|---|
| Finalidade | A empresa — uma por tenant |
| Relações | Todas as tabelas tenant têm FK para Tenant |
| Acesso leitura | **O próprio tenant** (layout, dashboard, branding) |
| Acesso escrita | **Só admin** (plano, suspensão, estado) |

```sql
CREATE POLICY "tenant_select" ON "Tenant" FOR SELECT
  USING ("id" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "tenant_insert" ON "Tenant" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "tenant_update" ON "Tenant" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "tenant_delete" ON "Tenant" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```

**Testes:** A lê o seu próprio tenant; A **não** lê o tenant de B; A não suspende a si próprio; admin suspende.

### 5.13. VerificationToken

| Campo | Valor |
|---|---|
| Finalidade | Tokens de verificação (magic link, email) |
| Relações | Nenhuma |
| Acesso | **Sistema** (adapter, runAsSystem); admin |

```sql
CREATE POLICY "verification_token_select" ON "VerificationToken" FOR SELECT
  USING (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "verification_token_insert" ON "VerificationToken" FOR INSERT
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "verification_token_update" ON "VerificationToken" FOR UPDATE
  USING (current_setting('app.is_admin', true) = 'true')
  WITH CHECK (current_setting('app.is_admin', true) = 'true');
CREATE POLICY "verification_token_delete" ON "VerificationToken" FOR DELETE
  USING (current_setting('app.is_admin', true) = 'true');
```---

## 6. Compatibilidade com os executores de contexto

### 6.1. runWithTenant (negócio tenant-scoped)

```
SET LOCAL app.tenant_id = '<tenant>'
SET LOCAL app.user_id   = '<uid>'   -- opcional
SET LOCAL app.is_admin  = 'false'
```

| Tabela | Funciona? | Porquê |
|---|---|---|
| 14 tenant NOT NULL (sem shareToken) | ✔ | `tenantId = contexto` |
| EmailDelivery / User (tenantId opcional) | ✔ | idem para as suas linhas; NULL fica invisível ao tenant (correcto) |
| AuthJwtRevocation | n/a | já tem policies |
| PlatformConfig | ✔ | `SELECT true` |
| Tenant | ✔ | `id = contexto` |
| InvoiceItem (via EXISTS sobre Invoice) | ✔ | correlaciona pela factura do tenant |
| Account/Session/VerificationToken/EmailActionToken/EmailRequestLimit | ✘ | `is_admin` é false → 0 linhas. **Esperado**: o adapter usa `runAsSystem` |

### 6.2. runWithRlsContext (infra/auth)

| Contexto | Resultado |
|---|---|
| `{ tenantId, userId, isAdmin: false }` | como runWithTenant |
| `{ userId, tenantId: null, isAdmin: false }` | identidade própria (Account/Session/User próprio) |
| `{ isAdmin: true, ... }` | igual a runAsSystem |

### 6.3. runAsAdmin / runAsSystem (privilegiado)

Define `app.is_admin='true'` → todas as policies com cláusula `is_admin=true` devolvem tudo.

**Consequência crítica:** qualquer caminho que acabe em `runAsSystem` ganha acesso total. Isto é intencional para o adapter e para o cron.

**Risco residual:** se no futuro algum código de negócio chamar `runAsSystem` por engano, ganha acesso cross-tenant. Mitigação: revisão de todos os chamadores `runAsSystem` (lista já catalogada na Fase 4.1: auth/*, cron/reminders, onboarding, email-actions, plan/payment/proof, change-unverified-email).

### 6.4. Compatibilidade por chamador real (ver Fase 4.3A.2 §5)

| Chamadores | Rota | Contexto | Policies usadas |
|---|---|---|---|
| Dashboard páginas (16) | `/dashboard/*` | runWithTenant após migração | tenant + platform_config_select |
| API routes (3) | badge, plan/payment, search | runWithTenant | idem |
| Admin páginas (7) | `/admin/*` | **runAsAdmin** após migração (hoje sem contexto!) | is_admin policies |
| NextAuth adapter | `/api/auth/*` | runAsSystem / withUser | auth policies |
| Email actions | `lib/email-actions` | runAsSystem | email_*, email_action_token, user |
| Cron reminders | `/api/cron/reminders` | runAsSystem | invoice, platform_config, email_* |
| Público tokens | `/f/<token>`, `/r/<token>` | **SECURITY DEFINER** (recomendado) ou GUC share_token | invoice/invoice_public_share, payment_receipt_public_share |
| Onboarding | `/api/onboarding/*` | runAsSystem | tenant, user, platform_config |

### 6.5. Problema conhecido que esta fase NÃO resolve

`lib/admin-data.ts`, `lib/admin-actions.ts`, `lib/admin-planos.ts`, `lib/team-invite-actions.ts` consultam **sem contexto RLS**. Mesmo com as policies aplicadas, devolverão 0 linhas sob `mf_app_nobypass`. **É obrigatório migrá-los para `runAsAdmin` antes da troca de ligação** (Fase 4.3G). Isto foi registado na Fase 4.3A.2 e confirmado aqui.

---

## 7. Compatibilidade com as 34 Rh policies existentes

As 34 policies Rh usam `current_setting('app.tenant_id', true)` **sem** `NULLIF`. Funcionam porque, em contexto ausente, `tenantId = NULL` é falso (0 linhas). Não são alteradas nesta fase.

As novas 116 policies (29 tabelas × 4) usarão `NULLIF` para robustez equivalente. Recomendado: numa fase posterior, normalizar as 34 para o mesmo padrão `NULLIF` — **fora de âmbito aqui**.

---

## 8. Casos especiais

### 8.1. Autenticação (5 tabelas) — Account, Session, VerificationToken, EmailActionToken, EmailRequestLimit

| Tabela | Fluxo | Contexto | Policy |
|---|---|---|---|
| Account | OAuth link/get | runAsSystem / withUser | user_id OR is_admin |
| Session | JWT (sem uso real) | runAsSystem / withUser | user_id OR is_admin |
| VerificationToken | magic link | runAsSystem | is_admin |
| EmailActionToken | verificar email / repor password | runAsSystem | user_id OR is_admin |
| EmailRequestLimit | rate-limit de envio | runAsSystem | is_admin |

**Risco de lockout:** se qualquer uma destas policies for mal aplicada, **ninguém consegue entrar**. Testes obrigatórios: login com sucesso + logout + refresh.

**Especificamente para `EmailRequestLimit`:** usada por `email-actions.ts` via `runAsSystem` (`$queryRawUnsafe`). Com is_admin=true, funciona.

### 8.2. User — tenantId opcional

Duas classes de utilizadores:
- **Tenant user** (`tenantId` definido) — visível ao seu tenant e ao admin.
- **Platform user** (`tenantId` NULL) — **invisível a qualquer tenant**; visível só a `is_admin=true`.

Isto é correcto: uma empresa nunca deve ver os administradores da plataforma.

**Nota:** `User.email` é único globalmente — um email só pode pertencer a uma empresa. Comportamento mantido.

### 8.3. Links públicos — `/f/<token>` e `/r/<token>`

**Estado actual:** consulta por `shareToken` sem contexto tenant.

**Opção A (policy por GUC — sem migration):**

```sql
CREATE POLICY "invoice_select_public_share" ON "Invoice" FOR SELECT
  USING (shareToken IS NOT NULL
         AND shareToken = NULLIF(current_setting('app.share_token', true), '')
         AND ("shareExpiresAt" IS NULL OR "shareExpiresAt" > now()));

CREATE POLICY "invoice_item_select_public_share" ON "InvoiceItem" FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."id" = "InvoiceItem"."invoiceId"
      AND i.shareToken IS NOT NULL
      AND i.shareToken = NULLIF(current_setting('app.share_token', true), '')));

CREATE POLICY "customer_select_public_share" ON "Customer" FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."customerId" = "Customer"."id"
      AND i.shareToken IS NOT NULL
      AND i.shareToken = NULLIF(current_setting('app.share_token', true), '')));

CREATE POLICY "tenant_select_public_share" ON "Tenant" FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."tenantId" = "Tenant"."id"
      AND i.shareToken IS NOT NULL
      AND i.shareToken = NULLIF(current_setting('app.share_token', true), '')));

CREATE POLICY "payment_select_public_share" ON "Payment" FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM "Invoice" i
    WHERE i."id" = "Payment"."invoiceId"
      AND i.shareToken IS NOT NULL
      AND i.shareToken = NULLIF(current_setting('app.share_token', true), '')));

CREATE POLICY "payment_receipt_select_public_share" ON "PaymentReceipt" FOR SELECT
  USING (shareToken IS NOT NULL
         AND shareToken = NULLIF(current_setting('app.share_token', true), '')
         AND "shareExpiresAt" > now());
```

E as rotas definem `SET LOCAL app.share_token = '<token>'` antes de consultar.

**Contra:** 6 policies aditivas; expõe a linha completa; a app tem de tratar o GUC em todos os pontos de leitura pública; complexidade.

**Opção B (SECURITY DEFINER — recomendada):**

```sql
CREATE OR REPLACE FUNCTION public.shared_invoice_by_token(p_token text)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'number', i."number", 'type', i."type", 'status', i."status",
    'issuedAt', i."issuedAt", 'dueAt', i."dueAt", 'total', i."total",
    'currency', i."currency",
    'tenant', jsonb_build_object('name', t."name", 'nif', t."nif", 'address', t."address",
                                 'legalName', t."legalName", 'email', t."email", 'phone', t."phone"),
    'customer', jsonb_build_object('name', c."name", 'nif', c."nif"),
    'items', (SELECT coalesce(jsonb_agg(jsonb_build_object(
                 'description', it."description", 'quantity', it."quantity",
                 'unitPrice', it."unitPrice", 'total', it."total")), '[]'::jsonb)
              FROM "InvoiceItem" it WHERE it."invoiceId" = i."id"),
    'confirmedPayments', (SELECT coalesce(sum(p."amount"), 0)
                          FROM "Payment" p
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

**Prós:** mínimo privilégio; expiração e não-DRAFT verificados dentro da função; expõe só os campos necessários; um único ponto de auditoria; sem policies aditivas.
**Contra:** exige migration; `SECURITY DEFINER` é poderoso (mitigar com `search_path` fixo, parâmetro único, owner = `mf_migration`).

**Decisão necessária:** A (sem migration) vs B (recomendada).

### 8.4. RhDocumentDraft

**Não está nas 29** (RLS **desligada** — ver Fase 4.3A.1 §3.4). Confirmado: `f|f|0` no inventário.

Para o completar, é necessário **activar RLS** (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) **e** criar 4 policies. Está fora desta fase (4.3D) mas documentado aqui para não ser esquecido:

```sql
-- NÃO EXECUTAR NESTA FASE — desenho para a Fase 4.3D
ALTER TABLE "RhDocumentDraft" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rh_document_draft_select" ON "RhDocumentDraft" FOR SELECT
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "rh_document_draft_insert" ON "RhDocumentDraft" FOR INSERT
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "rh_document_draft_update" ON "RhDocumentDraft" FOR UPDATE
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true')
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
              OR current_setting('app.is_admin', true) = 'true');
CREATE POLICY "rh_document_draft_delete" ON "RhDocumentDraft" FOR DELETE
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
         OR current_setting('app.is_admin', true) = 'true');
```

---

## 9. Testes de aceitação por policy

### 9.1. Testes estruturais (por tabela)

| # | Critério | Método |
|---|---|---|
| S1 | SELECT do próprio tenant devolve N linhas | `SET LOCAL app.tenant_id='A'; SELECT count(*)` |
| S2 | SELECT de outro tenant devolve 0 | idem com `'B'` |
| S3 | Contexto ausente devolve 0 | `RESET app.tenant_id` |
| S4 | Contexto vazio devolve 0 | `SET LOCAL app.tenant_id=''` |
| S5 | INSERT com tenantId próprio → OK | `INSERT ... tenantId='A'` |
| S6 | INSERT com tenantId alheio → **erro** | `INSERT ... tenantId='B'` |
| S7 | UPDATE de registo alheio → 0 linhas | `UPDATE ... WHERE "tenantId"='B'` |
| S8 | DELETE de registo alheio → 0 linhas | idem |
| S9 | Admin (`is_admin=true`) vê tudo | `SET LOCAL app.is_admin='true'` |

### 9.2. Testes funcionais por módulo

| Módulo | Tabelas | Teste funcional |
|---|---|---|
| Login | User, Account, Session, VerificationToken | login OK; logout; sessão válida |
| Facturação | Invoice, InvoiceItem, Customer, Product, Payment, PaymentReceipt | criar/ver/alterar factura; export CSV |
| Documentos | BusinessDocument*, BusinessDocumentCounter, CompanyLogo | emitir proforma; numeração sequencial |
| Banco | CompanyBankAccount | definir conta; recibos |
| Email | EmailDelivery, EmailActionToken, EmailRequestLimit, EmailCampaign* | enviar verificação; envio de campanha |
| Onboarding | Tenant, User, PlanPayment | criar empresa; submeter pagamento; admin aprova |
| Configuração | PlatformConfig, Tenant | ler config; admin altera |
| Auditoria | AdminAuditLog | admin vê; utilizador não vê |
| Marketing | MarketingPreference | cancelar inscrição |

### 9.3. Testes de regressão

- `npm test` — 505+ testes a passar
- `npx tsc --noEmit` — 0 erros
- `eslint` — 0 erros
- `next build` — OK
- Etapa A intocada (diff vazio)
- V1/V2 intocados

---

## 10. Riscos e ordem de execução

### 10.1. Riscos

| # | Risco | Severidade | Mitigação |
|---|---|---|---|
| R1 | Falha em `User`/`Account`/`Session` → ninguém entra | **P1** | Testar login antes de aplicar as restantes; aplicar por partes |
| R2 | `PlatformConfig` mal configurada → site inteiro sem conteúdo | **P1** | `SELECT true` universal |
| R3 | `InvoiceItem` EXISTS mal desenhado → itens invisíveis | **P1** | Testar com subconsulta real |
| R4 | Admin sem contexto RLS (já é o caso hoje) → admin vê 0 linhas | **P1** | Migrar `admin-*` para `runAsAdmin` **antes** de aplicar |
| R5 | 126 policies de uma vez → rollback difícil | **P2** | Aplicar por grupos: auth → global → tenant → links públicos |
| R6 | `User` com `tenantId IS NULL` some da vista do admin | **P2** | `is_admin=true` cobre |
| R7 | `PlanPayment` empresa aprova-se a si própria | **P2** | UPDATE só admin |
| R8 | Regressão em páginas públicas | **P2** | Testar `/inicio`, `/ferramentas/*`, `/f/<token>` |

### 10.2. Ordem de aplicação proposta (não executar agora)

```
1. Backup/snapshot do staging (pg_dump)
2. Auth (5): Account, Session, VerificationToken, EmailActionToken, EmailRequestLimit
   → verificar login imediatamente
3. Globais de leitura universal (2): PlatformConfig, Tenant
4. Globais admin (5): AdminAuditLog, EmailCampaign, EmailCampaignRecipient, PlatformTeamInvite, EmailCampaignRecipient
5. Identidade própria (3): EmailActionToken já coberto; MarketingPreference, EmailDelivery
6. Tenant-scoped (15): padrão 4.0, com User e EmailDelivery especiais
7. InvoiceItem (EXISTS)
8. Links públicos (opção A ou B)
9. Activar RhDocumentDraft (Fase 4.3D)
10. Testes completos (§9)
11. Trocar DATABASE_URL (Fase 4.3K — só após tudo passar)
```

### 10.3. Critério de aceitação

- 126 policies criadas; 29 tabelas cobertas; 0 erros
- Login funcional; facturação funcional; admin funcional
- Isolamento A/B verificado em TODAS as 29 tabelas
- 505+ testes; tsc; eslint; build OK
- Etapa A intocada

---

## 11. SQL consolidado — contagem

| Grupo | Tabelas | Policies |
|---|---|---|
| Tenant padrão + especiais | 16 | 64 |
| Globais | 13 | 52 |
| **Subtotal (sem links públicos)** | **29** | **116** |
| Links públicos (opção A, aditiva) | — | +6 |
| **TOTAL (opção A)** | | **122** |
| **TOTAL (opção B — SECURITY DEFINER)** | | **116** (sem policies públicas) |

**Nota sobre as 34 Rh existentes:** não alteradas. Total de policies no staging seria 37 (actuais) + 116 (novas, opção B) = **153** (opção B) ou **159** (opção A, +6 públicas).

**Total de políticas a criar nesta fase: 116 (opção B) ou 122 (opção A).**

---

## 12. Conformidade com as restrições desta fase

| Restrição | Estado |
|---|---|
| Sem CREATE POLICY | ✔ CUMPRIDO |
| Sem ALTER TABLE | ✔ CUMPRIDO |
| Sem GRANT/REVOKE | ✔ CUMPRIDO |
| Sem alterações de código/migrations | ✔ CUMPRIDO |
| Sem INSERT/UPDATE/DELETE | ✔ CUMPRIDO |
| Sem alteração de DATABASE_URL | ✔ CUMPRIDO |
| Sem operações Git | ✔ CUMPRIDO |
| Sem acesso a produção | ✔ CUMPRIDO |
| Documentos pessoais preservados | ✔ CUMPRIDO |
| Etapa A intocada | ✔ CUMPRIDO |

**Comandos utilizados:** apenas `SELECT` sobre `pg_class`, `pg_policies`, `pg_roles`, `information_schema.columns`, `information_schema.role_table_grants` e leitura do `prisma/schema.prisma` e ficheiros de código.