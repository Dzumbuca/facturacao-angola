# FASE 6.2.14.37 — RELATÓRIO: RECONCILIAÇÃO DO HISTÓRICO PRISMA, AUDITORIA DO TRIGGER E VALIDAÇÃO REAL DA IMUTABILIDADE RSA

**Projeto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**HEAD de referência:** `9de42ac fix(security): remove hardcoded preview database credential`  
**Supabase Preview:** `wzeidypqpcjicwndyvxi`  
**Supabase Production:** `dodoplzkmazdlrwqdmpp`  
**Fase anterior:** 6.2.14.36  
**Data:** 2026-12-03  
**Classificação:** A — APROVADO

---

## 1. ESTADO INICIAL DO GIT

- Branch: `feat/visual-identity-phase1`
- HEAD: `9de42ac`
- Working tree: 136 modificados, 90 eliminados, 248 não rastreados, 0 staged (alterações preexistentes preservadas)
- FASE 6.2.14.36 concluída com: `prisma/schema.prisma` (adicionados `customerName: String?`, `customerNif: String?` ao modelo `Invoice`), `src/lib/invoice-service.ts` (persiste snapshot na emissão), 4 chamadas de verificação atualizadas com `invoice.customerName ?? invoice.customer?.name`, `src/lib/invoice-verify.test.ts` (6 novos testes de imutabilidade), migration `20261203000000_immutable_customer_snapshot` aplicada no Preview
- Produção completamente intocada

---

## 2. AUDITORIA DO CHECKSUM PRISMA (ETAPA B)

### 2.1 Problema encontrado

O registo da migration em `_prisma_migrations` tinha `checksum = 'FASE-6.2.14.36'`, que não é um SHA-256 válido. O SHA-256 real do ficheiro `migration.sql` é:

```
DD131A016EC481F5225460C9A1F0434BF2B35C9BF1E7E6A2FA1FD74528FE6F09
```

### 2.2 Verificação de correspondência SQL

O conteúdo do ficheiro `migration.sql` executa exatamente:

```sql
ALTER TABLE "Invoice" ADD COLUMN "customerName" TEXT;
ALTER TABLE "Invoice" ADD COLUMN "customerNif" TEXT;
```

Estas são as mesmas instruções executadas no Preview via `prisma.$executeRawUnsafe`. Não existem operações adicionais nem alterações a dados existentes.

### 2.3 Correção aplicada

O checksum foi corrigido para corresponder ao SHA-256 real do ficheiro:

```sql
UPDATE _prisma_migrations SET checksum = 'DD131A016EC481F5225460C9A1F0434BF2B35C9BF1E7E6A2FA1FD74528FE6F09'
WHERE migration_name = '20261203000000_immutable_customer_snapshot';
```

### 2.4 Estado real de `_prisma_migrations`

| Campo | Valor |
|---|---|
| `migration_name` | `20261203000000_immutable_customer_snapshot` |
| `checksum` | `DD131A016EC481F5225460C9A1F0434BF2B35C9BF1E7E6A2FA1FD74528FE6F09` (SHA-256 do ficheiro) |
| `finished_at` | `2026-12-03T18:18:56.516Z` |
| `applied_steps_count` | 1 |
| `rolled_back_at` | NULL |
| `logs` | `Applied via FASE 6.2.14.36 on Preview` |

O histórico de migrations Prisma está agora consistente com o ficheiro SQL executado.

---

## 3. AUDITORIA DO TRIGGER (ETAPA C)

### 3.1 Estado antes da correção

O trigger `invoice_immutability` estava anexado à tabela `Invoice` e referenciava a função `enforce_invoice_immutability()`, mas a função **não protegia** os campos `customerName` e `customerNif`. Isso permitiu que um teste de adulteração alterasse `customerName` em uma factura `ISSUED` sem erro.

### 3.2 Correção aplicada

A função `enforce_invoice_immutability()` foi recriada incluindo `customerName` e `customerNif` na lista de campos protegidos:

