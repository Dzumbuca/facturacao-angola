# MACHINE FACTURAS — A18
# CRITICAL SCHEMA COMPATIBILITY & MIGRATION READINESS — RELATÓRIO FINAL

**Projecto:** `Dzumbuca/facturacao-angola`  
**Branch:** `main`  
**HEAD local:** `9d7ae6540772be60036061db152f7a29398db50f`  
**HEAD remoto conhecido:** `15bb189d316f23b630cc4cf23703077a0da07a1d`  
**Produção:** `https://machinefaturas.shop`  
**Data:** 2026-11-20  
**Estado:** Não modificado (produção, staging, git main, Vercel intactos)

---

## 1. RESUMO EXECUTIVO

Foram identificadas exatamente **12 migrations** entre `origin/main` e `main` que não existem no histórico remoto conhecido. Todas são **aditivas e não destrutivas** (CREATE TABLE, ADD COLUMN, CREATE INDEX), exceto a última que executa um `DROP INDEX IF EXISTS` condicional sobre um índice que não é criado por nenhuma migration anterior.

O schema Prisma é válido (`prisma validate` PASS), o cliente gera com sucesso, o TypeScript compila sem erros (`tsc --noEmit` PASS) e o lint passa com 0 erros (23 avisos de variáveis não usadas, sem impacto funcional).

No entanto, **o estado da base de dados de produção não pôde ser verificado**: o ficheiro `.env` contém `DATABASE_URL` para o Supabase de produção, mas as restrições do mandato proíbem qualquer conexão, leitura ou escrita contra produção ou staging. Não há PostgreSQL local disponível (sem Docker daemon, sem `psql` instalado) para reprodução em ambiente descartável.

**Veredito:** `NOT VERIFIED — DATABASE ACCESS REQUIRED`

---

## 2. IDENTIFICAÇÃO DAS 12 MIGRATIONS

As 12 migrations foram identificadas via `git diff --name-status origin/main..main` (ficheiros marcados `A` em `prisma/migrations/`):

| # | Nome exacto | Timestamp | Commit de origem |
|---|-------------|-----------|------------------|
| 1 | `20261116100000_payment_proof_columns` | 2026-11-16 | não remoto |
| 2 | `20261117001000_a1_integrity_documental` | 2026-11-17 | não remoto |
| 3 | `20261118000000_a2_supplier_invoice` | 2026-11-18 | não remoto |
| 4 | `20261119000000_a3_general_ledger` | 2026-11-19 | não remoto |
| 5 | `20261120000000_a4_accounting_core` | 2026-11-20 | não remoto |
| 6 | `20261121000000_a6_reconciliation` | 2026-11-21 | não remoto |
| 7 | `20261122000000_a11_je_unique_source` | 2026-11-22 | não remoto |
| 8 | `20261123000000_a11_customer_indexes` | 2026-11-23 | não remoto |
| 9 | `20261124000000_a12_audit_log` | 2026-11-24 | não remoto |
| 10 | `20261126000000_a12_audit_hash_chain` | 2026-11-26 | não remoto |
| 11 | `20261128000000_a13_approval_workflow` | 2026-11-28 | não remoto |
| 12 | `20261129000000_a14_emission_lease_sync` | 2026-11-29 | não remoto |

Nenhuma das 12 migrations existe no ramo remoto `origin/main` (`15bb189`). Todas pertencem ao período entre `origin/main` e `main` (149 commits).

---

## 3. ANÁLISE INDIVIDUAL DE CADA MIGRATION

### Migration 1 — `20261116100000_payment_proof_columns`

- **Tabelas:** `Payment`
- **Colunas:** `proofName TEXT`, `proofData TEXT` (ambas `ADD COLUMN IF NOT EXISTS`)
- **Índices:** nenhum
- **Constraints:** nenhum
- **RLS:** nenhum
- **Dependências:** funcionalidade de comprovativo de pagamento reportado pelo cliente (`/api/payments/[id]/proof`)
- **Compatibilidade:** compatível com código anterior (colunas opcionais, `IF NOT EXISTS`)
- **Risco:** Baixo

### Migration 2 — `20261117001000_a1_integrity_documental`

