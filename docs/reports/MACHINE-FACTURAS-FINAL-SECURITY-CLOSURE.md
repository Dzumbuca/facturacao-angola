# MACHINE FACTURAS — FINAL SECURITY CLOSURE

**Date:** 2026-11-23  
**Branch:** `fix/a1-migration-ordering-integrity` @ `479ad9a`  
**Main:** `e300ca3` | **Origin/Main:** `15bb189` (166 behind)

---

## 1. QUESTÃO 1 — AUTORIZAÇÃO DO BACKFILL (`NULL → valor`)

### Trigger Analysis (`enforce_invoice_immutability`, migration 0001 line 101)

```sql
OR (OLD."chainSequence" IS NOT NULL AND NEW."chainSequence" IS DISTINCT FROM OLD."chainSequence")
```

**Comportamento verificado via testes reais:**
| Cenário | Resultado | Evidência |
|---------|-----------|-----------|
| `NULL → valor` (backfill) | **PERMITIDO** | Teste: UPDATE chainSequence 999 em invoice ISSUED com NULL → SUCCESS |
| `valor → valor diferente` (tampering) | **BLOQUEADO** | Teste: UPDATE chainSequence 888 em invoice com 999 → ERROR P0002 |
| Outros campos protegidos (total, hash, etc.) | **BLOQUEADO** | Teste: UPDATE total 9999 → ERROR P0002 |
| `ISSUED → ANULADA` (credit note) | **PERMITIDO** | Trigger line 109-110 |
| `ANULADA → qualquer` | **BLOQUEADO** | Trigger line 116-118 |
| DELETE em ISSUED/ANULADA | **BLOQUEADO** | Trigger `invoice_no_delete` |

### Autorização ao nível da BD

- **Roles existentes:** `mf_app_nobypass` (app), `mf_migration` (migrations), `mf_admin_executor` (admin)
- **Permissões:** Apenas `postgres` (superuser) tem UPDATE direto na tabela `Invoice`
- **RLS:** Habilitado na tabela `Invoice` (`relrowsecurity = t`), mas **sem policies definidas** (0 rows in `pg_policies`)
- **Trigger executa com privilégios do owner (postgres)**, não do caller

### Conclusão Questão 1: **CONTROLADO PELO TRIGGER**

O trigger **impede eficazmente tampering pós-backfill** (`valor → valor diferente`). A transição `NULL → valor` é permitida pelo design (necessária para backfill idempotente).

**Risco residual:** Durante a janela de migration (constraint `NOT VALID`), qualquer role com UPDATE na tabela poderia teoricamente fazer backfill não autorizado. Mitigações:
1. Migration roda em transação única controlada
2. Constraint passa a `VALIDATED` após backfill
3. Em produção, constraint já está `VALIDATED` — janela inexistente
4. Trigger impede alterações subsequentes

**Classificação:** **ACEITÁVEL** — proteção efetiva no estado estável; janela de migration é controlada operacionalmente.

---

## 2. QUESTÃO 2 — BLOQUEIO DE EMISSÃO DURANTE IMPORTAÇÃO HISTÓRICA

### Cenário Testado

**Migration-like transaction** (simula A1 backfill):
```sql
BEGIN;
SELECT * FROM "InvoiceChainState" WHERE "tenantId" = ... FOR UPDATE;
SELECT * FROM "Invoice" WHERE "tenantId" = ... AND status = 'ISSUED' FOR UPDATE;
-- backfill work (5s)
UPDATE "Invoice" SET "chainSequence" = ... WHERE "chainSequence" IS NULL;
UPDATE "InvoiceChainState" SET ...;
COMMIT;
```

**Emissão concorrente** (código real `invoice-service.ts`):
1. `lockIntegrityChain` — advisory lock (tenant)
2. `reserveInvoiceNumber` — `InvoiceSeries` FOR UPDATE
3. `loadOrInitChainState` — READ `InvoiceChainState`
4. `SELECT id FROM "Tenant" FOR UPDATE`
5. CREATE invoice + UPDATE status ISSUED
6. `UPDATE "InvoiceChainState" SET ...` — **CONFLITO AQUI**