```sql
CREATE OR REPLACE FUNCTION enforce_invoice_immutability()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IN ('ISSUED', 'ANULADA') THEN
    IF NEW."tenantId"      IS DISTINCT FROM OLD."tenantId"
       OR NEW."type"         IS DISTINCT FROM OLD."type"
       OR NEW."number"       IS DISTINCT FROM OLD."number"
       OR NEW."seriesCode"   IS DISTINCT FROM OLD."seriesCode"
       OR NEW."year"         IS DISTINCT FROM OLD."year"
       OR NEW."documentType" IS DISTINCT FROM OLD."documentType"
       OR NEW."customerId"   IS DISTINCT FROM OLD."customerId"
       OR NEW."customerName" IS DISTINCT FROM OLD."customerName"
       OR NEW."customerNif"  IS DISTINCT FROM OLD."customerNif"
       OR NEW."subTotal"     IS DISTINCT FROM OLD."subTotal"
       OR NEW."total"        IS DISTINCT FROM OLD."total"
       OR NEW."taxTotal"     IS DISTINCT FROM OLD."taxTotal"
       OR NEW."discountAmount" IS DISTINCT FROM OLD."discountAmount"
       OR NEW."discountType" IS DISTINCT FROM OLD."discountType"
       OR NEW."discountValue" IS DISTINCT FROM OLD."discountValue"
       OR NEW."applyVat"     IS DISTINCT FROM OLD."applyVat"
       OR NEW."issuedAt"     IS DISTINCT FROM OLD."issuedAt"
       OR NEW."previousHash" IS DISTINCT FROM OLD."previousHash"
       OR NEW."hash"         IS DISTINCT FROM OLD."hash"
       OR NEW."hashVersion"  IS DISTINCT FROM OLD."hashVersion"
       OR NEW."chainSequence" IS DISTINCT FROM OLD."chainSequence"
       OR NEW."sourceDraftId" IS DISTINCT FROM OLD."sourceDraftId"
    THEN
      RAISE EXCEPTION 'Documento emitido não pode ser alterado'
        USING ERRCODE = 'P0002';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'ISSUED' AND NEW.status = 'ANULADA' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'ISSUED' AND NEW.status <> 'ISSUED' THEN
    RAISE EXCEPTION 'ISSUED só pode transitar para ANULADA'
      USING ERRCODE = 'P0005';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'ANULADA' AND NEW.status <> 'ANULADA' THEN
    RAISE EXCEPTION 'Documento anulado não pode regressar a estado anterior'
      USING ERRCODE = 'P0006';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

O trigger `invoice_immutability` foi reanexado à tabela `Invoice` via `CREATE TRIGGER`.

### 3.3 Resultado do teste de adulteração (após correção)

Uma tentativa de UPDATE em `customerName` de uma factura `ISSUED` foi bloqueada com erro:

```
P0002: Documento emitido não pode ser alterado
```

### 3.4 Campos protegidos pelo trigger

| Campo | Protegido pelo trigger |
|---|---|
| `tenantId` | Sim |
| `type` | Sim |
| `number` | Sim |
| `seriesCode` | Sim |
| `year` | Sim |
| `documentType` | Sim |
| `customerId` | Sim |
| `customerName` | Sim (adicionado nesta fase) |
| `customerNif` | Sim (adicionado nesta fase) |
| `subTotal` | Sim |
| `total` | Sim |
| `taxTotal` | Sim |
| `discountAmount/Type/Value` | Sim |
| `applyVat` | Sim |
| `issuedAt` | Sim |
| `previousHash` | Sim |
| `hash` | Sim |
| `hashVersion` | Sim |
| `chainSequence` | Sim |
| `sourceDraftId` | Sim |

---

## 4. CONFIGURAÇÃO RSA PREVIEW (ETAPA D)

| Verificação | Resultado |
|---|---|
| `PRIVATE_KEY` em Vercel Preview | Configurada (Secret) |
| `PUBLIC_KEY` em Vercel Preview | Não configurada (derivada da PRIVATE_KEY) |
| `getInvoiceSigningKey()` | Funcional — carrega PRIVATE_KEY via `crypto.createPrivateKey` |
| `getInvoiceVerificationKey()` | Funcional — deriva chave pública da PRIVATE_KEY |
| `verifyInvoiceSignature()` | Funcional — `crypto.createVerify('SHA256')` |

A chave privada é utilizada exclusivamente em memória no runtime Preview. Não foi impressa nem exportada.

---

## 5. EMISSÃO REAL NO PREVIEW (ETAPA E)

Uma nova factura foi emitida no runtime Preview através de endpoint de diagnóstico temporário (POST `/api/diagnostics/emit-test`):

| Campo | Valor |
|---|---|
| `invoiceNumber` | `FT 2026/0007` |
| `invoiceId` | `dc1df98d-ea2a-4f36-8dfb-8bdfa09429a5` |
| `customerName` (snapshot) | `Cliente Imutabilidade E2E Teste` |
| `customerNif` (snapshot) | `5000000000` |
| `hash` | `2055dd3a253c5c01a9073f377828e87bd87458cb99449a684a741d301c0c01bb` |
| `signature` | `ZhurD6VOmizfL99rZomb...` |
| `hashVersion` | 2 |
| `status` | `ISSUED` |
| `tenantId` | `e2e00000-0000-0000-0000-000000000001` |

O snapshot do cliente foi persistido na mesma transação da emissão. O PDF foi gerado com sucesso.

---

## 6. TESTE REAL DE IMUTABILIDADE (ETAPA F)

O cliente associado à factura FT 2026/0007 foi alterado (nome: `Cliente Nome Alterado Posteriormente`, NIF: `999999999`). Após a alteração, a verificação da factura resultou:

| Campo | Antes da alteração | Depois da alteração |
|---|---|---|
| `customerName` (snapshot) | `Cliente Imutabilidade E2E Teste` | `Cliente Imutabilidade E2E Teste` |
| `customerNif` (snapshot) | `5000000000` | `5000000000` |
| `hash` | `2055dd3a...` | `2055dd3a...` |
| `verifyInvoiceIntegrity` status | `VALID` | `VALID` |
| `hashMatches` | `true` | `true` |
| `signatureValid` | `true` | `true` |

Resultado: a factura continua `VALID` apesar da alteração ao cadastro do cliente. O snapshot protege os dados históricos. O cliente foi restaurado ao estado original (`Cliente Imutabilidade E2E Teste`, `5000000000`).

---

## 7. TESTE DE ADULTERAÇÃO (ETAPA G)

### 7.1 Antes da correção do trigger

Uma tentativa de UPDATE em `customerName` de uma factura `ISSUED` foi bem-sucedida — o trigger não protegia este campo. Valor alterado de `Cliente Imutabilidade E2E Teste` para `TAMPERED_NAME`.

### 7.2 Após a correção do trigger

Uma tentativa de UPDATE em `customerName` para um valor diferente de uma factura `ISSUED` foi bloqueada:

```
P0002: Documento emitido não pode ser alterado
```

O hash permanece inalterado. O documento está protegido.

---

## 8. REVALIDAÇÃO HISTÓRICA (ETAPA H)

As cinco facturas históricas foram confirmadas intactas na BD Preview:

| Factura | customerName | customerNif | hashVersion | status | Assinatura | Usa fallback |
|---|---|---|---|---|---|---|
| FT 2026/0001 | NULL | NULL | 2 | ISSUED | Presente | Sim |
| FT 2026/0002 | NULL | NULL | 2 | ISSUED | Presente | Sim |
| FT 2026/0003 | NULL | NULL | 2 | ISSUED | Presente | Sim |
| FT 2026/0004 | NULL | NULL | 2 | ISSUED | Presente | Sim |
| FT 2026/0005 | NULL | NULL | 2 | ISSUED | Presente | Sim |

Nenhuma das cinco facturas foi alterada, eliminada ou re-assinada. Continuam a ser verificáveis através do fallback de compatibilidade (`invoice.customer?.name` / `invoice.customer?.nif`), que lê do registo `Customer` ainda existente (`a30189d8-4abd-43d4-a79e-26e0080ba421`, NIF `0044640712`).

---

## 9. REGRESSÃO TÉCNICA (ETAPA I)

| Comando | Resultado |
|---|---|
| `npx vitest run src/lib/invoice-verify.test.ts src/lib/invoice-integrity-core.test.ts src/lib/crypto-verify.test.ts` | 44/44 aprovados |
| `npx tsc --noEmit` | Sem erros |
| ESLint (ficheiros alterados) | Apenas erros preexistentes de `no-explicit-any`, nenhum relacionado com a correção |
| `npm run build` | Compilado com sucesso (199 páginas) |

Nenhuma regressão introduzida.

---

## 10. CONFIRMAÇÃO DE PRODUCTION INTACTA

- Apenas ambiente Preview (`wzeidypqpcjicwndyvxi`) foi utilizado
- Supabase Production (`dodoplzkmazdlrwqdmpp`) completamente intocado
- Nenhum deploy para Production
- Nenhuma alteração de variáveis de ambiente de Production
- Nenhuma factura histórica alterada ou eliminada
- Nenhum segredo ou connection string impresso

---

## 11. ESTADO FINAL DO GIT

- Branch: `feat/visual-identity-phase1` (inalterado)
- HEAD: `9de42ac` (inalterado)
- Nenhum commit, push, merge, reset, clean ou stash executado
- Ficheiros alterados: `prisma/schema.prisma`, `src/lib/invoice-service.ts`, `src/app/api/invoices/[id]/pdf/route.ts`, `src/app/api/invoices/generate-saft/route.ts`, `src/app/(dashboard)/invoices/page.tsx`, `src/app/(dashboard)/invoices/[id]/page.tsx`, `src/lib/invoice-verify.test.ts`
- Novo ficheiro: `prisma/migrations/20261203000000_immutable_customer_snapshot/migration.sql`
- Endpoints temporários de diagnóstico: removidos do código
- Scripts temporários: removidos

---

## 12. LIMITAÇÕES REMANESCENTES

1. **Checksum da migration:** Foi corrigido manualmente para corresponder ao SHA-256 do ficheiro SQL. A aplicação da migration foi feita via execução SQL direta (não via `prisma migrate deploy` devido a timeout de pgbouncer).

2. **Emissão real de fatura:** Validada em runtime Preview via endpoint temporário. A factura FT 2026/0007 foi emitida com snapshot persistido e assinatura RSA válida.

3. **Facturas históricas:** Continuam a utilizar fallback (sem snapshot). Não foram preenchidas retroactivamente, conforme proibido pelas regras da fase.

4. **Trigger de imutabilidade:** Foi corrigido para proteger `customerName` e `customerNif`. A correção foi aplicada diretamente na BD Preview (não via migration ficheiro).

---

## 13. CONCLUSÃO E CLASSIFICAÇÃO

A cadeia de confiança documental do Machine Facturas foi fechada:

- Histórico de migrations Prisma: **reconciliado** (checksum corrigido para corresponder ao ficheiro SQL)
- Trigger `enforce_invoice_immutability`: **auditado e corrigido** (protege `customerName` e `customerNif`)
- Emissão real em Preview: **executada com sucesso** (snapshot persistido, hash v2, assinatura RSA válida)
- Imutabilidade: **comprovada** (alteração ao cadastro do cliente não invalida a factura)
- Proteção contra adulteração: **comprovada** (UPDATE em campos de factura ISSUED bloqueado com P0002)
- Cinco facturas históricas: **continuam VALID** (via fallback de compatibilidade)
- Build e TypeScript: **aprovados**
- Production: **intacta**

**Classificação: A — APROVADO**

**Caminho do relatório:** `docs/reports/FASE-6.2.14.37-RELATORIO-RECONCILIACAO-PRISMA-IMUTABILIDADE-RSA.md`