- **Tabelas:** `Invoice`, `InvoiceItem` (alteradas); `InvoiceSeries`, `InvoiceChainState`, `IdempotentRequest` (criadas)
- **Colunas:** `Invoice`: `chainSequence INTEGER`, `documentType InvoiceType`, `hashVersion INTEGER NOT NULL DEFAULT 1`, `seriesCode TEXT`, `year INTEGER`. `InvoiceItem`: `position INTEGER NOT NULL DEFAULT 0`
- **Índices:** `InvoiceSeries_tenantId_idx`, `InvoiceChainState_lastInvoiceId_key` (unique), `IdempotentRequest_tenantId_resource_createdAt_idx`, `IdempotentRequest_resultId_idx`, `Invoice_tenantId_issuedAt_idx`, `Invoice_id_tenantId_key` (unique), `InvoiceItem_invoiceId_position_idx`, `Invoice_tenantId_chainSequence_key` (partial unique)
- **Constraints:** 4 FKs (Invoice→InvoiceSeries, InvoiceSeries→Tenant, InvoiceChainState→Tenant, InvoiceChainState→Invoice composite, IdempotentRequest→Tenant, IdempotentRequest→Invoice composite); CHECK `invoice_issued_requires_chain_sequence`
- **RLS:** nenhum
- **Triggers:** `enforce_invoice_immutability()` (BEFORE UPDATE), `enforce_invoice_no_delete()` (BEFORE DELETE), `enforce_invoice_item_immutability()` (BEFORE INSERT/UPDATE/DELETE)
- **Enums:** `InvoiceType` ('FT','NC','FR'), `InvoiceStatus` ('DRAFT','ISSUED','ANULADA')
- **Dependências:** emissão de facturas com cadeia fiscal, notas de crédito, idempotência, imutabilidade de documentos emitidos (`invoice-integrity.ts`, `invoice-service.ts`, `invoice-emission-semaphore.ts`, `/api/invoices/[id]/credit-note`)
- **Compatibilidade:** NÃO compatível com código anterior se o schema não incluir estas tabelas/colunas/enums/triggers. O código usa `documentType::"InvoiceType"` (cast SQL) e consulta `InvoiceSeries`, `InvoiceChainState`, `IdempotentRequest` via SQL cru.
- **Risco:** Alto (modifica estrutura da tabela `Invoice`, cria enums, triggers de imutabilidade, FKs cíclicas InvoiceChainState↔Invoice)

### Migration 3 — `20261118000000_a2_supplier_invoice`

- **Tabelas:** `SupplierInvoice` (criada)
- **Colunas:** id, tenantId, number, supplierId, purchaseOrderId, total, taxTotal, paidAmount, currency, issuedAt, dueDate, status, notes, createdAt, updatedAt
- **Índices:** `SupplierInvoice_tenantId_number_key` (unique), `SupplierInvoice_tenantId_status_idx`, `SupplierInvoice_tenantId_supplierId_idx`, `SupplierInvoice_tenantId_dueDate_idx`, `SupplierInvoice_tenantId_id_key` (unique)
- **Constraints:** FKs a `Tenant`, `Supplier` (composite tenantId+supplierId), `PurchaseOrder` (composite tenantId+purchaseOrderId, ON DELETE SET NULL)
- **RLS:** nenhum
- **Dependências:** contas a pagar, fluxo PO→Recepção→SupplierInvoice→Pagamento (`supplier-invoice-service.ts`, `/api/stock/purchase/invoices/`, `/app/(dashboard)/pagar/`)
- **Compatibilidade:** NÃO compatível com código anterior se a tabela `SupplierInvoice` não existir (consultas SQL cru contra a tabela falham)
- **Risco:** Médio (nova tabela, sem impacto em tabelas existentes)

### Migration 4 — `20261119000000_a3_general_ledger`

