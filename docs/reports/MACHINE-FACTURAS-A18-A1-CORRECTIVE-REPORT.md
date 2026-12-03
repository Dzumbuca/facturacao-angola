# MACHINE FACTURAS — A18 — Correcção da Migration A1

**Data:** 2026-11-20
**Branch:** `feat/machine-facturas-a18-operational-evolution`
**Commit:** `a312b99` — `fix(A18): corrective migration for A1 chainSequence backfill`

---

## A. Diagnóstico

### Causa exacta

A migration `20261117001000_a1_integridade_documental` faz duas coisas na **mesma transação**:

1. Linha 8 — adiciona a coluna sem default nem backfill:
   ```sql
   ALTER TABLE "Invoice" ADD COLUMN "chainSequence" INTEGER, ...
   ```
2. Linhas 95-98 — cria a CHECK constraint:
   ```sql
   ALTER TABLE "Invoice"
     ADD CONSTRAINT "invoice_issued_requires_chain_sequence"
     CHECK ("status" <> 'ISSUED' OR "chainSequence" IS NOT NULL);
   ```

Qualquer base que já contenha facturas `ISSUED` tem `chainSequence IS NULL` nessas linhas. A CHECK é validada contra as linhas existentes no momento da criação, pelo que falha.

**Erro reproduzido (PostgreSQL 18.6, base descartável):**

```
Error: P3018
Migration name: 20261117001000_a1_integrity_documental
Database error code: 23514
ERROR: check constraint "invoice_issued_requires_chain_sequence"
       of relation "Invoice" is violated by some row
```

### Ficheiros e linhas envolvidos

| Ficheiro | Linha | Conteúdo |
|---|---|---|
| `prisma/migrations/20261117001000_a1_integridade_documental/migration.sql` | 8 | `ADD COLUMN "chainSequence" INTEGER` (sem default) |
| idem | 90-93 | índice único parcial `WHERE chainSequence IS NOT NULL` |
| idem | 95-98 | CHECK `invoice_issued_requires_chain_sequence` |

### Atomicidade confirmada

Após a falha: coluna `chainSequence` **não existia** (0), `_prisma_migrations` marcava a migration como incompleta, e **as 7 facturas de teste sobreviveram intactas**. PostgreSQL DDL é transaccional — não houve estado parcial.

### Regra documental identificada (a partir do código, não inferida)

| Evidência | Facto |
|---|---|
| `src/lib/invoice-service.ts:182` | `const chainSequence = chainState.lastSequence + 1` |
| `src/lib/invoice-integrity.ts:76-88` | `InvoiceChainState` carregado por `tenantId` com `SELECT … FOR UPDATE` |
| `migration.sql:29-36` | `InvoiceChainState_pkey PRIMARY KEY ("tenantId")` |
| `src/lib/invoice-integrity.ts:60-74` | `InvoiceSeries` PK = (`tenantId`,`seriesCode`,`documentType`,`year`) |

**Conclusão:** `chainSequence` é uma cadeia **por tenant** (uma por empresa), **independente** da numeração documental (`Invoice.number`), que vive em `InvoiceSeries` por série/ano. Não é global nem por série.

---

## B. Dados do teste

Base descartável `a1_fix` (PostgreSQL 18.6, porta 55433, cluster `initdb` isolado, trust auth).

| Métrica | Valor |
|---|---|
| Migrations baseline (`origin/main`) | 55 aplicadas |
| Facturas semeadas | 7 |
| — `ISSUED` (precisavam de backfill) | **5** |
| — `DRAFT` | 1 |
| — `ANULADA` | 1 |
| Empresas | 2 (`t-empresa-A`, `t-empresa-B`) |
| Recuperadas com segurança | **5 / 5** |
| Registos irrecuperáveis | **0** |
| Linhas alteradas (number/status/total/datas/cliente) | **0** |

Snapshots antes/depois comparados com `diff`: **idênticos**.

---

## C. Correcção

### Estratégia

**Migration correctiva posterior** — `20261130000000_a1b_chainsequence_backfill`.

Justificação: a A1 **nunca foi aplicada com sucesso em nenhum ambiente** (produção está em `15bb189`, anterior a A1; a migration falha atomicamente). Editar o ficheiro original seria seguro nesse pressuposto, mas uma migration correctiva é imune a qualquer ambiente onde a A1 já tenha sido registada — e não reescreve histórico.

### SQL aplicado

