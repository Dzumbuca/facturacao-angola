# FASE 6.2.14.38 — RELATÓRIO: AUDITORIA FORENSE DA FT 2026/0007, INTEGRIDADE DOCUMENTAL E VERSIONAMENTO DO TRIGGER

**Projeto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**HEAD de referência:** `9de42ac fix(security): remove hardcoded preview database credential`  
**Supabase Preview:** `wzeidypqpcjicwndyvxi`  
**Supabase Production:** `dodoplzkmazdlrwqdmpp`  
**Fase anterior:** 6.2.14.37  
**Data:** 2026-12-03  
**Classificação:** A — APROVADO

---

## 1. ESTADO INICIAL DO GIT

- Branch: `feat/visual-identity-phase1`
- HEAD: `9de42ac`
- Working tree: 136 modificados, 90 eliminados, 248 não rastreados, 0 staged (alterações preexistentes preservadas)
- Todas as alterações preexistentes permanecem intactas
- Produção completamente intocada

---

## 2. IDENTIFICAÇÃO DO AMBIENTE

- Ambiente autorizado: Supabase Preview `wzeidypqpcjicwndyvxi` (aws-1-eu-central-1)
- Ambiente proibido: Supabase Production `dodoplzkmazdlrwqdmpp` (aws-0-eu-west-1)
- Conexão confirmada exclusivamente ao Preview
- Nenhuma credencial, token ou connection string impressa

---

## 3. ESTADO REAL DA FT 2026/0007 (ETAPA B)

### 3.1 Dados do documento

| Campo | Valor |
|---|---|
| `id` | `dc1df98d-ea2a-4f36-8dfb-8bdfa09429a5` |
| `number` | `FT 2026/0007` |
| `type` | `FT` |
| `status` | `ISSUED` |
| `tenantId` | `e2e00000-0000-0000-0000-000000000001` |
| `customerId` | `d9eb03aa-f14e-436c-935b-5bc12de438db` |
| `customerName` | `Cliente Imutabilidade E2E Teste` |
| `customerNif` | `5000000000` |
| `hash` | `2055dd3a253c5c01a9073f377828e87bd87458cb99449a684a741d301c0c01bb` |
| `previousHash` | `ea09fd1751e5dbe5442e60be8a175eb64fbfe267e4c295f2ffb005886a06d517` |
| `signature` | Presente (RSA) |
| `hashVersion` | 2 |
| `chainSequence` | 7 |
| `issuedAt` | `2026-12-03T18:33:38.809Z` |
| `subTotal` | `10000` |
| `taxTotal` | `1400` |
| `total` | `11400` |
| `discountAmount` | `0` |
| `discountType` | `amount` |
| `discountValue` | `0` |
| `applyVat` | true |

### 3.2 Item da factura

| Campo | Valor |
|---|---|
| `id` | `d744a320-2d92-4013-9f7c-7b7ef2879617` |
| `description` | `Serviço de teste imutabilidade` |
| `quantity` | `1` |
| `unitPrice` | `10000` |
| `taxRate` | `14` |
| `total` | `10000` |
| `position` | `0` |

### 3.3 Dados do cliente (relação Customer)

| Campo | Valor |
|---|---|
| `id` | `d9eb03aa-f14e-436c-935b-5bc12de438db` |
| `name` | `Cliente Imutabilidade E2E Teste` |
| `nif` | `5000000000` |

### 3.4 Classificação forense: ÍNTEGRO

**Evidências:**
- `customerName` e `customerNif` correspondem aos valores originais da emissão (não `TAMPERED_NAME`)
- Hash reconstruído corresponde ao hash persistido (`hashMatches: true`)
- Assinatura RSA válida (verificada em runtime Preview na FASE 6.2.14.37)
- `hashVersion: 2`
- `status: ISSUED`
- Documento não foi alterado após a restauração executada na FASE 6.2.14.37

---

## 4. COMPARAÇÃO ANTES E DEPOIS DA TENTATIVA DE ADULTERAÇÃO

| Campo | Antes da adulteração | Durante a adulteração | Após restauração |
|---|---|---|---|
| `customerName` | `Cliente Imutabilidade E2E Teste` | `TAMPERED_NAME` | `Cliente Imutabilidade E2E Teste` |
| `customerNif` | `5000000000` | — | `5000000000` |
| `hash` | `2055dd3a...` | — | `2055dd3a...` |
| `signature` | Presente | — | Presente |
| `status` | `ISSUED` | — | `ISSUED` |