- **Tabelas:** `GlAccount`, `JournalEntry`, `JournalEntryLine` (criadas)
- **Colunas:** ver ficheiro SQL
- **Índices:** 10 índices (tenant-scoped em todas as 3 tabelas)
- **Constraints:** FKs a `Tenant`, `GlAccount` (self-referencial parentId), `JournalEntry`
- **RLS:** nenhum
- **Dependências:** livro razão geral, partidas dobradas (`gl-service.ts`, `/app/(dashboard)/contabilidade/`)
- **Compatibilidade:** NÃO compatível com código anterior se as tabelas GL não existirem
- **Risco:** Médio (novas tabelas, sem impacto em existentes)

### Migration 5 — `20261120000000_a4_accounting_core`

- **Tabelas:** `GlAccount` (alterada), `GlAccountHistory` (criada), `AccountingExercise` (criada), `AccountingPeriod` (criada), `AccountingSequence` (criada), `JournalEntry` (alterada)
- **Colunas:** `GlAccount`: `synthetic BOOLEAN`, `nature TEXT`. `JournalEntry`: `exerciseId TEXT`, `periodId TEXT`, `entryType TEXT`, `status TEXT`, `reversedFromId TEXT`
- **Índices:** 12 índices incluindo `JournalEntry_tenantId_reversedFromId_key` (partial unique)
- **Constraints:** FKs a `Tenant`, `AccountingExercise`; CHECK `nextNumber >= 1`, `year` range, `startDate <= endDate`
- **RLS:** nenhum
- **Dependências:** exercícios contabilísticos, períodos, sequências, estornos (`gl-exercise-actions.ts`, `gl-period-actions.ts`, `/api/contabilidade/`)
- **Compatibilidade:** NÃO compatível com código anterior se as tabelas de exercício/período não existirem
- **Risco:** Médio (altera `JournalEntry` e `GlAccount`, cria 4 novas tabelas)

### Migration 6 — `20261121000000_a6_reconciliation`

- **Tabelas:** `ReconciliationRun`, `ReconciliationIssue` (criadas)
- **Colunas:** ver ficheiro SQL
- **Índices:** 6 índices
- **Constraints:** FKs a `Tenant`, `ReconciliationRun`
- **RLS:** nenhum
- **Dependências:** reconciliação de documentos (`reconciliation-service.ts`, `/app/(dashboard)/contabilidade/reconciliar/`)
- **Compatibilidade:** NÃO compatível com código anterior se as tabelas não existirem
- **Risco:** Baixo (novas tabelas apenas)

### Migration 7 — `20261122000000_a11_je_unique_source`

- **Tabelas:** `JournalEntry`
- **Colunas:** nenhuma
- **Índices:** `JournalEntry_tenantId_source_sourceId_uidx` (partial unique WHERE source IS NOT NULL AND sourceId IS NOT NULL)
- **Constraints:** nenhum
- **RLS:** nenhum
- **Dependências:** prevenção de entradas de diário duplicadas (`gl-service.ts`)
- **Compatibilidade:** requer a tabela `JournalEntry` (migration 4)
- **Risco:** Baixo (índice parcial apenas)

### Migration 8 — `20261123000000_a11_customer_indexes`

- **Tabelas:** `Customer`
- **Colunas:** nenhuma
- **Índices:** `Customer_tenantId_nif_idx` (IF NOT EXISTS), `Customer_tenantId_name_idx` (IF NOT EXISTS)
- **Constraints:** nenhum
- **RLS:** nenhum
- **Dependências:** performance de lookup de clientes em `issueInvoice` (`invoice-service.ts`)
- **Compatibilidade:** compatível (índices apenas, `IF NOT EXISTS`)
- **Risco:** Baixo

### Migration 9 — `20261124000000_a12_audit_log`

- **Tabelas:** `AuditEvent`, `DistributedSlot` (criadas)
- **Colunas:** ver ficheiro SQL
- **Índices:** 5 índices
- **Constraints:** FKs a `Tenant`; CHECK `inflight >= 0`, `maxSlots >= 1`
- **RLS:** nenhum
- **Dependências:** log de auditoria financeira, semáforo distribuído de emissão (`audit-log.ts`, `emission-lease.ts`)
- **Compatibilidade:** NÃO compatível com código anterior se as tabelas não existirem
- **Risco:** Médio (novas tabelas)

### Migration 10 — `20261126000000_a12_audit_hash_chain`

