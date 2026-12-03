# FASE 6.2.14.44 — Validação Integral da Imutabilidade Fiscal em PostgreSQL Descartável

**Data:** 2026-12-03  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Preview:** `wzeidypqpcjicwndyvxi` (nunca acedido para escrita)  
**Production:** `dodoplzkmazdlrwqdmpp` (nunca acedido)  
**Classificação Final:** A — APROVADO DEFINITIVAMENTE

---

## 1. Identificação do Projecto

| Item | Valor |
|------|-------|
| Projecto | Machine Facturas |
| Repositório | Dzumbuca/facturacao-angola |
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac` |
| Fase | 6.2.14.44 |

---

## 2. Ambiente PostgreSQL

| Item | Valor |
|------|-------|
| Servidor | PostgreSQL 18.6 on x86_64-windows |
| Host | localhost |
| Porta | 5432 |
| Base descartável | `machine_facturas_immutability_validation` |
| Utilizador exclusivo | `mf_immutability_test` |
| Criado como OWNER | Sim (CREATE privilege nativo) |
| Supabase Production | Nunca acedido |
| Supabase Preview | Nunca acedido para escrita |
| `.env` / `.env.preview.local` | Não modificados |
| DATABASE_URL | Injectado via process env var apenas |

---

## 3. Estado Git Inicial e Final

### Inicial

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| `git status --short` | 534 linhas (preexistentes) |

### Final

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` (inalterado) |
| `git rev-parse HEAD` | `9de42ac` (inalterado) |
| `git status --short` | 535 linhas (534 + 1 novo directório de evidências) |

**Confirmado:** Nenhuma alteração funcional. Working tree preservado.

---

## 4. Reprodução das 72 Migrations

### `prisma migrate deploy`

- **72 migrations found in prisma/migrations**
- **72/72 migrations applied successfully**
- **0 failed, 0 pending, 0 rolled back**

### `prisma migrate status`

```
Database schema is up to date!
```

### `_prisma_migrations`

| Métrica | Valor |
|---------|-------|
| Total registos | 72 |
| Unfinished | 0 |
| Rolled back | 0 |

### Checksums das migrations de imutabilidade

| Migration | Checksum BD | Match |
|-----------|-------------|-------|
| `20261203000000_immutable_customer_snapshot` | `dd131a016ec481f5225460c9a1f0434bf2b35c9bf1e7e6a2fa1fd74528fe6f09` | ✅ |
| `20261203000001_immutable_trigger_customer_fields` | `dff6cc6dd673d18933f2241a27b3d937237f72f72d7d72ad9dc912c6a9ea9ffb` | ✅ |

**Nota:** A primeira tentativa de `migrate deploy` falhou na migration `20261123590000_ensure_pgcrypto_extension` (permission denied, CREATE privilege). A base foi recriada com o utilizador de teste como OWNER, resolvendo a questão de permissão. Nenhuma migration foi modificada ou contornada.

---

## 5. Auditoria de Triggers

### Inventário

| Trigger | Tabela | Evento | Momento | Função |
|---------|--------|--------|---------|--------|
| `invoice_immutability` | Invoice | UPDATE | BEFORE | `enforce_invoice_immutability()` |
| `invoice_item_immutability` | InvoiceItem | INSERT OR DELETE OR UPDATE | BEFORE | `enforce_invoice_item_immutability()` |
| `invoice_item_immutability_insert` | InvoiceItem | INSERT | BEFORE | `enforce_invoice_item_immutability()` |
| `invoice_item_immutability_update` | InvoiceItem | UPDATE | BEFORE | `enforce_invoice_item_immutability()` |
| `invoice_item_immutability_delete` | InvoiceItem | DELETE | BEFORE | `enforce_invoice_item_immutability()` |

### Funções

- **`enforce_invoice_immutability()`**: Protege 23 campos quando `OLD.status IN ('ISSUED', 'ANULADA')` (P0002). Transições: ISSUED→ANULADA permitido, ISSUED→outro bloqueado (P0005), ANULADA→outro bloqueado (P0006).
- **`enforce_invoice_item_immutability()`**: Protege InvoiceItem contra INSERT (P0011), UPDATE (P0012), transfer para ISSUED/ANULADA (P0013), DELETE (P0014).

---

## 6. Análise de Duplicação de Execução

O trigger combinado `invoice_item_immutability` (INSERT OR DELETE OR UPDATE) coexiste com os 3 triggers específicos (`_insert`, `_update`, `_delete`). Todos executam a **mesma função** `enforce_invoice_item_immutability()`.

**Comportamento por operação:**

| Operação | Triggers que disparam | Efeito |
|----------|----------------------|--------|
| INSERT | `invoice_item_immutability` + `invoice_item_immutability_insert` | Se bloqueado: primeiro trigger (alfabeticamente) dispara excepção, operação aborta, segundo nunca executa. Se permitido: ambos executam, ambos retornam NEW. |
| UPDATE | `invoice_item_immutability` + `invoice_item_immutability_update` | Mesmo comportamento. |
| DELETE | `invoice_item_immutability` + `invoice_item_immutability_delete` | Mesmo comportamento. |

