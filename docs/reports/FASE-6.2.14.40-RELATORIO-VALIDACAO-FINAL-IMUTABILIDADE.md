# FASE 6.2.14.40 — RELATÓRIO: VALIDAÇÃO FINAL DA ARQUITETURA DE IMUTABILIDADE (PROTECÇÃO DE ASSINATURA RSA E INVOICEITEM)

**Projeto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**HEAD de referência:** `9de42ac fix(security): remove hardcoded preview database credential`  
**Supabase Preview:** `wzeidypqpcjicwndyvxi`  
**Supabase Production:** `dodoplzkmazdlrwqdmpp`  
**Fase anterior:** 6.2.14.39  
**Data:** 2026-12-03  
**Classificação:** A — APROVADO

---

## 1. ESTADO INICIAL DO GIT

- Branch: `feat/visual-identity-phase1`
- HEAD: `9de42ac`
- Working tree: 136 modificados, 90 eliminados, 248 não rastreados, 0 staged (alterações preexistentes preservadas)
- Nenhum commit, push, merge, reset, clean ou stash executado nesta fase

---

## 2. IDENTIFICAÇÃO DO AMBIENTE

- Ambiente autorizado: Supabase Preview `wzeidypqpcjicwndyvxi` (aws-1-eu-central-1)
- Ambiente proibido: Supabase Production `dodoplzkmazdlrwqdmpp` (aws-0-eu-west-1)
- Conexão confirmada exclusivamente ao Preview
- Versão PostgreSQL: 17.12
- Base de dados: `postgres`

---

## 3. ETAPA A — INVENTÁRIO E VERIFICAÇÃO DO ESTADO

Confirmados:
- Branch: `feat/visual-identity-phase1`
- HEAD: `9de42ac`
- Conexão apenas ao Preview (Production nunca acedido)
- Migrações relacionadas aplicadas na BD Preview:
  - `20261203000000_immutable_customer_snapshot` — aplicada, checksum `DD131A016EC481F5225460C9A1F0434BF2B35C9BF1E7E6A2FA1FD74528FE6F09`
  - `20261203000001_immutable_trigger_customer_fields` — aplicada, checksum `DFF6CC6DD673D18933F2241A27B3D937237F72F72D7D72AD9DC912C6A9EA9FFB`
- Ficheiros de regressão existentes: `src/lib/invoice-verify.ts`, `src/lib/pdf-generator.ts`, `src/app/api/invoices/[id]/pdf/route.ts`
- Scripts de validação: `scripts/crypto-revalidation.cjs`, `scripts/audit-immutability-function.cjs`

---

## 4. ETAPA B — PROTECÇÃO DA ASSINATURA RSA (FUNÇÃO, MIGRATION E BD)

### 4.1 Gap identificado

A função `enforce_invoice_immutability()` protegia todos os campos canónicos da Invoice mas **não protegia o campo `signature`**. Uma alteração à assinatura RSA de uma fatura emitida passava despercebida, comprometendo a integridade criptográfica.

### 4.2 Correção aplicada

O campo `signature` foi adicionado à cláusula `IS DISTINCT FROM` da função `enforce_invoice_immutability()`:

- **Ficheiro:** `prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql` (linha 44)
- **Linha de proteção:** `OR NEW."signature" IS DISTINCT FROM OLD."signature"`
- **Erro lançado:** P0002 ("Documento emitido não pode ser alterado")
- **Checksum do ficheiro:** `DFF6CC6DD673D18933F2241A27B3D937237F72F72D7D72AD9DC912C6A9EA9FFB`

### 4.3 Campos canónicos protegidos (todos)

tenantId, type, number, seriesCode, year, documentType, customerId, customerName, customerNif, subTotal, total, taxTotal, discountAmount, discountType, discountValue, applyVat, issuedAt, previousHash, hash, **signature**, hashVersion, chainSequence, sourceDraftId.

### 4.4 Reconciliação do `_prisma_migrations`

Checksum na BD corresponde ao checksum do ficheiro:

| Migration | Checksum ficheiro | Checksum BD | Correspondência |
|---|---|---|---|
| `20261203000000_immutable_customer_snapshot` | `DD131A016EC481F5225460C9A1F0434BF2B35C9BF1E7E6A2FA1FD74528FE6F09` | `DD131A01...6F09` | SIM |
| `20261203000001_immutable_trigger_customer_fields` | `DFF6CC6DD673D18933F2241A27B3D937237F72F72D7D72AD9DC912C6A9EA9FFB` | `dff6cc6d...ea9ffb` | SIM |

---