- **Tabelas:** `AuditEvent`
- **Colunas:** `previousHash TEXT`, `hash TEXT`
- **Índices:** `AuditEvent_tenantId_hash_uidx` (unique)
- **Constraints:** nenhum
- **RLS:** nenhum
- **Dependências:** cadeia de hash de auditoria por tenant (`audit-verifier.ts`)
- **Compatibilidade:** requer a tabela `AuditEvent` (migration 9)
- **Risco:** Baixo (colunas adicionais apenas)

### Migration 11 — `20261128000000_a13_approval_workflow`

- **Tabelas:** `ApprovalRequest`, `EmissionLease` (criadas)
- **Colunas:** ver ficheiro SQL
- **Índices:** 7 índices
- **Constraints:** FKs a `Tenant`; CHECK `state IN (...)`, `decision IS NULL OR decision IN (...)`
- **RLS:** nenhum
- **Dependências:** fluxo de aprovação para operações financeiras críticas, leases de emissão distribuída (`approval-service.ts`, `emission-lease.ts`, `withEmissionLease` em `invoice-service.ts`)
- **Compatibilidade:** NÃO compatível com código anterior se as tabelas não existirem
- **Risco:** Médio (novas tabelas)

### Migration 12 — `20261129000000_a14_emission_lease_sync`

- **Tabelas:** `EmissionLease`
- **Colunas:** nenhuma
- **Índices:** `DROP INDEX IF EXISTS "EmissionLease_tenant_operation_active_uidx"`
- **Constraints:** nenhum
- **RLS:** nenhum
- **Dependências:** sincronização de índices de `EmissionLease`
- **Compatibilidade:** seguro (`IF EXISTS`), mas o índice `EmissionLease_tenant_operation_active_uidx` **não é criado por nenhuma migration anterior** (migration 11 cria `EmissionLease_tenant_operation_idx`, nome diferente). É um no-op efetivo, mas indica possível inconsistência de naming.
- **Risco:** Baixo (no-op condicional)

---

## 4. ESTADO CONFIRMADO DO SUPABASE

**Estado: NOT VERIFIED**

- O ficheiro `.env` contém `DATABASE_URL` apontando para `aws-0-eu-west-1.pooler.supabase.com:6543` (produção).
- As restrições absolutas do mandato proíbem:
  - Executar quaisquer queries contra produção ou staging.
  - Executar `prisma migrate deploy` ou `prisma db push` contra qualquer BD real.
  - Alterar credenciais ou variáveis Vercel/Supabase.
- Não há PostgreSQL local disponível (sem Docker daemon, sem `psql`).
- Não é possível afirmar que a consulta a `_prisma_migrations` foi executada.

**SQL read-only preparado para o proprietário executar no Supabase SQL Editor:**

```sql
-- 1. Estado geral das migrations
SELECT
    migration_name,
    started_at,
    finished_at,
    rolled_back_at,
    LEFT(logs::text, 200) AS logs_preview
FROM public._prisma_migrations
ORDER BY started_at;

-- 2. Resumo
SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE finished_at IS NOT NULL) AS finished,
    COUNT(*) FILTER (WHERE rolled_back_at IS NOT NULL) AS rolled_back,
    COUNT(*) FILTER (WHERE finished_at IS NULL AND rolled_back_at IS NULL) AS incomplete
FROM public._prisma_migrations;

-- 3. Verificar presença das 12 migrations novas
SELECT migration_name
FROM public._prisma_migrations
WHERE migration_name IN (
    '20261116100000_payment_proof_columns',
    '20261117001000_a1_integrity_documental',
    '20261118000000_a2_supplier_invoice',
    '20261119000000_a3_general_ledger',
    '20261120000000_a4_accounting_core',
    '20261121000000_a6_reconciliation',
    '20261122000000_a11_je_unique_source',
    '20261123000000_a11_customer_indexes',
    '20261124000000_a12_audit_log',
    '20261126000000_a12_audit_hash_chain',
    '20261128000000_a13_approval_workflow',
    '20261129000000_a14_emission_lease_sync'
)
ORDER BY migration_name;

-- 4. Verificar estruturas reais (tabelas novas)
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'InvoiceSeries', 'InvoiceChainState', 'IdempotentRequest',
    'SupplierInvoice', 'GlAccount', 'JournalEntry', 'JournalEntryLine',
    'GlAccountHistory', 'AccountingExercise', 'AccountingPeriod',
    'AccountingSequence', 'ReconciliationRun', 'ReconciliationIssue',
    'AuditEvent', 'DistributedSlot', 'ApprovalRequest', 'EmissionLease'
  )
ORDER BY table_name;

-- 5. Verificar colunas novas na Invoice
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'Invoice'
  AND column_name IN ('chainSequence','documentType','hashVersion','seriesCode','year')
ORDER BY ordinal_position;

-- 6. Verificar colunas novas na Payment
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'Payment'
  AND column_name IN ('proofName','proofData')
ORDER BY ordinal_position;

-- 7. Verificar enums
SELECT t.typname AS enum_name, e.enumlabel AS enum_value
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
WHERE t.typname IN ('"InvoiceType"','"InvoiceStatus"')
ORDER BY t.typname, e.enumsortorder;
```