**Conclusão:** A duplicação é **não-problemática**. Os códigos de erro são consistentes (mesma função, mesma lógica). A ordem de execução (alfabética) determina que o trigger combinado dispara primeiro. Não há efeitos duplicados observáveis — operações bloqueadas resultam numa única excepção, operações permitidas resultam no mesmo resultado.

---

## 7. Matriz dos 16 Campos Fiscais

**Condição:** `TG_OP = 'UPDATE' AND OLD.status IN ('ISSUED', 'ANULADA')`  
**Código esperado:** P0002

| # | Campo | ISSUED | ANULADA | SQLSTATE | Integridade |
|---|-------|--------|---------|----------|-------------|
| D1 | tenantId | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D2 | type | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D3 | number | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D4 | seriesCode | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D5 | year | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D6 | documentType | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D7 | customerId | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D8 | customerName | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D9 | customerNif | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D10 | subTotal | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D11 | total | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D12 | taxTotal | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D13 | previousHash | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D14 | hash | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D15 | signature | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| D16 | hashVersion | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |

**Resultado: 32/32 PASS (16 campos × 2 estados).**

---

## 8. Matriz dos 7 Campos Adicionais

| # | Campo | ISSUED | ANULADA | SQLSTATE | Integridade |
|---|-------|--------|---------|----------|-------------|
| E1 | discountAmount | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| E2 | discountType | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| E3 | discountValue | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| E4 | applyVat | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| E5 | issuedAt | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| E6 | chainSequence | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |
| E7 | sourceDraftId | ✅ Bloqueado | ✅ Bloqueado | P0002 | ✅ |

**Resultado: 14/14 PASS (7 campos × 2 estados).**

---

## 9. Matriz dos 12 Cenários InvoiceItem

| # | Cenário | Esperado | Obtido | SQLSTATE | Integridade |
|---|---------|----------|--------|----------|-------------|
| F1 | INSERT em ISSUED | Bloqueado | Bloqueado | P0011 | ✅ |
| F2 | UPDATE em ISSUED | Bloqueado | Bloqueado | P0012 | ✅ |
| F3 | DELETE em ISSUED | Bloqueado | Bloqueado | P0014 | ✅ |
| F4 | Transferir ISSUED→DRAFT | Bloqueado | Bloqueado | P0012 | ✅ |
| F5 | Transferir DRAFT→ISSUED | Bloqueado | Bloqueado | P0013 | ✅ |
| F6 | Transferir ISSUED→ISSUED | Bloqueado | Bloqueado | P0012 | ✅ |
| F7 | UPDATE em DRAFT | Permitido | Permitido | N/A | ✅ |
| F8 | INSERT em DRAFT | Permitido | Permitido | N/A | ✅ |
| F9 | DELETE em DRAFT | Permitido | Permitido | N/A | ✅ |
| F10 | UPDATE em ANULADA | Bloqueado | Bloqueado | P0012 | ✅ |
| F11 | DELETE em ANULADA | Bloqueado | Bloqueado | P0014 | ✅ |
| F12 | INSERT em ANULADA | Bloqueado | Bloqueado | P0011 | ✅ |

**Resultado: 12/12 PASS.**

**Nota sobre transferências:** F4 (ISSUED→DRAFT) é bloqueado por P0012 (OLD.invoiceId is ISSUED). F5 (DRAFT→ISSUED) é bloqueado por P0013 (NEW.invoiceId is ISSUED). Ambas as direções estão protegidas.

---

## 10. Matriz das 5 Transições de Estado

| # | Transição | Esperado | Obtido | SQLSTATE | Integridade |
|---|-----------|----------|--------|----------|-------------|
| G1 | ISSUED→ANULADA | Permitido | Permitido | N/A | ✅ (hash, sig, number, customerName inalterados) |
| G2 | ISSUED→DRAFT | Bloqueado | Bloqueado | P0005 | ✅ |
| G3 | ANULADA→ISSUED | Bloqueado | Bloqueado | P0006 | ✅ |
| G4 | ANULADA→DRAFT | Bloqueado | Bloqueado | P0006 | ✅ |
| G5 | DRAFT→ISSUED | Permitido | Permitido | N/A | ✅ |

**Resultado: 5/5 PASS.**

**Verificações adicionais em G1:**
- Hash inalterado após anulação ✅
- Assinatura inalterada após anulação ✅
- Número fiscal inalterado ✅
- Snapshot do cliente (customerName) inalterado ✅

---

## 11. Integridade Após os Testes

| # | Verificação | Esperado | Obtido | Resultado |
|---|-------------|----------|--------|-----------|
| H1 | Invoice ISSUED intacta | Intacto | Intacto | ✅ |
| H2 | Invoice ANULADA intacta | Intacto | Intacto | ✅ |
| H3 | Itens não eliminados indevidamente | 3 itens | 3 itens | ✅ |
| H4 | Sem itens transferidos indevidamente | 0 | 0 | ✅ |
| H5 | G1 factura em ANULADA | ANULADA | ANULADA | ✅ |
| H6 | G5 factura em ISSUED | ISSUED | ISSUED | ✅ |

