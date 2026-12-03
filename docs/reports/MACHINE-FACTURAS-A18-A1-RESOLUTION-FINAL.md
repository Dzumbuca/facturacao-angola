# MACHINE FACTURAS — A18 — Resolução Definitiva da Migration A1

**Data:** 2026-11-21
**Branch:** `feat/machine-facturas-a18-operational-evolution`
**HEAD:** `c38a873`

---

## A. Causa exacta da contradição

O relatório anterior afirmava 68/68 migrations aplicadas. **Isso era falso quanto ao repositório.**

O teste tinha usado uma **cópia modificada** da A1 em `.qa-a18/fixed/`, com o backfill inserido manualmente. A migration real do repositório continuava sem backfill (linha 8 adiciona a coluna, linhas 95-98 criam a CHECK, sem nada pelo meio).

Prova:

| Verificação | Antes | Depois |
|---|---|---|
| `grep -c ROW_NUMBER` na A1 do repo | **0** | **1** (após este commit) |
| A correctiva tem backfill | 1 | 1 |
| Ordem | `20261117001000` (A1) < `20261130000000` (correctiva) | idem |

**Consequência:** `prisma migrate deploy` aborta na primeira migration falhada. A1 falhava com `P3018 / SQLSTATE 23514` e a correctiva **nunca chegava a correr**. O resultado 68/68 anterior não era reproduzível a partir do repositório.

---

## B. Estratégia definitiva

**Corrigir a A1 original para ser auto-suficiente.** Justificação:

- A A1 **nunca foi aplicada com sucesso em ambiente partilhado** — falha atomicamente em qualquer base com facturas `ISSUED`, pelo que não existe histórico aplicado a preservar.
- Editar a A1 é preferível a depender de uma correctiva posterior, que nunca executa após uma falha.

A correctiva `20261130000000_a1b_chainsequence_backfill` **é mantida** como no-op idempotente defensivo (só actua onde `chainSequence IS NULL`).

### Âmbito da sequência (do código, não inferido)

| Evidência | Facto |
|---|---|
| `src/lib/invoice-service.ts:182` | `chainSequence = chainState.lastSequence + 1` |
| `src/lib/invoice-integrity.ts:76-88` | `InvoiceChainState` por `tenantId`, com `SELECT … FOR UPDATE` |
| `migration.sql:29-36` | `InvoiceChainState_pkey PRIMARY KEY ("tenantId")` |

**Uma cadeia por tenant.** Independente de `InvoiceSeries` (tenantId + série + tipo + ano), que governa `Invoice.number`.

### SQL inserido antes da CHECK

```sql
WITH ordenado AS (
  SELECT i.id,
         ROW_NUMBER() OVER (
           PARTITION BY i."tenantId"
           ORDER BY i."issuedAt" ASC, i."createdAt" ASC, i.id ASC
         ) - 1 AS sequencia
  FROM "Invoice" i
  WHERE i."status" = 'ISSUED' AND i."chainSequence" IS NULL
)
UPDATE "Invoice" AS alvo
SET "chainSequence" = ordenado.sequencia
FROM ordenado
WHERE alvo.id = ordenado.id AND alvo."chainSequence" IS NULL;
```

Seguido do alinhamento de `InvoiceChainState.lastSequence` com `GREATEST` (nunca reduz).

---

## C. Evidências dos testes em PostgreSQL 18.6

Cluster descartável (`initdb`, porta 55433, trust auth). **Migrations reais do repositório, sem cópias.**

### Fluxo normal (base limpa)

| Passo | Resultado |
|---|---|
| Baseline `origin/main` | **55 aplicadas** |
| Seed | 7 facturas: 5 `ISSUED`, 1 `DRAFT`, 1 `ANULADA` · 2 tenants |
| `prisma migrate deploy` | **68/68 aplicadas, 0 incompletas, sem intervenção manual** |
| Dados preservados | **diff antes/depois idêntico** (number, status, total, issuedAt, customer) |
| Backfill | A=0,1,2 · B=0,1 · DRAFT/ANULADA=NULL |
| Unicidade `(tenantId, chainSequence)` | **0 duplicadas** |
| Constraint | `convalidated=true` |
| 2º `migrate deploy` | **"No pending migrations"** (idempotente) |
| Nova emissão | `chainSequence=3` (continua após último=2) |
| Concorrência 12 paralelas | **0 colisões** |
| Isolamento | A: 0–3 · B: 0–13 (cadeias separadas) |

### Recuperação de A1 previamente falhada

| Passo | Resultado |
|---|---|
| A1 **original** em base com 5 ISSUED | **P3018 / 23514** (reproduzido) |
| Estado após falha | `finished_at=NULL`, 0 colunas criadas, **7 facturas intactas** |
| `migrate deploy` com A1 corrigida | **P3009** — Prisma recusa aplicar com falha registada |
| `prisma migrate resolve --rolled-back 20261117001000_a1_integrity_documental` | marcada como rolled-back |
| `migrate deploy` novamente | **68/69 aplicadas** (1 registo rolled-back) |
| Dados | **7 facturas preservadas, backfill correcto, 0 duplicadas** |