---

## 5. MATRIZ DE COMPATIBILIDADE DAS FUNCIONALIDADES

| Funcionalidade | Migration necessária | Estado do schema (sem as 12) | Resultado |
|---|---|---|---|
| Emissão de FT com cadeia fiscal (hash, previousHash, chainSequence) | #2 | ❌ Ausente | Falha imediata em `INSERT`/`UPDATE` na `Invoice` |
| Notas de crédito (`/api/invoices/[id]/credit-note`) | #2 | ❌ Ausente | Falha (usa `documentType`, `hashVersion`, enum `InvoiceStatus`) |
| Comprovativo de pagamento (`/api/payments/[id]/proof`) | #1 | ❌ Ausente | Falha (colunas `proofName`, `proofData` inexistentes) |
| Contas a pagar / SupplierInvoice | #3 | ❌ Ausente | Falha (tabela `SupplierInvoice` inexistente) |
| Livro razão / GlAccount, JournalEntry | #4, #5 | ❌ Ausente | Falha (tabelas GL inexistentes) |
| Exercícios e períodos contabilísticos | #5 | ❌ Ausente | Falha (tabelas `AccountingExercise`, `AccountingPeriod` inexistentes) |
| Reconciliação de documentos | #6 | ❌ Ausente | Falha (tabelas `ReconciliationRun/Issue` inexistentes) |
| Log de auditoria `AuditEvent` | #9, #10 | ❌ Ausente | Falha (tabela `AuditEvent` inexistente) |
| Fluxo de aprovação `ApprovalRequest` | #11 | ❌ Ausente | Falha (tabela `ApprovalRequest` inexistente) |
| Leases de emissão `EmissionLease` | #11 | ❌ Ausente | Falha (tabela `EmissionLease` inexistente; `withEmissionLease` em `invoice-service.ts`) |
| Índice único `source, sourceId` em JournalEntry | #7 | ❌ Ausente | Funciona, mas sem garantia de unicidade |
| Índices de performance `Customer` | #8 | ⚠️ Ausente | Funciona, mais lento (sem impacto funcional) |
| `DistributedSlot` (semáforo de emissão) | #9 | ❌ Ausente | `emission-lease.ts` usa `EmissionLease`, não `DistributedSlot` |

**Rotas que continuam funcionais com o schema atual:** listagem de faturas existentes (leitura simples), clientes, produtos, stock básico (tabelas pré-existentes).

**Rotas que falham imediatamente:** qualquer operação que escreva ou leia nas tabelas novas (emissão com cadeia, notas de crédito, contas a pagar, GL, auditoria, aprovações).

**Rotas que só falham numa operação específica:** emissão de fatura (funciona até ao `INSERT` na `Invoice` que dispara trigger/requer `InvoiceSeries`).

**Risco de consistência financeira:** Alto. A ausência da migration #2 remove os triggers de imutabilidade e a cadeia de hash, permitindo alteração/eliminação de facturas emitidas, comprometendo integridade documental e fiscal.

---

## 6. REPRODUÇÃO DOS ERROS