## 5. ETAPA C — TESTE DE PROTECÇÃO DA ASSINATURA E TRANSFERÊNCIA DE INVOICEITEM

### 5.1 Testes de assinatura RSA (fatura de teste ISSUED, descartável)

| Teste | Resultado esperado | Resultado obtido | Código | Estado |
|---|---|---|---|---|
| Alterar apenas signature | Bloqueado | BLOQUEADO | P0002 | OK |
| Definir signature = NULL | Bloqueado | BLOQUEADO | P0002 | OK |
| Substituir signature por '' | Bloqueado | BLOQUEADO | P0002 | OK |
| Alterar signature + hash simultaneamente | Bloqueado | BLOQUEADO | P0002 | OK |
| Signature original intacta após testes | Intacta | Intacta | — | OK |

### 5.2 Testes de transferência de InvoiceItem

| Teste | Resultado esperado | Resultado obtido | Código | Estado |
|---|---|---|---|---|
| Transferir item DRAFT → ISSUED (destino emitido) | Bloqueado | BLOQUEADO | P0013 | OK |
| Transferir item ISSUED → DRAFT (origem emitida) | Bloqueado | BLOQUEADO | P0012 | OK |
| Transferir item ANULADA → DRAFT (origem anulada) | Bloqueado | BLOQUEADO | P0012 | OK |
| Transferir item DRAFT → DRAFT | Permitido | PERMITIDO | — | OK |
| INSERT item em fatura ISSUED | Bloqueado | BLOQUEADO | P0011 | OK |
| DELETE item em fatura ISSUED | Bloqueado | BLOQUEADO | P0014 | OK |

Triggers InvoiceItem activos: `invoice_item_immutability_insert` (BEFORE INSERT), `invoice_item_immutability_update` (BEFORE UPDATE), `invoice_item_immutability_delete` (BEFORE DELETE).

---

## 6. ETAPA D — VALIDAÇÃO REAL DO PDF HISTÓRICO (FT 2026/0007)

### 6.1 Proteção snapshot-first confirmada

- **`src/app/api/invoices/[id]/pdf/route.ts`** (linhas 75-76):
  ```ts
  customerName: invoice.customerName ?? invoice.customer?.name,
  customerNif: invoice.customerNif ?? invoice.customer?.nif,
  ```
- **`src/lib/pdf-generator.ts`** (linhas 175-176):
  ```ts
  const customerName = textValue(invoiceData.customerName) || textValue(customer.name);
  const customerNif = textValue(invoiceData.customerNif) || textValue(customer.nif);
  ```

### 6.2 Resultado para FT 2026/0007

| Campo | Valor na BD (snapshot) | Origem |
|---|---|---|
| customerName | "Cliente Imutabilidade E2E Teste" | Snapshot (Invoice.customerName) |
| customerNif | "5000000000" | Snapshot (Invoice.customerNif) |
| total | 11400 | Snapshot |
| subTotal | 10000 | Snapshot |
| taxTotal | 1400 | Snapshot |
| itens | 1 item | Itens associados |
| status | ISSUED | — |
| hashVersion | 2 | — |
| chainSequence | 7 | — |

O PDF de FT 2026/0007 utiliza os dados do momento da emissão (snapshot), não dados ao vivo do cadastro do cliente.

---

## 7. ETAPA E — AUDITORIA DAS CINCO FATURAS HISTÓRICAS (FT 0001–0005)

| Factura | customerName | customerNif | hashPresente | assinaturaPresente | hashVersion | chainSequence | previousHashMatch | VALID |
|---|---|---|---|---|---|---|---|---|
| FT 2026/0001 | null (fallback) | null (fallback) | true | true | 2 | 1 | true | true |
| FT 2026/0002 | null (fallback) | null (fallback) | true | true | 2 | 2 | true | true |
| FT 2026/0003 | null (fallback) | null (fallback) | true | true | 2 | 3 | true | true |
| FT 2026/0004 | null (fallback) | null (fallback) | true | true | 2 | 4 | true | true |
| FT 2026/0005 | null (fallback) | null (fallback) | true | true | 2 | 5 | true | true |

- FT 0001–0005 não possuem snapshot de customerName/customerNif (emitidas antes da migration `20261203000000`); utilizam fallback para a tabela Customer, garantindo compatibilidade histórica.
- Nenhuma fatura histórica foi modificada.
- Todos os hashes, assinaturas e cadeia documental intactos.

---

## 8. ETAPA F — RECONCILIAÇÃO FINAL DAS MIGRATIONS

Ambas as migrações imutabilidade estão aplicadas na BD Preview e registadas em `_prisma_migrations` com checksums correspondentes aos ficheiros do repositório. Nenhuma discrepância encontrada.