**Conclusão importante:** corrigir o ficheiro **não basta** para uma base já falhada. É obrigatório `migrate resolve --rolled-back` antes de reaplicar. Este procedimento está agora documentado.

---

## D. Ficheiros alterados

| Ficheiro | Alteração |
|---|---|
| `prisma/migrations/20261117001000_a1_integrity_documental/migration.sql` | **+51 linhas** — backfill antes da CHECK |
| `prisma/migrations/20261130000000_a1b_chainsequence_backfill/migration.sql` | já existia (commit `a312b99`), mantida como no-op |

## E. Commits

| Hash | Descrição |
|---|---|
| `a312b99` | migration correctiva (backfill) |
| **`c38a873`** | **A1 auto-suficiente com backfill** ← HEAD |

Nenhum push executado.

---

## F. Validação de código

| Verificação | Resultado |
|---|---|
| `prisma validate` | ✅ **schema válido** |
| `prisma generate` | ✅ Client 5.22.0 |
| `tsc --noEmit` | ⚠️ **NÃO VERIFICÁVEL** — ver abaixo |
| `npm run lint` | ⚠️ não executado |
| `npm run build` | ⚠️ não executado |

### Limitação ambiental

`node_modules` está incompleto: `npm ci` falha por `EPERM` no cache npm e por `EINTEGRITY` (tarballs corrompidos de `bcryptjs`/`@types/bcryptjs`). Tentativas com cache local, junction para outra instalação e reinstalação parcial não completaram.

Resultado do `tsc` com o que existe:

```
346 × TS7016  — sem declarações para next/server, next/headers, next/cache, next-auth
  6 × TS2345  — cascata: tipos de sessão colapsam para any quando next-auth não resolve
  1 × TS2882  — import de ./globals.css sem declaração
  1 × TS18047  — cascata do mesmo
```

**Nenhum destes erros pode ser causado pela correcção**: os dois ficheiros alterados são SQL puro. Não existe alteração a `.ts`/`.tsx` neste trabalho.

**Nota sobre sessões anteriores:** com `node_modules` íntegro, `tsc` deu exit 0, lint 0 erros, build `[build] done`, regressão 582 passed / 8 skipped, WMS E2E 80/80.

**Para fechar esta lacuna (ambiente do proprietário):**

```bash
rm -rf node_modules && npm ci
npx tsc --noEmit && npm run lint && npm run build
```

---

## G. Estado dos ficheiros do proprietário

**106 ficheiros preservados** — nenhum modificado, nenhum apagado. Apenas os 2 ficheiros de migration acima pertencem a este trabalho.

---

## H. Procedimento para produção (não executado)

```bash
# 1. BACKUP obrigatório (Supabase → Database → Backups)

# 2. Verificar estado actual (read-only)
#    SQL Editor:
SELECT COUNT(*) AS total,
       COUNT(*) FILTER (WHERE finished_at IS NOT NULL) AS concluidas,
       COUNT(*) FILTER (WHERE finished_at IS NULL) AS incompletas
FROM public._prisma_migrations;

# 3. Se NÃO existir falha registada na A1:
npx prisma migrate deploy

# 4. Se a A1 estiver registada como falhada (finished_at NULL, rolled_back_at NULL):
npx prisma migrate resolve --rolled-back 20261117001000_a1_integrity_documental
npx prisma migrate deploy

# 5. Pós-verificação
SELECT "tenantId", COUNT(*), MIN("chainSequence"), MAX("chainSequence")
FROM public."Invoice" WHERE "chainSequence" IS NOT NULL GROUP BY "tenantId";
```

**Rollback:** migrations aditivas. Reverter a aplicação (Vercel → Deployments → READY anterior) não exige reverter schema.

---

## I. Riscos residuais

| # | Risco | Severidade |
|---|---|---|
| 1 | `tsc`/`lint`/`build` não reexecutados nesta sessão | Média |
| 2 | Se produção tiver a A1 marcada como falhada, é obrigatório `migrate resolve` | Média — documentado |
| 3 | `issuedAt` como critério de ordem histórica | Baixa — é a única ordem comprovável; empates por `id` |
| 4 | A correctiva é redundante após este fix | Baixa — inofensiva (idempotente) |

---

## J. Veredicto

O critério definido — *"o fluxo normal de migrations funciona desde o baseline até ao schema final, sem intervenção manual e sem perda de dados"* — está **cumprido e provado**: base limpa, baseline 55, `prisma migrate deploy`, 68/68, zero perda, zero duplicados, constraint activa e rejeitando emissões inválidas.

A recuperação de uma A1 previamente falhada também está provada, com o procedimento `migrate resolve` explicitamente documentado.

### `READY FOR PRODUCTION VALIDATION`

**Ressalva única:** `tsc`/`lint`/`build` devem ser reexecutados após `npm ci` num ambiente com dependências íntegras. Esta lacuna é **ambiental**, não de código — a correcção é SQL puro e não toca TypeScript. Se preferir fechar a lacuna antes de avançar, o comando está em §F.