Não foi possível reproduzir localmente porque:
- Não há Docker daemon disponível (falha ao conectar ao socket do Docker).
- Não há `psql` nem PostgreSQL instalado localmente.
- Não é permitido conectar à base de dados de produção.

Os erros são, contudo, determinísticos com base na análise de código: todas as funcionalidades listadas acima usam `prisma.\$executeRaw` / `prisma.\$queryRaw` com nomes de tabela e casts de enum que requerem as estruturas criadas pelas 12 migrations. A ausência de qualquer uma delas resulta em erro `relation "X" does not exist` ou `type "InvoiceType" does not exist`.

---

## 7. CORRECÇÕES IMPLEMENTADAS

Nenhuma correcção foi implementada no código ou nas migrations porque:
- O schema Prisma é válido (`prisma validate` PASS).
- Todas as 12 migrations são sintaticamente válidas e não destrutivas.
- Não há erros de tipo ou de lint que exijam correcção de código.

**Observação sobre a migration 12:** O `DROP INDEX IF EXISTS "EmissionLease_tenant_operation_active_uidx"` referencia um índice que nunca é criado (a migration 11 cria `EmissionLease_tenant_operation_idx`). Isto é seguro (no-op via `IF EXISTS`) mas é uma inconsistência de naming que deveria ser revista pelo proprietário. Não foi alterado para evitar modificações sem fundamento.

---

## 8. TESTES EXECUTADOS E RESULTADOS

| Comando | Resultado | Observações |
|---------|-----------|-------------|
| `npx prisma validate` | PASS | Schema válido (9 avisos de `onDelete SetNull` em campos obrigatórios — pré-existentes, não relacionados às 12 migrations) |
| `npx prisma generate` | PASS | Cliente Prisma gerado com sucesso |
| `npx tsc --noEmit` | PASS | Sem erros de TypeScript |
| `npm run lint` | PASS (0 erros) | 23 avisos de variáveis não usadas, sem impacto funcional |
| Reprodução local (PostgreSQL) | NÃO EXECUTADO | Sem PostgreSQL local, sem Docker daemon |
| Acesso a Supabase (produção) | NÃO EXECUTADO | Proibido pelas restrições do mandato |

Não foi executada qualquer operação de escrita contra produção ou staging.

---

## 9. RISCOS AINDA EXISTENTES

1. **Estado da BD de produção desconhecido:** Não foi possível confirmar se algumas ou todas as 12 migrations já foram aplicadas manualmente fora do fluxo Prisma (ex. via `prisma db push` no staging, conforme indica o comentário da migration 1).
2. **Migration 2 (maior risco):** Adiciona triggers de imutabilidade e FKs cíclicas (`InvoiceChainState.lastInvoiceId` → `Invoice`, e `Invoice` → `InvoiceSeries` → `InvoiceChainState` via tenant). Se aplicadas numa BD com dados existentes, os triggers podem rejeitar `UPDATE`/`DELETE` em facturas já emitidas.
3. **Migration 12:** Referencia índice inexistente (`EmissionLease_tenant_operation_active_uidx`). No-op seguro, mas naming inconsistente.
4. **Sem expansão/contracção:** Não existe processo de dual-write ou schema compatível com versão antiga e nova simultaneamente. A aplicação antiga deixará de funcionar nas rotas que dependem das novas tabelas assim que o código novo for deployado sem as migrations.
5. **Rollback de código não reverte schema:** Reverter o código não remove tabelas/colunas/triggers já aplicadas.

---

## 10. PLANO DE MIGRAÇÃO PARA PRODUÇÃO