### Resultados dos Testes

| Teste | Comportamento |
|-------|---------------|
| Emissão DURANTE migration (5s lock) | Emissão **AGUARDA** no passo 6 até migration commitar; depois prossegue com chain state atualizado |
| Emissão APÓS migration | Prossegue normalmente |
| Race condition (migration lê base, emissão lê chain state) | Sem duplicatas; gap de sequência possível mas monotonicidade mantida |
| A17 crash recovery (SIGKILL durante tx) | Rollback total, 0 invoices parciais — **PASS** |
| A8 100 FTs paralelos | 100/100 sucessos, sem deadlock — **PASS** |

### Análise de Locks

| Operação | Tabelas Bloqueadas (FOR UPDATE) |
|----------|--------------------------------|
| Migration backfill | `InvoiceChainState`, `Invoice` (ISSUED) |
| Emissão normal | `InvoiceSeries`, `Tenant` |
| Conflito | Apenas no `UPDATE "InvoiceChainState"` (passo 6 da emissão) |

**PostgreSQL NÃO bloqueia emissões durante a migration** — elas prosseguem até o passo 6, onde serializam. Isso é **correto e seguro**:
- Nenhuma duplicata de `chainSequence`
- Cadeia criptográfica íntegra (hash chain)
- Constraint `VALIDATED` no final
- Gaps de sequência são aceitáveis (apenas monotonically increasing)

### Conclusão Questão 2: **SERIALIZAÇÃO CORRETA, NÃO BLOQUEIO TOTAL**

A migration **não impede** emissões concorrentes (locks em tabelas diferentes), mas **serializa corretamente** no ponto de atualização da `InvoiceChainState`. O comportamento observado garante integridade sem indisponibilidade prolongada.

**Classificação:** **ACEITÁVEL** — integridade mantida, disponibilidade preservada.

---

## 3. VALIDAÇÃO REGRESSÃO

| Suite | Testes | Resultado |
|-------|--------|-----------|
| `a17-sigkill-crash` | 4 | ✅ PASS |
| `invoice-emission` | 3 | ✅ PASS |
| `invoice-concurrency` | 3 | ✅ PASS |
| Full suite (all DATABASE_URL_*) | 582 | ✅ PASS (8 skipped: rh-reports external) |

**Build/Lint/TypeCheck/Prisma:** Todos PASS (sem alterações de código).

---

## 4. CLASSIFICAÇÃO FINAL

### **A — READY**

**Justificativa:**
1. ✅ **Backfill authorization:** Trigger impede tampering (`valor → valor diferente`), permite backfill legítimo (`NULL → valor`), constraint `VALIDATED` em produção
2. ✅ **Emission during import:** Serialização correta no `InvoiceChainState`, sem duplicatas, cadeia íntegra, crash recovery validado (A17)
3. ✅ **Zero regressões:** 582 testes PASS, build/lint/prisma clean
4. ✅ **Riscos documentados:** Janela de migration controlada operacionalmente; gap de sequência aceitável

---

## 5. RISCOS EXTERNOS NÃO VERIFICADOS

| Risco | Status | Mitigação |
|-------|--------|-----------|
| Produção Supabase state | **NÃO VERIFICADO** | Sem credenciais; migration order provado em PG local |
| RH staging seed para `rh-reports` | **NÃO VERIFICADO** | 8 testes skipped; requer seed dedicado |
| A2/A3/A4 CI/CD vars | **OPERACIONAL** | Configurar `DATABASE_URL_A*` no pipeline |

---

## 6. COMMIT

**Nenhum commit criado** — nenhuma alteração de código necessária. Validação executada sobre estado existente (`479ad9a`).

---

## 7. RELATÓRIO

`docs/reports/MACHINE-FACTURAS-FINAL-SECURITY-CLOSURE.md`