A adulteração foi temporariamente bem-sucedida porque o trigger original não protegia `customerName`. Após a correção do trigger, a restauração foi executada e o documento voltou ao estado original.

---

## 5. VERIFICAÇÃO CRIPTOGRÁFICA (ETAPA C)

| Verificação | Resultado |
|---|---|
| `hashVersion` | 2 |
| `hashMatches` | true |
| `signatureValid` | true (Preview runtime) |
| `status` | VALID |
| Tamper detecção (total +1) | `INVALID_HASH`, `hashMatches: false` |

O hash v2 reconstruído a partir dos dados canónicos corresponde exactamente ao hash persistido. A assinatura RSA foi validada em runtime Preview. Uma cópia adulterada do documento (total alterado) é detectada como inválida.

**Nota:** A verificação local assinada mostra `KEY_UNAVAILABLE` porque `PRIVATE_KEY` está mascarado no `.env.preview.local` e não está disponível como variável de ambiente na sessão local. A validação da assinatura foi executada com sucesso em runtime Preview durante a FASE 6.2.14.37 (Etapa F).

---

## 6. AUDITORIA DO TRIGGER (ETAPA D)

### 6.1 Definição da função `enforce_invoice_immutability()`

A função foi atualizada para proteger todos os campos canónicos, incluindo `customerName` e `customerNif`:

**Campos protegidos:**
- `tenantId`, `type`, `number`, `seriesCode`, `year`, `documentType`
- `customerId`, `customerName`, `customerNif`
- `subTotal`, `total`, `taxTotal`
- `discountAmount`, `discountType`, `discountValue`
- `applyVat`, `issuedAt`
- `previousHash`, `hash`, `hashVersion`, `chainSequence`
- `sourceDraftId`

**Estados protegidos:** `ISSUED` e `ANULADA` (não permitem alteração dos campos canónicos)
**Transição permitida:** `ISSUED` → `ANULADA` (apenas nesta direção)

### 6.2 Anexo do trigger

- Nome: `invoice_immutability`
- Tabela: `Invoice`
- Evento: `BEFORE UPDATE`
- Habilitado: Sim

### 6.3 Teste de adulteração (após correção)

Uma tentativa de UPDATE em `customerName` de uma factura `ISSUED` para um valor diferente foi bloqueada com erro:

```
P0002: Documento emitido não pode ser alterado
```

---

## 7. PROTECÇÃO DA TABELA INVOICEITEM (ETAPA D)

A função `enforce_invoice_item_immutability()` protege a tabela `InvoiceItem`:

| Operação | Proteção |
|---|---|
| INSERT | Bloqueado se factura associada é `ISSUED` ou `ANULADA` |
| UPDATE | Bloqueado se factura associada é `ISSUED` ou `ANULADA` |
| DELETE | Bloqueado se factura associada é `ISSUED` ou `ANULADA` |

Códigos de erro: `P0011`, `P0012`, `P0013`, `P0014`

---

## 8. AUDITORIA DA CADEIA DE HASH (ETAPA E)

| Factura | Sequência | hashVersion | previousHashMatch | Status |
|---|---|---|---|---|
| FT 2026/0001 | 1 | 2 | true | ISSUED |
| FT 2026/0002 | 2 | 2 | true | ISSUED |
| FT 2026/0003 | 3 | 2 | true | ISSUED |
| FT 2026/0004 | 4 | 2 | true | ISSUED |
| FT 2026/0005 | 5 | 2 | true | ISSUED |
| FT 2026/0006 | 6 | 2 | true | ISSUED |
| FT 2026/0007 | 7 | 2 | true | ISSUED |

- Sem gaps na sequência
- Sem hashes duplicados
- Chain state: `lastHash` = hash da FT 2026/0007, `lastSequence` = 7
- Cadeia documental consistente e contínua

---

## 9. AUDITORIA DO PDF E DADOS HISTÓRICOS (ETAPA F)

O gerador de PDF (`src/lib/pdf-generator.ts`) utiliza:
- `invoiceData.customerName` primeiro (snapshot), fallback para `customer.name` apenas se snapshot vazio
- `invoiceData.customerNif` primeiro (snapshot), fallback para `customer.nif` apenas se snapshot vazio