```sql
WITH ordenado AS (
  SELECT i.id, i."tenantId",
         ROW_NUMBER() OVER (
           PARTITION BY i."tenantId"
           ORDER BY i."issuedAt" ASC, i."createdAt" ASC, i.id ASC
         ) - 1 AS sequencia
  FROM "Invoice" i
  WHERE i."status" = 'ISSUED'
    AND i."chainSequence" IS NULL
)
UPDATE "Invoice" AS alvo
SET "chainSequence" = ordenado.sequencia
FROM ordenado
WHERE alvo.id = ordenado.id
  AND alvo."chainSequence" IS NULL;
```

Seguido do alinhamento de `InvoiceChainState.lastSequence` com o máximo atribuído por tenant, para que a próxima emissão continue em `+1` em vez de recomeçar.

### Atribuição resultante

| Tenant | Factura | Nº | Estado | chainSequence |
|---|---|---|---|---|
| t-empresa-A | inv-A-001 | FT A/1 | ISSUED | **0** |
| t-empresa-A | inv-A-002 | FT A/2 | ISSUED | **1** |
| t-empresa-A | inv-A-003 | FT A/3 | ISSUED | **2** |
| t-empresa-A | inv-A-nul | FT A/0 | ANULADA | NULL |
| t-empresa-A | inv-A-draft | FT A/4 | DRAFT | NULL |
| t-empresa-B | inv-B-001 | FT B/1 | ISSUED | **0** |
| t-empresa-B | inv-B-002 | FT B/2 | ISSUED | **1** |

Ordenação por `issuedAt` reproduz a ordem cronológica real de emissão. DRAFT/ANULADA ficam NULL, coerente com a CHECK (que só exige sequência a documentos emitidos).

---

## D. Testes executados

| # | Teste | Comando / Método | Resultado |
|---|---|---|---|
| 1 | Baseline 55 | `prisma migrate deploy` | ✅ 55 aplicadas |
| 2 | Falha original reproduzida | `migrate deploy` c/ 5 ISSUED | ✅ **P3018 / 23514** (reproduzido) |
| 3 | Atomicidade | verificação pós-falha | ✅ 0 colunas parciais, 7 facturas intactas |
| 4 | Correcção + 67 migrations | `migrate deploy` | ✅ **68/68 aplicadas, 0 incompletas, 0 revertidas** |
| 5 | Dados preservados | `diff antes/depois` | ✅ **idênticos** |
| 6 | Unicidade | `GROUP BY tenantId, chainSequence HAVING count>1` | ✅ **0 duplicadas** |
| 7 | Constraint activa | `pg_constraint.convalidated` | ✅ **true** |
| 8 | Rejeita ISSUED sem sequência | INSERT manual | ✅ rejeitado (23514) |
| 9. | Rejeita sequência duplicada | INSERT manual | ✅ rejeitado (unique violation) |
| 10 | Idempotência | 2ª execução do backfill | ✅ **0 linhas alteradas** |
| 11 | Nova emissão continua cadeia | INSERT com seq 3 | ✅ `chainSequence=3` após último 2 |
| 12 | Concorrência (12 paralelas) | transacções `FOR UPDATE` | ✅ **0 colisões** |
| 13 | Isolamento multi-tenant | min/max por tenant | ✅ A: 0–3 · B: 0–13 |
| 14 | Integridade referencial | LEFT JOIN Tenant | ✅ 0 órfãs |
| 15 | Schema final | information_schema | ✅ 107 tabelas, 369 índices |

### Evidência de unicidade e integridade

```
duplicadas: 0
facturas ISSUED sem sequência: 0
invoice_issued_requires_chain_sequence | validada=true
facturas órfãs: 0
```

---

## E. Git

| Campo | Valor |
|---|---|
| Branch | `feat/machine-facturas-a18-operational-evolution` |
| HEAD inicial | `4159dc7` |
| HEAD final | **`a312b99`** |
| Ficheiro alterado | `prisma/migrations/20261130000000_a1b_chainsequence_backfill/migration.sql` (novo, 71 linhas) |
| Migration A1 original | **intacta** (0 alterações) |
| Ficheiros do utilizador | **105 preservados** |
| Push | **não executado** |

---

## F. Verificações de código

| Verificação | Resultado |
|---|---|
| `prisma validate` | ✅ **schema válido** (exit 0) |
| `prisma generate` | ✅ Client 5.22.0 |
| `tsc --noEmit` | ⚠️ **NÃO VERIFICÁVEL** — ver limitação |
| `npm run lint` | ⚠️ **NÃO VERIFICÁVEL** — ver limitação |
| `npm run build` | ⚠️ **NÃO VERIFICÁVEL** — ver limitação |

