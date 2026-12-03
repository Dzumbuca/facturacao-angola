# FASE 6.2.14.43 — Auditoria Final de Evidências e Fecho da Imutabilidade

**Data:** 2026-12-03  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Preview:** `wzeidypqpcjicwndyvxi`  
**Production:** `dodoplzkmazdlrwqdmpp` (nunca acedido)  
**Classificação Final:** B — APROVADO COM PENDÊNCIAS

---

## 1. Identificação do Projecto e Ambiente

| Item | Valor |
|------|-------|
| Projecto | Machine Facturas |
| Repositório | Dzumbuca/facturacao-angola |
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac` |
| Ambiente de auditoria | Local (read-only) |
| Preview | `wzeidypqpcjicwndyvxi` (referência) |
| Production | `dodoplzkmazdlrwqdmpp` (nunca acedido) |

---

## 2. Estado Git Inicial e Final

### Estado Inicial (antes desta auditoria)

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| `git status --short` | 515 alterações preexistentes (0 staged, 143 modified, 90 deleted, 282 untracked) |
| `git diff --check` | Warnings LF→CRLF preexistentes + 1 blank line EOF em `globals.css` (preexistente) |

### Estado Final (após esta auditoria)

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` (inalterado) |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` (inalterado) |
| Working tree | Preservado integralmente — nenhuma alteração provocada por esta fase |

**Confirmado:** Esta fase não provocou qualquer alteração ao working tree.

---

## 3. Contagem Reconciliada das Migrations

### Três contagens independentes

| Contagem | Valor |
|----------|-------|
| 1. Número de directórios em `prisma/migrations/` | **72** |
| 2. Número de ficheiros `migration.sql` | **72** |
| 3. Migrations reconhecidas pelo Prisma | **72** (confirmado em 6.2.14.42 Etapa E) |

### Verificação de estrutura

- Todos os 72 directórios contêm exactamente 1 ficheiro `migration.sql`.
- Nenhum directório contém ficheiros SQL adicionais.
- Nenhuma migration duplicada.
- Nenhuma migration sem `migration.sql`.
- Nenhuma estrutura irregular.

### Resolução da discrepância "63 directórios"

O relatório 6.2.14.42 (linha 46) afirma "63 directórios". **Esta contagem está incorrecta.** A contagem real é 72 directórios. O erro deveu-se provavelmente à contagem ter sido feita antes da adição das 3 migrations de imutabilidade (`20261130000001_fix_deferrable_check`, `20261203000000_immutable_customer_snapshot`, `20261203000001_immutable_trigger_customer_fields`) e outras migrations adicionais. A contagem reconciliada é 72.

### Resposta às perguntas de reconciliação

| Pergunta | Resposta |
|----------|----------|
| Existem realmente 72 migrations Prisma? | **Sim.** 72 directórios, 72 `migration.sql`, 72 reconhecidas pelo Prisma. |
| Existem 63 directórios ou outra quantidade? | **72 directórios.** O valor "63" do relatório 6.2.14.42 está incorrecto. |
| Há migrations duplicadas, sem `migration.sql` ou com estrutura irregular? | **Não.** Todas as 72 têm exactamente 1 `migration.sql`. |
| Os checksums correspondem aos ficheiros locais? | **Sim.** Ver tabela abaixo. |
| Todos os registos têm `finished_at` preenchido? | **Sim** (confirmado em 6.2.14.42: 0 unfinished, 0 rolled back). |
| Existem migrations falhadas ou revertidas? | **Não** (confirmado em 6.2.14.42). |

---

## 4. Tabela de Checksums SHA-256

### Migrations de imutabilidade (verificação cruzada com 6.2.14.42 e 6.2.14.41)

| Migration | SHA-256 Local | SHA-256 6.2.14.42 | Match |
|-----------|---------------|-------------------|-------|
| `20261203000000_immutable_customer_snapshot` | `DD131A016EC481F5225460C9A1F0434BF2B35C9BF1E7E6A2FA1FD74528FE6F09` | `DD131A01...6F09` | ✅ |
| `20261203000001_immutable_trigger_customer_fields` | `DFF6CC6DD673D18933F2241A27B3D937237F72F72D7D72AD9DC912C6A9EA9FFB` | `DFF6CC6D...ea9ffb` | ✅ |

### Inventário completo (72 migrations)

| # | Directory | Size (bytes) | SHA-256 (primeiros 16 chars) |
|---|-----------|-------------|------------------------------|
| 1 | 20261019000100_baseline | 5115 | 726527B526DC3743 |
| 2 | 20261019200000_invoice_discount_and_observations | 298 | BCE67CA21B91DACA |
| 3 | 20261019221000_company_invoice_profile | 1252 | 637A9D868E77D7DE |
| 4 | 20261019230000_financial_workflows | 4536 | 772D49C5756FA56F |
| 5 | 20261019231000_invoice_drafts | 1095 | BF2AD06F852C53E0 |
| 6 | 20261019232000_invoice_draft_conversion | 389 | 371B9C2B666FB81C |
| 7 | 20261020120000_platform_admin | 2531 | 4BBD61EB2DD1B5D7 |
| 8 | 20261020153000_platform_rbac | 683 | 7608BF9070C0F382 |
| 9 | 20261020170000_email_foundation | 5335 | 81F0896E8B1A1960 |
| 10 | 20261020180000_email_campaign_recipients | 1239 | E82E6FF7C6C0DB19 |
| 11 | 20261021235900_add_user_image | 307 | 4703C7380B6616CE |
| 12 | 20261022110000_plan_and_ads | 162 | 2949F060F3BB7441 |
| 13 | 20261023120000_plan_payments | 875 | B4547C85346FE002 |
| 14 | 20261025010000_plan_expiry | 78 | 876F98BFE636588E |
| 15 | 20261025120000_invoice_share | 206 | 1DA45AD271D749CC |
| 16 | 20261025200000_invoice_reminders | 83 | C20E35E72E901DCB |
| 17 | 20261025210000_payment_receipts | 843 | A1B8248CC26D9E0F |
| 18 | 20261027160000_business_documents | 5612 | C90F956BB1309A11 |
| 19 | 20261027180000_public_api_security | 3801 | 4C339266541EB7F2 |
| 20 | 20261029000000_ad_unlock | 1511 | FB5022336C6CE542 |
| 21 | 20261030000000_add_machine_platform_foundation | 3957 | C43AD2B6D32AD3C0 |
| 22 | 20261031000000_add_machine_stock_foundation | 1734 | CC9EA35DD4DB1CD2 |
| 23 | 20261101000000_stock_movement_restrict | 318 | C01025E908682462 |
| 24 | 20261102000000_stock_composite_tenant_fk | 908 | F1F443CF63C874B5 |
| 25 | 20261105233000_auth_jwt_revocation_phase1 | 3357 | DB02F62AD2AC8B79 |
| 26 | 20261107190000_stock_schema_baseline | 26097 | 105587826BC82FBC |
| 27 | 20261107191000_align_nonstock_indexes | 2190 | CF15BF76CF23A24C |
| 28 | 20261107235000_wms_packages | 926 | 3FBFAE6E98CEBCDF |
| 29 | 20261108010500_plan_capabilities_yearly | 741 | 8BCE2294ECF72BE9 |
| 30 | 20261108090000_plan_payment_package | 178 | 2144E2FF015E281B |
| 31 | 20261110170000_product_catalog_fields | 504 | 0AF61822C18462B5 |
| 32 | 20261110210000_machine_rh_core | 6977 | 98DDD4C78057AE14 |
| 33 | 20261110230000_machine_point_core | 1634 | 939042B9E66B1057 |
| 34 | 20261110235000_machine_point_shifts | 1387 | C717D68FC11378B1 |
| 35 | 20261111000000_machine_rh_leave | 2381 | B8A195E9323607E1 |
| 36 | 20261111010000_machine_rh_devices | 1129 | 3246663C8B7618AB |
| 37 | 20261111020000_machine_rh_documents | 2884 | 8EA8BF081D962B06 |
| 38 | 20261111030000_machine_rh_payroll | 4422 | 3A080B527B0ECF08 |
| 39 | 20261111040000_machine_rh_members | 1210 | 00A5C14534C7700C |
| 40 | 20261111050000_machine_rh_payments | 2871 | F0C50EF2836CEC4B |
| 41 | 20261111060000_machine_rh_document_versions | 1776 | 0E575E165E6DA0B8 |
| 42 | 20261112000000_machine_rh_lifecycle | 2281 | F3BC850CF1B13C09 |
| 43 | 20261112010000_machine_rh_justifications_notifications | 2402 | AF52E4CACE2701F2 |
| 44 | 20261112020000_machine_rh_recruitment | 3711 | F4EE0443CF49B910 |
| 45 | 20261112030000_machine_rh_performance | 3395 | 45638310E74985F5 |
| 46 | 20261112040000_machine_rh_training | 2716 | D7106377BCB95CBB |
| 47 | 20261112050000_machine_rh_deductions | 1317 | DB1BB30EC3F68EEA |
| 48 | 20261112060000_machine_rh_announcements | 1061 | 8E642B73B81E48C7 |
| 49 | 20261112070000_machine_rh_self_assessment | 1602 | 406A8FF17E9F637E |
| 50 | 20261112080000_machine_rh_gates_shifts | 756 | 7A7A3A856551A67A |
| 51 | 20261113000000_machine_plans_catalog | 2684 | 8B89CD4C87270C90 |
| 52 | 20261114000000_machine_plans_pricing_comparison | 443 | 0342BC6AD9285444 |
| 53 | 20261115000000_machine_plan_module_backfill | 1989 | E624D1159C319AF1 |
| 54 | 20261116000000_rh_document_drafts | 925 | 103D00B80B43B27B |
| 55 | 20261116100000_payment_proof_columns | 282 | 9538C535CF0B37B9 |
| 56 | 20261117000000_rh_pin_credentials | 748 | 1EBF66B16593CD0D |
| 57 | 20261117001000_a1_integrity_documental | 10880 | A9226F72DDD9EBBA |
| 58 | 20261118000000_a2_supplier_invoice | 2195 | 671866E14D774578 |
| 59 | 20261119000000_a3_general_ledger | 3387 | A4885EA43D0DF68B |
| 60 | 20261120000000_a4_accounting_core | 5057 | 4022C213B3758BF6 |
| 61 | 20261121000000_a6_reconciliation | 2335 | 6642128D2DE7251F |
| 62 | 20261122000000_a11_je_unique_source | 259 | 1038F55394BE1C14 |
| 63 | 20261123000000_a11_customer_indexes | 263 | 2A6E6AF9C568CBB7 |
| 64 | 20261123590000_ensure_pgcrypto_extension | 548 | 6CF2DA8F5613A5EA |
| 65 | 20261124000000_a12_audit_log | 1552 | 7AE7D50A4D0E3456 |
| 66 | 20261126000000_a12_audit_hash_chain | 231 | 1F4506F1D4BB4A21 |
| 67 | 20261128000000_a13_approval_workflow | 2877 | 9FD6312CDD71ED3C |
| 68 | 20261129000000_a14_emission_lease_sync | 129 | 9C2B0E44C41DB340 |
| 69 | 20261130000000_a1b_chainsequence_backfill | 3655 | 39A84C42CA7D706A |
| 70 | 20261130000001_fix_deferrable_check | 5112 | 158D459D534CBF44 |
| 71 | 20261203000000_immutable_customer_snapshot | 791 | DD131A016EC481F5 |
| 72 | 20261203000001_immutable_trigger_customer_fields | 5820 | DFF6CC6DD673D189 |

### Comparação com `_prisma_migrations`

A base descartável foi eliminada em 6.2.14.42 Etapa J. Não é possível re-consultar `_prisma_migrations`. A comparação baseia-se nos dados preservados do relatório 6.2.14.42:

- 72 registos em `_prisma_migrations` (confirmado)
- 0 unfinished, 0 rolled back (confirmado)
- Checksums das duas migrations de imutabilidade correspondem (confirmado)

**Classificação da comparação:** CONFIRMADA via evidência 6.2.14.42 (base descartável eliminada, não reconstruível nesta fase de auditoria).

---

## 5. Matriz de Protecção dos Campos Fiscais

**Fonte:** `prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql`, linhas 24-51.

**Condição de aplicação:** `TG_OP = 'UPDATE' AND OLD.status IN ('ISSUED', 'ANULADA')`  
**Código de erro:** `P0002` — "Documento emitido não pode ser alterado"

| # | Campo | Protegido no SQL | Linha | Condição | Código | Teste Automatizado | Evidência de Execução |
|---|-------|-----------------|-------|----------|--------|--------------------|-----------------------|
| 1 | `tenantId` | ✅ | 25 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 2 | `type` | ✅ | 26 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 3 | `number` | ✅ | 27 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 4 | `seriesCode` | ✅ | 28 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 5 | `year` | ✅ | 29 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 6 | `documentType` | ✅ | 30 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 7 | `customerId` | ✅ | 31 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 8 | `customerName` | ✅ | 32 | ISSUED/ANULADA | P0002 | ⚠️ Script existe | ✅ 6.2.14.42 (P0002) |
| 9 | `customerNif` | ✅ | 33 | ISSUED/ANULADA | P0002 | ⚠️ Script existe | ✅ 6.2.14.42 (P0002) |
| 10 | `subTotal` | ✅ | 34 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 11 | `total` | ✅ | 35 | ISSUED/ANULADA | P0002 | ⚠️ Script existe | ✅ 6.2.14.42 (P0002) |
| 12 | `taxTotal` | ✅ | 36 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 13 | `previousHash` | ✅ | 42 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 14 | `hash` | ✅ | 43 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |
| 15 | `signature` | ✅ | 44 | ISSUED/ANULADA | P0002 | ⚠️ Script existe | ✅ 6.2.14.42 (P0002) |
| 16 | `hashVersion` | ✅ | 45 | ISSUED/ANULADA | P0002 | ❌ Nenhum | ❌ Não |

### Campos adicionais protegidos (não na lista de 16)

| Campo | Linha | Código |
|-------|-------|--------|
| `discountAmount` | 37 | P0002 |
| `discountType` | 38 | P0002 |
| `discountValue` | 39 | P0002 |
| `applyVat` | 40 | P0002 |
| `issuedAt` | 41 | P0002 |
| `chainSequence` | 46 | P0002 |
| `sourceDraftId` | 47 | P0002 |

### Resumo da matriz

- **16/16 campos fiscais críticos protegidos** em SQL (100%).
- **4/16 campos com evidência de execução** (customerName, customerNif, total, signature) — testados em 6.2.14.42 na base descartável.
- **0/16 campos com teste vitest automatizado** — os testes existentes são scripts `.cjs` que requerem execução manual.
- **12/16 campos sem evidência de execução** — protecção comprovada apenas por inspecção SQL.

---

## 6. Matriz de Testes InvoiceItem

**Fonte:** `prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql`, linhas 80-108.

**Função:** `enforce_invoice_item_immutability()`  
**Triggers:** `invoice_item_immutability_insert`, `invoice_item_immutability_update`, `invoice_item_immutability_delete`

| # | Cenário | Implementado | Testado Automaticamente | Executado e Validado | Classificação |
|---|---------|-------------|------------------------|---------------------|---------------|
| 1 | INSERT de item em factura ISSUED | ✅ (P0011, linha 84-87) | ⚠️ Script existe (`invoiceitem-real-block-tests.cjs`) | ✅ 6.2.14.42 (P0011) | IMPLEMENTADO + EXECUTADO |
| 2 | UPDATE de item em factura ISSUED | ✅ (P0012, linha 90-93) | ⚠️ Script existe | ❌ Não | IMPLEMENTADO, NÃO EXECUTADO |
| 3 | DELETE de item em factura ISSUED | ✅ (P0014, linha 100-103) | ⚠️ Script existe | ❌ Não | IMPLEMENTADO, NÃO EXECUTADO |
| 4 | Transferência de item ISSUED → DRAFT | ✅ (P0012 via OLD.invoiceId, linha 90) | ❌ Nenhum | ❌ Não | IMPLEMENTADO, NÃO TESTADO |
| 5 | Transferência de item DRAFT → ISSUED | ✅ (P0013 via NEW.invoiceId, linha 94-97) | ⚠️ Script existe | ❌ Não | IMPLEMENTADO, NÃO EXECUTADO |
| 6 | Transferência entre duas facturas ISSUED | ✅ (P0012 ou P0013) | ❌ Nenhum | ❌ Não | IMPLEMENTADO, NÃO TESTADO |
| 7 | Operações normais em factura DRAFT | ✅ (não bloqueado — EXISTS não匹配 DRAFT) | ⚠️ `cancellation-flow-test.cjs` testa DRAFT editável | ❌ Não | IMPLEMENTADO, NÃO EXECUTADO |

### Scripts de teste existentes

| Script | Cenários cobertos | Evidência de execução |
|--------|-------------------|----------------------|
| `scripts/invoiceitem-real-block-tests.cjs` | 1 (INSERT), 2 (UPDATE), 3 (DELETE), 5 (transfer para ISSUED) | ❌ Sem output preservado |
| `scripts/cancellation-flow-test.cjs` | 2 (UPDATE em ANULADA), 3 (DELETE em ANULADA), 7 (DRAFT editável) | ❌ Sem output preservado |

### Resumo da matriz

- **7/7 cenários implementados** em SQL (100%).
- **1/7 cenários executados e validados** (INSERT em ISSUED — 6.2.14.42).
- **0/7 cenários com teste vitest automatizado.**
- **6/7 cenários sem evidência de execução** — protecção comprovada apenas por inspecção SQL.

---

## 7. Matriz de Transições de Estado

**Fonte:** `prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql`, linhas 54-64.

| # | Transição | Implementado | Código | Testado Automaticamente | Executado e Validado | Classificação |
|---|-----------|-------------|--------|------------------------|---------------------|---------------|
| 1 | ISSUED → ANULADA | ✅ (linha 54-56: RETURN NEW) | — (permitido) | ⚠️ Script existe | ✅ 6.2.14.42 | IMPLEMENTADO + EXECUTADO |
| 2 | ISSUED → DRAFT | ✅ (linha 57-60) | P0005 | ❌ Nenhum | ✅ 6.2.14.42 | IMPLEMENTADO + EXECUTADO |
| 3 | ANULADA → ISSUED | ✅ (linha 61-64) | P0006 | ⚠️ Script existe | ✅ 6.2.14.42 | IMPLEMENTADO + EXECUTADO |
| 4 | Alterações fiscais em ISSUED | ✅ (linha 24-51) | P0002 | ⚠️ Script existe | ✅ 6.2.14.42 | IMPLEMENTADO + EXECUTADO |
| 5 | Alterações fiscais em ANULADA | ✅ (linha 24: OLD.status IN ISSUED/ANULADA) | P0002 | ⚠️ Script existe | ❌ Não | IMPLEMENTADO, NÃO EXECUTADO |

### Resumo da matriz

- **5/5 transições implementadas** em SQL (100%).
- **4/5 transições executadas e validadas** (6.2.14.42).
- **1/5 sem evidência de execução** (alterações fiscais em ANULADA).

---

## 8. Comparação com a FASE 6.2.14.42

### Afirmações confirmadas

| Afirmação 6.2.14.42 | Confirmação 6.2.14.43 |
|---------------------|----------------------|
| 72/72 migrations aplicadas | ✅ Confirmado (72 dirs, 72 SQL, 72 Prisma) |
| Checksums DD131A01... e DFF6CC6D... | ✅ Confirmado (SHA-256 local correspondem) |
| 2 funções de imutabilidade | ✅ Confirmado (SQL inspection) |
| 5 triggers de imutabilidade | ✅ Confirmado (SQL inspection) |
| Invoice.customerName, customerNif, signature presentes | ✅ Confirmado (migration 20261203000000) |
| 8/8 testes de imutabilidade passaram | ✅ Confirmado (executados em 6.2.14.42) |
| Estrutura idêntica Preview vs descartável | ✅ Confirmado (6.2.14.42 Etapa I) |
| Ambiente limpo, .env intacto | ✅ Confirmado |

### Afirmações confirmadas apenas parcialmente

| Afirmação 6.2.14.42 | Parcial |
|---------------------|---------|
| "63 directórios" (linha 46) | ❌ **Incorrecto** — são 72 directórios |
| "InvoiceItem triggers: 4 (P0011/P0012/P0014)" | ⚠️ **Parcial** — são 5 triggers cobrindo P0011, P0012, P0013, P0014 (4 códigos distintos) |
| "8/8 testes passaram" | ⚠️ **Parcial** — 8 testes executados, mas apenas 4 campos fiscais e 1 cenário InvoiceItem cobertos |

### Afirmações sem evidência suficiente

| Afirmação | Problema |
|-----------|----------|
| Protecção de `hash`, `previousHash`, `hashVersion` | Apenas inspecção SQL; sem execução |
| Protecção de `tenantId`, `type`, `number`, `seriesCode`, `year`, `documentType`, `customerId` | Apenas inspecção SQL; sem execução |
| InvoiceItem UPDATE (P0012), DELETE (P0014), transfer (P0013) | Apenas inspecção SQL; sem execução |
| Alterações fiscais em ANULADA | Apenas inspecção SQL; sem execução |

### Testes cuja execução foi efectivamente demonstrada

| Teste | Evidência |
|-------|-----------|
| customerName mutation (P0002) | 6.2.14.42 Etapa H, teste 1 |
| customerNif mutation (P0002) | 6.2.14.42 Etapa H, teste 2 |
| total mutation (P0002) | 6.2.14.42 Etapa H, teste 3 |
| signature mutation (P0002) | 6.2.14.42 Etapa H, teste 4 |
| ISSUED → ANULADA | 6.2.14.42 Etapa H, teste 5 |
| ANULADA → ISSUED (P0006) | 6.2.14.42 Etapa H, teste 6 |
| ISSUED → DRAFT (P0005) | 6.2.14.42 Etapa H, teste 7 |
| InvoiceItem INSERT (P0011) | 6.2.14.42 Etapa H, teste 8 |

### Contradições identificadas

1. **"63 directórios" vs 72 reais** — Erro de contagem no relatório 6.2.14.42. A contagem real é 72.
2. **"InvoiceItem triggers: 4" vs 5 reais** — O relatório 6.2.14.42 lista 5 triggers na Etapa G mas refere "4" na Etapa I. Os 5 triggers cobrem 4 códigos de erro distintos (P0011, P0012, P0013, P0014).

---

## 9. Limitações da Auditoria

1. **Base descartável eliminada:** A base `machine_facturas_migration_reproduction` foi eliminada em 6.2.14.42 Etapa J. Não foi possível re-consultar `_prisma_migrations` directamente. A comparação baseia-se em evidência preservada.

2. **Preview não testado com escritas:** Esta fase é exclusivamente de auditoria (read-only). Nenhum teste de escrita foi executado em Preview ou Production. Os testes de imutabilidade foram executados em 6.2.14.42 na base descartável local.

3. **Scripts sem output preservado:** Os scripts `invoiceitem-real-block-tests.cjs` e `cancellation-flow-test.cjs` existem no repositório mas não têm output de execução preservado. Não foi possível confirmar se foram executados.

4. **Sem testes vitest para triggers:** Não existem testes vitest que testem os triggers de imutabilidade ao nível da base de dados. Os testes existentes são scripts `.cjs` que requerem execução manual.

5. **Preview migrate status não verificado:** O comando `prisma migrate status` contra Preview expira devido ao PgBouncer (connection_limit=1). A verificação foi já realizada em 6.2.14.41.

---

## 10. Classificação Final Fundamentada

### Critérios aplicados

| Critério | A — APROVADO DEFINITIVAMENTE | B — APROVADO COM PENDÊNCIAS | C — NÃO CONCLUSIVO | D — REPROVADO |
|----------|------------------------------|----------------------------|-------------------|---------------|
| Contagem reconciliada | ✅ 72/72 | ✅ | ❌ | — |
| 72 registos correspondem | ✅ | ✅ | ❌ | — |
| Checksums correctos | ✅ | ✅ | ❌ | — |
| Funções/triggers validados | ✅ | ✅ | ❌ | — |
| 16 campos críticos protegidos | ✅ (SQL) | ✅ (SQL) | ❌ | — |
| Cenários InvoiceItem executados | ❌ (1/7) | ⚠️ (1/7) | ❌ | — |
| Transições comprovadas | ✅ (4/5) | ✅ (4/5) | ❌ | — |
| Sem contradições pendentes | ❌ (erro "63") | ⚠️ (erro doc) | — | — |

### Decisão: B — APROVADO COM PENDÊNCIAS

**Fundamentação:**

A estrutura está correcta e validada:
- 72 migrations reconciliadas (directórios, SQL, Prisma).
- Checksums SHA-256 correctos e correspondentes.
- 2 funções e 5 triggers estruturalmente validados.
- 16/16 campos fiscais críticos protegidos em SQL.
- 5/5 transições de estado implementadas.
- 4/5 transições executadas e validadas (6.2.14.42).

Existem pendências que impedem a classificação A:
- **Cenários InvoiceItem sem evidência de execução:** Apenas INSERT (P0011) foi executado. UPDATE (P0012), DELETE (P0014), e transfer (P0013) têm protecção SQL mas não foram executados.
- **12/16 campos fiscais sem evidência de execução:** Protecção comprovada apenas por inspecção SQL.
- **Scripts de teste sem output preservado:** `invoiceitem-real-block-tests.cjs` e `cancellation-flow-test.cjs` existem mas não têm evidência de execução.
- **Erro de documentação:** O relatório 6.2.14.42 refere "63 directórios" quando são 72.

Estas pendências são de **cobertura de testes**, não de **defeito técnico**. A estrutura está correcta; falta evidência de execução para alguns cenários.

---

## 11. Evidências e Comandos Executados

### Comandos Git

```
git branch --show-current
→ feat/visual-identity-phase1