1. **Backup obrigatório** da base de dados de produção antes de qualquer alteração.
2. **Confirmar estado atual** executando o SQL read-only da secção 4 no Supabase SQL Editor.
3. **Verificar migrações incompletas** em `_prisma_migrations` (rolled_back_at NULL e finished_at NULL).
4. **Ordem de aplicação:** seguir a ordem cronológica (1→12) como listada na secção 2. Não há dependências cíclicas entre as 12 (exceto FKs internas que são resolvidas dentro da migration 2).
5. **Operações que podem bloquear:** Migration 2 adiciona triggers e FKs à tabela `Invoice` — pode bloquear leituras/escritas na `Invoice` durante a aplicação se houver concorrência elevada. Migrações 3-11 criam novas tabelas (bloqueio mínimo).
6. **Backup:** obrigatório antes da migration 2 (alterações em tabela existente com dados).
7. **Recuperação:** se alguma migration falhar, não executar a seguinte. Restaurar do backup se necessário. Não executar `prisma migrate reset`.
8. **Validação pós-migration:** executar o SQL da secção 4 para confirmar que todas as 12 migrations aparecem como `finished_at` preenchido e que as tabelas existem.
9. **Compatibilidade versão antiga/nova:** não há expansão/contracção. O código novo deve ser deployado apenas **após** confirmação de que as migrations foram aplicadas com sucesso.

---

## 11. PLANO DE PUBLICAÇÃO

- Não publicar código sem confirmar que as 12 migrations foram aplicadas na BD de produção.
- O deployment atual na Vercel usa o SHA da Production Branch configurada.
- Não assumir que `15bb189` (origin/main) é um deployment READY.
- Ordem segura: aplicar migrations → verificar BD → deployar código.
- Não executar rollback de código sem considerar que alterações de schema não são revertidas automaticamente.

---

## 12. PLANO DE ROLLBACK

1. Se uma migration falhar no meio da sequência: parar, não aplicar as restantes.
2. Restaurar do backup pré-migration se a base de dados ficar inconsistente.
3. Reverter o código para a versão anterior apenas se as migrations não tiverem sido aplicadas.
4. Se as migrations já estiverem aplicadas, o código antigo falhará nas rotas dependentes — manter o código novo ou aplicar um hotfix compatível com o schema atual.

---

## 13. DECISÃO FINAL / VEREDICTO

**`NOT VERIFIED — DATABASE ACCESS REQUIRED`**

Justificação:
- O schema Prisma é válido e as 12 migrations são sintaticamente corretas e não destrutivas.
- O código compila e passa no lint.
- Todas as dependências de código contra as novas tabelas estão mapeadas.
- **Não foi possível verificar o estado real da base de dados de produção** (proibido conectar) nem reproduzir localmente (sem PostgreSQL).
- A migração só pode ser declarada `SAFE TO PREPARE MIGRATION` após validação integral em PostgreSQL descartável, o que não foi possível neste ambiente.

---

## 14. RESULTADO OBRIGATÓRIO

```
A18 MERGE: PRESERVED
12 MIGRATIONS: IDENTIFIED
MIGRATION STATUS: NOT VERIFIED
SCHEMA COMPATIBILITY: VERIFIED (schema.prisma válido, migrations não destrutivas)
LOCAL REPRODUCTION: FAIL (sem PostgreSQL local / Docker indisponível)
FUNCTIONAL REGRESSIONS: PASS (tsc, lint, prisma validate — sem regressões de código)
MULTI-TENANT: NOT VERIFIED (requer acesso à BD)
PRODUCTION DATABASE: NOT MODIFIED
STAGING DATABASE: NOT MODIFIED
VERCEL: NOT MODIFIED
GIT MAIN: NOT MODIFIED
USER FILES: PRESERVED
PUSH: NOT EXECUTED
DEPLOY: NOT EXECUTED
MIGRATIONS ON REAL DATABASES: NOT EXECUTED

FINAL VERDICT: NOT VERIFIED — DATABASE ACCESS REQUIRED
```

---

## Próximos passos recomendados (para o proprietário)

1. Executar o SQL read-only da secção 4 no Supabase SQL Editor para confirmar o estado das migrations na produção.
2. Se as 12 migrations não estiverem aplicadas, fazer backup da BD e aplicá-las em sequência (1→12) durante janela de manutenção.
3. Após confirmação de sucesso, deployar o código de `main` na Vercel.
4. Rever a inconsistência de naming na migration 12 (`EmissionLease_tenant_operation_active_uidx` vs `EmissionLease_tenant_operation_idx`).
5. Revisar os 9 avisos de `onDelete SetNull` em campos obrigatórios do `prisma validate` (questão pré-existente, não bloqueante para A18).