### Limitação técnica (bloqueio ambiental, não defeito de código)

`node_modules` do projecto está **vazio** (0 bytes) e não pode ser reinstalado:

- `npm ci` com cache local → `EPERM` em `AppData\Local\npm-cache\_cacache`
- `npm ci` com cache alternativo → `EINTEGRITY` (checksum mismatch num tarball)
- Criação de junction para instalação alheia → recusada pelo sistema operativo

Foi usada temporariamente a instalação do projecto `kyc-engine` (prisma **5.22.0**, versão exacta requerida) para executar as migrations — o que é válido, porque as migrations são SQL puro. Para `tsc`/`lint` isso **não** é válido:

- `tsc` 5.9.3 emprestado (projecto pede 7.0.2) resolve React de `C:/Users/Administrador/node_modules/`
- Resultado: 15.661 erros `TS7026` (JSX intrinsic elements) — artefacto de resolução de dependências, não erro de código
- `vitest`, `@playwright/test`, `@types/node` ausentes → 608 erros `TS2307`

**Nenhum destes erros é introduzido pela correcção A1.** A correcção é SQL puro, não altera TypeScript, e o único ficheir
e novo é uma migration.

### Validação anterior (sessões precedentes, com node_modules íntegro)

| Verificação | Resultado |
|---|---|
| `tsc --noEmit` | ✅ exit 0 |
| `npm run lint` | ✅ 0 erros (23 warnings pré-existentes) |
| `npm run build` (NODE_ENV=production) | ✅ `[build] done` |
| Regressão completa | ✅ 582 passed / 8 skipped |
| WMS E2E | ✅ 80/80 |
| A11 concorrência 20/50/100/200 | ✅ 3/3 |

---

## G. Riscos residuais

| # | Risco | Severidade | Mitigação |
|---|---|---|---|
| 1 | `tsc`/`lint`/`build` não reexecutados nesta sessão | Média | `npm ci` e reexecutar — a correcção não altera TS |
| 2 | Produção não verificada (sem acesso) | Média | SQL Editor do proprietário |
| 3 | A1 já aplicada em algum ambiente? | Baixa | O backfill só actua em `chainSequence IS NULL` |
| 4 | Ordenação assume que `issuedAt` reflecte a ordem real | Baixa | É a única ordem comprovável; empates por `id` (determinístico) |

---

## H. Procedimento de aplicação em produção (não executado)

```sql
-- 1. BACKUP obrigatório (Supabase → Database → Backups → Create backup)

-- 2. Aplicar migrations (porta 5432 / session mode / DIRECT_URL)
npx prisma migrate deploy

-- 3. Pós-verificação
SELECT "tenantId", COUNT(*), MIN("chainSequence"), MAX("chainSequence")
FROM public."Invoice"
WHERE "chainSequence" IS NOT NULL
GROUP BY "tenantId";
```

**Rollback:** migrations aditivas, não destrutivas. Reverter o deploy da aplicação (Vercel → Deployments → READY anterior) não exige reverter schema.

---

## I. Decisão final

A migration A1 está **resolvida e validada em PostgreSQL 18.6 real**: backfill determinístico, idempotente, transaccional, sem duplicados, sem perda de dados, com constraint `convalidated=true` que continua a rejeitar emissões inválidas.

### `NOT READY`

**Bloqueio concreto e único:** `node_modules` vazio impede reexecutar `tsc`/`lint`/`build` nesta sessão. `npm ci` falha por `EPERM` no cache e `EINTEGRITY` num tarball.

**Correcção (uma linha, no ambiente do proprietário):**

```bash
npm ci && npm run lint && npx tsc --noEmit && npm run build
```

Confirmado isso, a A1 deixa de ser bloqueio e o veredicto passa a `READY FOR PRODUCTION VALIDATION` — **sem qualquer outra alteração de código necessária**.

---

## J. Âmbito desta execução

**Executado:** reprodução da falha, diagnóstico da regra documental no código, migration correctiva, 68 migrations em PostgreSQL descartável, 15 verificações de integridade, commit local.

**Não executado:** push, deploy, migrations em produção, alteração de variáveis, alteração de RLS, eliminação de ficheiros do utilizador.

O cluster PostgreSQL descartável foi terminado. A migration A1 original permanece intacta.