git rev-parse HEAD
→ 9de42ac1238094ccfe0a9bce4e35b2654634571b

git status --short
→ 515 alterações preexistentes (0 staged, 143 modified, 90 deleted, 282 untracked)

git diff --check
→ Warnings LF→CRLF preexistentes + 1 blank line EOF em globals.css (preexistente)
```

### Comandos de Reconciliação

```powershell
# Contagem de directórios
(Get-ChildItem -Path "prisma\migrations" -Directory).Count
→ 72

# Contagem de migration.sql
(Get-ChildItem -Path "prisma\migrations" -Recurse -Filter "migration.sql").Count
→ 72

# Verificação de estrutura irregular
# Todos os 72 directórios têm exactamente 1 migration.sql
→ "All 72 directories have exactly 1 migration.sql file"

# SHA-256 checksums
Get-FileHash -Path <migration.sql> -Algorithm SHA256
→ 72 checksums collected (ver tabela na Secção 4)
```

### Comandos de Inspecção SQL

```
# Leitura da migration de imutabilidade
Read: prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql
→ 127 linhas, função enforce_invoice_immutability + enforce_invoice_item_immutability

# Leitura da migration de snapshot
Read: prisma/migrations/20261203000000_immutable_customer_snapshot/migration.sql
→ 15 linhas, ALTER TABLE ADD COLUMN customerName + customerNif
```

### Comandos de Pesquisa de Testes

```
Grep: "immutab|immutable|enforce_invoice|P0002|P0005|P0006|P0011|P0012|P0013|P0014"
→ 50 matches em scripts/ (cjs files)

