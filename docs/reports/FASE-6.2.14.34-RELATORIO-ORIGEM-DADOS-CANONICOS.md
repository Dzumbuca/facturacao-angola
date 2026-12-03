# FASE 6.2.14.34 — RELATÓRIO: ORIGEM DOS DADOS CANÓNICOS E CORREÇÃO DE VERIFICAÇÃO RSA

**Projeto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**HEAD de referência:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Supabase Preview:** `wzeidypqpcjicwndyvxi`  
**Supabase Production:** `dodoplzkmazdlrwqdmpp`  
**Fase anterior:** 6.2.14.33  
**Data:** 2026-12-03  
**Classificação:** A — APROVADO

---

## 1. ESTADO INICIAL DO GIT

- Branch: `feat/visual-identity-phase1`
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b`
- `git status --short`: 136 modificados, 90 eliminados, 248 não rastreados, 0 staged (alterações preexistentes, preservadas)
- Nenhum commit, push, merge, reset, clean ou stash executado nesta fase
- Produção completamente intocada

---

## 2. CAUSA RAIZ (ETAPA D)

### 2.1 Campo `customerName` não existe no modelo `Invoice`

A auditoria do `prisma/schema.prisma` confirmou:

| Modelo | Campo `customerName` | Campo `customerNif` | Relação `customer` |
|---|---|---|---|
| `Invoice` (linha 1131) | **Não existe** | **Não existe** | `Customer` @relation (obrigatório) |
| `InvoiceDraft` (linha 1327) | `String @default("")` | `String?` | Não tem relação |

O modelo `Invoice` apenas possui `customerId` (String) e a relação `customer Customer @relation(fields: [customerId], references: [id])`. Não há coluna `customerName` nem `customerNif` no modelo `Invoice`.

### 2.2 O código de verificação lia o campo inexistente

Em `src/lib/invoice-verify.ts`, a função `reconstructHash()` (linha 60) verifica:

```typescript
if (!invoice.number || !invoice.tenantId || !invoice.customerId || !invoice.customerName || !invoice.currency) {
  return null;
}
```

Como `customerName` não é uma coluna do modelo `Invoice`, `invoice.customerName` é sempre `undefined`, fazendo com que a reconstrução do hash falhe com `INCOMPLETE_DATA` para todas as facturas, independentemente de os dados do cliente existirem na relação `Customer`.

### 2.3 A emissão estava correta

Durante a emissão, `src/lib/invoice-service.ts` (linha 206) usa correctamente `customer.name` (da relação `Customer`) para gerar o hash:

```typescript
customerName: customer.name,
customerNif: customer.nif,
```

O hash foi, portanto, calculado correctamente no momento da emissão. O problema é exclusivamente no lado da verificação, que tentava ler um campo que nunca foi persistido no modelo `Invoice`.

---

## 3. CORREÇÃO APLICADA (ETAPA F)

O campo `customerName` na entrada de verificação foi alterado de `invoice.customerName` (coluna inexistente) para `invoice.customer?.name` (relação `Customer` carregada via `include: { customer: true }`). Idêntico para `customerNif`.

### 3.1 Ficheiros modificados

| Ficheiro | Linha | Alteração |
|---|---|---|
| `src/app/api/invoices/[id]/pdf/route.ts` | 35-36 | `invoice.customerName` → `invoice.customer?.name`; `invoice.customerNif` → `invoice.customer?.nif` |
| `src/app/api/invoices/generate-saft/route.ts` | 50-51 | `inv.customerName` → `inv.customer?.name`; `inv.customerNif` → `inv.customer?.nif` |
| `src/app/(dashboard)/invoices/page.tsx` | 32-33 | `invoice.customerName` → `invoice.customer?.name`; `invoice.customerNif` → `invoice.customer?.nif` |
| `src/app/(dashboard)/invoices/[id]/page.tsx` | 34-35 | `invoice.customerName` → `invoice.customer?.name`; `invoice.customerNif` → `invoice.customer?.nif` |

Todas as rotas já incluíam `include: { customer: true }` nas consultas Prisma, portanto `invoice.customer` está populado em todos os casos.

### 3.2 Por que a correção recupera facturas históricas

As 5 facturas E2E (FT 2026/0001–FT 2026/0005) foram emitidas com hash calculado usando `customer.name` da relação `Customer`. O registo `Customer` ainda existe na BD Preview (não foi eliminado). A correção faz a verificação ler `invoice.customer?.name`, que devolve o mesmo valor que `customer.name` usado na emissão. O hash reconstrói correctamente e confere com o valor persistido.

**Não foi necessária qualquer alteração de dados persistidos, migration ou `db push`.** A recuperação é feita exclusivamente através da correção de código.

---

## 4. VALIDAÇÃO REAL DAS CINCO FACTURAS (ETAPA H)

Executado no runtime Preview após deploy da correção. Endpoint temporário de diagnóstico criado, executado e posteriormente removido.

### 4.1 Resultado individual

| Factura | customerName | customerNif | Status | hashMatches | signatureValid | hashVersion |
|---|---|---|---|---|---|---|
| FT 2026/0001 | Cliente Teste Emissao E2E 1796292186213 | 0044640712 | VALID | true | true | 2 |
| FT 2026/0002 | Cliente Teste Emissao E2E 1796292186213 | 0044640712 | VALID | true | true | 2 |
| FT 2026/0003 | Cliente Teste Emissao E2E 1796292186213 | 0044640712 | VALID | true | true | 2 |
| FT 2026/0004 | Cliente Teste Emissao E2E 1796292186213 | 0044640712 | VALID | true | true | 2 |
| FT 2026/0005 | Cliente Teste Emissao E2E 1796292186213 | 0044640712 | VALID | true | true | 2 |

### 4.2 Análise do resultado

Todas as 5 facturas E2E passaram de `INCOMPLETE_DATA` (antes da correção) para `VALID` (após a correção). Isto confirma que:

1. Os hashes persistidos na BD foram calculados correctamente no momento da emissão
2. As assinaturas RSA persistidas são válidas
3. A ausência de `customerName` como coluna no modelo `Invoice` era a única causa de falha na verificação
4. A correção de código recupera a verificabilidade sem modificar dados persistidos

---

## 5. DECISÃO SOBRE FACTURAS HISTÓRICAS (ETAPA I)

**Decisão:** As 5 facturas E2E (FT 2026/0001–FT 2026/0005) são recuperáveis e verificáveis através da correção de código. Não são necessárias alterações à base de dados.

**Justificação:**
- O hash foi calculado correctamente na emissão usando `customer.name` da relação `Customer`
- O registo `Customer` ainda existe e não foi modificado
- A correção faz a verificação ler `invoice.customer?.name` em vez do campo inexistente `invoice.customerName`
- Todas as 5 facturas passam na verificação completa (hash + assinatura RSA)

**Não foi executada nenhuma operação de escrita** contra a base de dados. Nenhuma factura foi alterada, eliminada ou re-assinada.

---

## 6. TESTES DE REGRESSÃO (ETAPA G)

| Suíte de testes | Ficheiros | Aprovados | Falhados | Ignorados |
|---|---|---|---|---|
| `invoice-verify.test.ts` | 1 | 10 | 0 | 0 |
| `invoice-integrity-core.test.ts` | 1 | 28 | 0 | 0 |
| `crypto-verify.test.ts` | 1 | 29 | 0 | 0 |
| **Total** | **3** | **67** | **0** | **0** |

### 6.1 Validação estática

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Aprovado (sem erros) |
| ESLint (ficheiros alterados) | Aprovado (apenas erros pré-existentes de `no-explicit-any`, nenhum relacionado com a correção) |
| `npm run build` | Aprovado — 200 páginas estáticas geradas |

---

## 7. LIMITAÇÕES REMANESCENTES

1. **`PUBLIC_KEY` não configurada:** Nem no Preview nem na Produção. A chave pública é derivada em tempo de execução a partir de `PRIVATE_KEY`.
2. **Valor real da `PRIVATE_KEY` mascarado no Preview:** Não é acessível por meios read-only (Vercel `visibility: "secret"`).
3. **Business-documents não têm verificação RSA:** O modelo `BusinessDocument` não possui campos de hash/assinatura.
4. **Conformidade SAF-T Angola permanece como validação independente:** A verificação RSA não confere conformidade oficial AGT.

---

## 8. CONFIRMAÇÃO DE AUSENÇA DE ESCRITAS

Nenhuma operação de escrita foi executada contra qualquer base de dados durante esta fase. O endpoint temporário de diagnóstico executou apenas consultas de leitura (`prisma.invoice.findMany`). Nenhuma migration, `db push`, `db reset` ou operação de escrita foi executada. Nenhuma factura foi alterada, eliminada ou re-assinada.

---

## 9. CONFIRMAÇÃO DE PRODUCTION INTACTA

- Produção: completamente intocada. Nenhum `--prod`, nenhum deploy para produção, nenhuma alteração de variáveis de ambiente remotas.
- O endpoint temporário de diagnóstico foi implantado exclusivamente em Preview e removido após validação.
- Nenhum registo E2E foi eliminado ou modificado.

---

## 10. ESTADO FINAL DO GIT

- Branch: `feat/visual-identity-phase1` (inalterado)
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b` (inalterado)
- Endpoint temporário de diagnóstico: removido (não existe no working tree)
- Nenhum commit, push, merge, reset, clean ou stash executado

---

## 11. CONCLUSÃO E CLASSIFICAÇÃO

A causa raiz do `INCOMPLETE_DATA` nas 5 facturas E2E foi identificada e corrigida: o modelo `Invoice` não possui coluna `customerName` (apenas a relação `customer` para o modelo `Customer`). O código de verificação foi alterado para ler `invoice.customer?.name` da relação, em vez do campo inexistente `invoice.customerName`.

Todas as 5 facturas históricas (FT 2026/0001–FT 2026/0005) passaram de `INCOMPLETE_DATA` para `VALID`, com hash reconstruído confere e assinatura RSA válida. A recuperação foi feita exclusivamente através de correção de código, sem qualquer alteração de dados persistidos.

**Classificação: A — APROVADO.** A verificação RSA está totalmente funcional para todas as facturas E2E na Preview. A correção garante que novas facturas emitidas também sejam verificáveis, uma vez que a emissão já usava `customer.name` correctamente.

**Caminho do relatório:** `docs/reports/FASE-6.2.14.34-RELATORIO-ORIGEM-DADOS-CANONICOS.md`