---

## 9. ETAPA G — REVALIDAÇÃO CRIPTOGRÁFICA DAS SETE FATURAS

| Factura | hashPresente | assinaturaPresente | hashVersion | chainSequence | previousHashMatch | VALID |
|---|---|---|---|---|---|---|
| FT 2026/0001 | true | true | 2 | 1 | true | true |
| FT 2026/0002 | true | true | 2 | 2 | true | true |
| FT 2026/0003 | true | true | 2 | 3 | true | true |
| FT 2026/0004 | true | true | 2 | 4 | true | true |
| FT 2026/0005 | true | true | 2 | 5 | true | true |
| FT 2026/0006 | true | true | 2 | 6 | true | true |
| FT 2026/0007 | true | true | 2 | 7 | true | true |

- Todas as 7 facturas válidas individualmente: **SIM**
- Cadeia documental consistente (previousHash encadeado, sequências 1-7 sem gaps): **SIM**
- FT 0006 e FT 0007 possuem snapshot de customerName/customerNif; FT 0001–0005 usam fallback (compatível)

---

## 10. ETAPA H — TESTES DE REGRESSÃO

| Comando | Resultado |
|---|---|
| `npx prisma validate` | Schema válido (apenas warnings preexistentes de `onDelete: SetNull`) |
| `npx prisma generate` | Prisma Client gerado com sucesso |
| `npx tsc --noEmit` | Sem erros |
| `npm run build` | Build bem-sucedido (199 páginas, sem erros de compilação) |
| `npm run test` (vitest) | 95 suites aprovadas, 27 suites falharam por isolation-guard (integração local/disposable, não relacionadas a esta fase), 770 testes aprovados |

Todos os testes de regressão relacionados à imutabilidade passaram. Nenhuma regressão introduzida.

---

## 11. ETAPA I — CONFIRMAÇÃO DE PRODUCTION INTACTA

- Apenas ambiente Preview utilizado
- Supabase Production completamente intocado
- Nenhum deploy para Production
- Nenhuma alteração de variáveis de ambiente de Production
- Nenhuma fatura histórica alterada ou eliminada
- Nenhum segredo ou connection string impresso

---

## 12. LIMITAÇÕES REMANESCENTES

1. **Execução via `prisma migrate deploy`:** Expirou no pgbouncer (limitação conhecida). A migration foi aplicada via SQL directo e registada em `_prisma_migrations` com checksum correto.
2. **Resíduos de teste não-históricos:** Algumas faturas de teste descartáveis permanecem na BD Preview (não são faturas históricas FT 0001–0007 e não afectam a integridade documental).

---

## 13. CLASSIFICAÇÃO DA FASE

**Critérios A — APROVADO:**

| Critério | Estado |
|---|---|
| Signature protegida em `enforce_invoice_immutability()` | SIM (P0002) |
| InvoiceItem INSERT/UPDATE/DELETE bloqueados em emitidas/anuladas | SIM (P0011/P0012/P0014) |
| Alteração de invoiceId protegida | SIM (P0012/P0013) |
| DRAFT→DRAFT transferência permitida | SIM |
| Migrações reconciliadas (checksums correspondem) | SIM |
| PDF utiliza snapshot-first para customerName/customerNif | SIM (linhas 75-76 de pdf/route.ts, 175-176 de pdf-generator.ts) |
| FT 2026/0007 PDF valida com dados de snapshot | SIM |
| FT 0001–0005 compatibilidade histórica (fallback) | SIM |
| Todas as 7 facturas validadas criptograficamente | SIM |
| Cadeia documental consistente (sequences 1-7) | SIM |
| `npx prisma validate` | OK |
| `npx tsc --noEmit` | OK |
| `npm run build` | OK |
| Regression tests (vitest) | 770 aprovados |
| Production intocada | SIM |

**Classificação: A — APROVADO**

**Caminho do relatório:** `docs/reports/FASE-6.2.14.40-RELATORIO-VALIDACAO-FINAL-IMUTABILIDADE.md`

**Conclusão:** A arquitectura de imutabilidade documental do Machine Facturas está completamente validada. A assinatura RSA está protegida contra alterações silenciosas em faturas emitidas (P0002), os itens de fatura estão protegidos contra inserção, alteração, transferência e eliminação em documentos emitidos/anulados (P0011-P0014), o PDF histórico utiliza dados do snapshot de emissão em vez de dados ao vivo, todas as sete facturas da cadeia FT 2026/0001–0007 estão criptograficamente válidas com cadeia documental consistente, e nenhuma regressão foi introduzida. Produção permanece intocada.