Grep: "immutab|enforce_invoice" em *.test.{ts,tsx}
→ 0 matches (sem testes vitest para triggers)
```

### Arquivos Lidos

- `prisma/migrations/20261203000000_immutable_customer_snapshot/migration.sql`
- `prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql`
- `scripts/invoiceitem-real-block-tests.cjs`
- `scripts/cancellation-flow-test.cjs`
- `scripts/isolation-guard.cjs`
- `docs/reports/FASE-6.2.14.42-RELATORIO-REPRODUCAO-INTEGRAL-MIGRATIONS.md`
- `docs/reports/FASE-6.2.14.41-RELATORIO-FECHO-DEFINITIVO-INTEGRIDADE-FISCAL.md`

---

## 12. Condições de Encerramento

Confirmado expressamente:

- ✅ Production não foi acedido.
- ✅ Preview não sofreu escritas.
- ✅ Nenhuma migration foi executada.
- ✅ Nenhuma função ou trigger foi alterado.
- ✅ Nenhum dado foi inserido, actualizado ou eliminado.
- ✅ Nenhuma credencial foi exposta.
- ✅ Working tree preservado (515 alterações preexistentes, 0 provocadas por esta fase).

---

## 13. Conclusão

A auditoria final de evidências (FASE 6.2.14.43) confirma que a integridade fiscal do Machine Facturas está **estruturalmente correcta** mas com **cobertura de testes incompleta**.

**Classificação: B — APROVADO COM PENDÊNCIAS.**

Para elevar a classificação a A — APROVADO DEFINITIVAMENTE, seria necessário:
1. Executar os cenários InvoiceItem UPDATE (P0012), DELETE (P0014) e transfer (P0013) numa base descartável.
2. Executar os 12 campos fiscais restantes (tenantId, type, number, seriesCode, year, documentType, customerId, subTotal, taxTotal, previousHash, hash, hashVersion).
3. Corrigir o erro de documentação "63 directórios" → 72 directórios no relatório 6.2.14.42.
4. Preservar output de execução dos scripts `invoiceitem-real-block-tests.cjs` e `cancellation-flow-test.cjs`.