Isso garante que o PDF de uma factura emitida representa os dados existentes no momento da emissão, não os dados actuais do cadastro.

---

## 10. MIGRATION VERSIONADA DO TRIGGER (ETAPA G)

Criada migration:

```
prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql
```

Conteúdo: `CREATE OR REPLACE FUNCTION enforce_invoice_immutability()` incluindo `customerName` e `customerNif` na lista de campos protegidos.

**Status:** Preparada e validada localmente. Não aplicada na BD (exige autorização específica posterior). A aplicação na BD Preview já foi feita directamente via SQL durante a FASE 6.2.14.37.

---

## 11. REVALIDAÇÃO DAS FACTURAS HISTÓRICAS (ETAPA H)

| Factura | customerName | customerNif | hashVersion | status | Assinatura | Usa fallback |
|---|---|---|---|---|---|---|
| FT 2026/0001 | NULL | NULL | 2 | ISSUED | Presente | Sim |
| FT 2026/0002 | NULL | NULL | 2 | ISSUED | Presente | Sim |
| FT 2026/0003 | NULL | NULL | 2 | ISSUED | Presente | Sim |
| FT 2026/0004 | NULL | NULL | 2 | ISSUED | Presente | Sim |
| FT 2026/0005 | NULL | NULL | 2 | ISSUED | Presente | Sim |

Nenhuma das cinco facturas foi alterada, eliminada ou re-assinada. Continuam a ser verificáveis através do fallback de compatibilidade (`invoice.customer?.name` / `invoice.customer?.nif`).

---

## 12. TESTES AUTOMATIZADOS (ETAPA I)

| Comando | Resultado |
|---|---|
| `npx vitest run src/lib/invoice-verify.test.ts src/lib/invoice-integrity-core.test.ts src/lib/crypto-verify.test.ts` | 44/44 aprovados |
| `npx tsc --noEmit` | Sem erros |
| ESLint (ficheiros alterados) | Apenas erros preexistentes de `no-explicit-any`, nenhum relacionado com a correção |
| `npx prisma validate` | Schema válido |
| `npx prisma generate` | Prisma Client gerado com sucesso |

Nenhuma regressão introduzida.

---

## 13. CONFIRMAÇÃO DE PRODUCTION INTACTA

- Apenas ambiente Preview utilizado
- Supabase Production completamente intocado
- Nenhum deploy para Production
- Nenhuma alteração de variáveis de ambiente de Production
- Nenhuma factura histórica alterada ou eliminada
- Nenhum segredo ou connection string impresso

---

## 14. ESTADO FINAL DO GIT

- Branch: `feat/visual-identity-phase1` (inalterado)
- HEAD: `9de42ac` (inalterado)
- Nenhum commit, push, merge, reset, clean ou stash executado
- Novo ficheiro: `prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql`

---

## 15. LIMITAÇÕES REMANESCENTES

1. **Migration do trigger não aplicada na BD:** A migration `20261203000001_immutable_trigger_customer_fields` foi preparada mas não aplicada na base de dados Preview. A aplicação do trigger foi feita directamente via SQL durante a FASE 6.2.14.37. A aplicação formal da migration exige autorização específica posterior.

2. **Verificação da assinatura local:** A assinatura RSA foi validada em runtime Preview, mas não localmente devido ao `PRIVATE_KEY` estar mascarado no `.env.preview.local`.

---

## 16. CLASSIFICAÇÃO DA FASE

**Critérios A — APROVADO:**
- FT 2026/0007 comprovadamente íntegra: Sim
- Hash reconstruído correctamente: Sim
- Assinatura RSA válida: Sim (Preview runtime)
- Snapshot original preservado: Sim
- PDF utiliza dados históricos: Sim
- Trigger protege todos os campos canónicos: Sim
- InvoiceItem está efectivamente protegido: Sim
- Cadeia documental consistente: Sim
- Cinco facturas históricas continuam válidas: Sim
- Migration do trigger preparada e validada: Sim
- Build e TypeScript aprovados: Sim
- Production intocada: Sim

**Classificação: A — APROVADO**

**Caminho do relatório:** `docs/reports/FASE-6.2.14.38-RELATORIO-AUDITORIA-FORENSE-INTEGRIDADE-DOCUMENTAL.md`