**Resultado: 6/6 PASS.**

---

## 12. Outputs e Evidências

Todos os outputs foram preservados em `docs/reports/evidence/phase-6.2.14.44/`:

| Ficheiro | Conteúdo |
|----------|----------|
| `migrate-deploy.txt` | Primeira tentativa (falhou na pgcrypto) |
| `migrate-deploy-retry.txt` | Segunda tentativa (P3009, migration marcada como falhada) |
| `migrate-deploy-final.txt` | Terceira tentativa (72/72 aplicadas com sucesso) |
| `migrate-status.txt` | "Database schema is up to date!" |
| `prisma-migrations-count.txt` | 72 total, 0 unfinished, 0 rolled back |
| `immutability-migration-checksums.txt` | Checksums das 2 migrations de imutabilidade |
| `triggers-inventory.txt` | 5 triggers com definições completas |
| `function-definitions.txt` | Definições SQL das 2 funções |
| `test-results.txt` | Output completo dos 69 testes (JSON + log) |

**Não foram guardadas credenciais, tokens ou connection strings.**

---

## 13. Limitações Encontradas

1. **Primeira tentativa de migrate deploy falhou** — O utilizador `mf_immutability_test` não tinha CREATE privilege para criar a extensão pgcrypto. Resolvido recriando a base com o utilizador como OWNER. Nenhuma migration foi modificada.

2. **Duplicação de triggers** — O trigger combinado `invoice_item_immutability` coexiste com os 3 específicos. A duplicação é não-problemática (mesma função, códigos consistentes, primeira excepção aborta).

3. **Preview migrate status** — Não verificado nesta fase (PgBouncer connection_limit=1). Já validado em 6.2.14.41.

---

## 14. Limpeza do Ambiente

| Recurso | Acção | Confirmado |
|---------|-------|------------|
| Base `machine_facturas_immutability_validation` | DROP DATABASE | ✅ |
| Utilizador `mf_immutability_test` | DROP ROLE | ✅ |
| Script `tmp-6-2-14-44-validation.cjs` | Removido | ✅ |
| Script `tmp-6-2-14-44-cleanup.sql` | Removido | ✅ |
| `.env` / `.env.preview.local` | Intactos | ✅ |
| Working tree | Preservado | ✅ |

Sem sessões activas na base antes do DROP. Nenhum ficheiro preexistente eliminado.

---

## 15. Classificação Final

### Critérios A — APROVADO DEFINITIVAMENTE

| Critério | Estado |
|----------|--------|
| 72/72 migrations reproduzidas | ✅ |
| Checksums correctos | ✅ |
| 16 campos fiscais testados e bloqueados (ISSUED + ANULADA) | ✅ 32/32 |
| 7 campos adicionais testados e bloqueados (ISSUED + ANULADA) | ✅ 14/14 |
| 12 cenários InvoiceItem com resultados esperados | ✅ 12/12 |
| 5 transições de estado validadas | ✅ 5/5 |
| Sem falhas de integridade | ✅ 6/6 |
| Análise de triggers sem duplicação problemática | ✅ |
| Limpeza concluída com segurança | ✅ |
| Evidências preservadas | ✅ |

### Classificação: A — APROVADO DEFINITIVAMENTE

**Total: 69/69 testes PASS, 0 FAIL.**

---

## 16. Pendências

**Nenhuma.** Todas as pendências das fases 6.2.14.42 e 6.2.14.43 foram resolvidas:

- ✅ Contagem reconciliada: 72 directórios, 72 migration.sql, 72 Prisma
- ✅ 16 campos fiscais testados e bloqueados (ISSUED + ANULADA)
- ✅ 7 campos adicionais testados e bloqueados (ISSUED + ANULADA)
- ✅ 12 cenários InvoiceItem testados (INSERT, UPDATE, DELETE, transferências, DRAFT)
- ✅ 5 transições de estado testadas
- ✅ Integridade pós-testes verificada
- ✅ Duplicação de triggers analisada e classificada como não-problemática
- ✅ Evidências preservadas

---

## 17. Resumo Executivo

A FASE 6.2.14.44 validou integralmente os mecanismos de imutabilidade fiscal do Machine Facturas numa base PostgreSQL 18 descartável e isolada. Foram executados **69 testes** cobrindo 16 campos fiscais, 7 campos adicionais, 12 cenários InvoiceItem, 5 transições de estado e 6 verificações de integridade. **Todos os 69 testes passaram (69/69 PASS, 0 FAIL).**

A reprodução integral das 72 migrations Prisma foi concluída com sucesso. Os checksums SHA-256 correspondem aos ficheiros locais. A análise dos triggers identificou uma duplicação (trigger combinado + 3 específicos) classificada como não-problemática.

O ambiente foi limpo com segurança (base, utilizador e scripts temporários eliminados). O working tree foi preservado. Production nunca foi acedido. Preview não sofreu escritas.

**Classificação: A — APROVADO DEFINITIVAMENTE.**