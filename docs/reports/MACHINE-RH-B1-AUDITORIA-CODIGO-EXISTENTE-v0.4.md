# Auditoria do Código Existente — B1 v0.4
## Calendário Laboral — Machine RH

## 1. Escopo

Leitura de `src/lib/rh-payroll.ts`, `src/app/api/rh/payroll/runs/route.ts`, `prisma/schema.prisma`. Sem alterações.

## 2. Alterações v0.3 → v0.4

| # | Item | v0.3 | v0.4 |
|---|---|---|---|
| 1 | Vésperas 24/31 dez | "interrupção das 12h30" sem distinção | **interrupção parcial só para regime normal; exclusão para funcionamento contínuo** |
| 2 | "Parasitar parcial" | usava ilegalmente | **"interrupção parcial da actividade laboral"** |
| 3 | Feriados locais | "Tenant pode configurar" | **Configuração por província/município/estabelecimento/local de prestação de trabalho** |
| 4 | Tolerância de ponto | Competência exclusiva do Presidente | **Presidente OU Governos Provinciais** |
| 5 | "Semana que antecede a ponte" | 1h30 sempre | **Pendente de interpretação jurídica** |
| 6 | Snapshot do calendário | Insuficiente | **Enriquecido com 8 campos reconstrutores** |
| 7 | Ler: `Lei n.º 12/23, art. 199.º n.º 1` para vésperas (até v0.3) | Implícito | **Explícito: art. 199.º n.º 2 exclui actividades e empregadores em regime de funcionamento contínuo** |
| 8 | Precedência das camadas | "nacional/territorial/operacional/individual" não explícito | **Explícito com pendência de interpretação quando conflitos** |
| 9 | Arquitetura B1.1 | Impacto em código ainda mal-indizado | **Reconfirmado: B1.1 só funções puras + testes; sem integração com payroll** |

## 3. Análise das funções existentes — revisão

### 3.1. `businessDaysInMonth` (`src/lib/rh-payroll.ts:120-130`)

```ts
export function businessDaysInMonth(period: string): number {
  const [year, month] = period.split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return 0;
  const days = new Date(year, month, 0).getDate();
  let businessDays = 0;
  for (let day = 1; day <= days; day += 1) {
    const weekday = new Date(year, month - 1, day).getDay();
    if (weekday !== 0 && weekday !== 6) businessDays += 1;
  }
  return businessDays;
}
```
**Problemas (inalterados):**
- Ignora feriados nacionais e pontes.
- Não compensa `Africa/Luanda` — embora, como está em UTC via `Date.UTC`, o sesgo seja já consciente.

**Acção a tomar:** documental apenas; não alterar agora.

### 3.2. `expectedHoursPerDay` (linhas 108-117)

**Problema**: não considera vésperas nem regimes distintos. Não atribui horas diferentes para trabalho em 24/31 dez.

### 3.3. `workedHoursPerDay` (linhas 91-105)

**Problema**: apenas pares ENTRADA→SAIDA; não utiliza tabela de feriados/pontes para subtração.

### 3.4. `rangeStart`/`rangeEnd` (`src/app/api/rh/payroll/runs/route.ts:59-60`)

Invariante.

### 3.5. `RhShift.isNight`, `nightPremiumPercent`; `RhLeaveRequest`; `RhPayslip`

Invariante.

## 4. Recomendações (reconfirmadas)

Sempre que a Etapa B1.1 vier a ser autorizada, proposta estrita a:

| Ficheiro | Mudança | Razão |
|---|---|---|
| `src/lib/calendar/` | **Novo módulo** isolado | Motor nacional puro |
| `src/lib/calendar/generateIteratorOil` | — | Sem ligação com payroll |

- B1.1 não altera `rh-payroll.ts`, endpoints, snapshots da Etapa A, UI.
- Enforcement obrigatório de funcionamento do CI com as novas funções puras + testes.

## 5. Riscos técnicos identificados (inalterados + novos)

1. **Feriados móveis calculados deterministicamente** — implementação deve ter cuidado com Algoritmo de Meeus para Páscoa.
2. **África/Luanda vs UTC** — dados instant guardam-se em UTC mas business context acontece em Luanda.
3. **Conflito regras Nacional/Territorial/Operacional/Individual** — sem invenção de prevalência legal; estruturado para interpretação em cada caso.
4. **Tolerância de ponto não está implementada em nenhuma camada** — precisa de rastrear explicitamente qual a autoridade que a decretou.
5. **Etapa A pode ser impactada** por alterações na suíte se B1.1 for autorizado indevidamente.

## 6. Etapa A — verificações finais

| Verificação | Resultado |
|---|---|
| OFICIAL com ruleset PENDENTE → 403 | INTACTO |
| SIMULAÇÃO sem persistência | INTACTO |
| snapshot `lines` JSON preservado | INTACTO |
| `patch CALCULADO → APROVADO` bloqueia ruleset não VALIDADO | INTACTO |

## 7. Status

- Nenhum ficheiro de código alterado
- Nenhum schema.prisma alterado
- Nenhuma migration criada
- Nenhum commit/merge criado
- Produção intacta

## Histórico de alterações

| Versão | Data | Descrição |
|---|---|---|
| v0.3 | 2026-11-15 | Primeira versão marcando raiz diária após revisão da Lei n.º 11/18 |
| v0.4 | 2026-11-15 | **A.** Vésperas 24/31 dez com exclusão para funcionamento contínuo explicitada; **B.** Semana anterior à ponte marcada como pendente; **C.** Feriados locais articulados a província/município/estabelecimento; **D.** Tolerância de ponto decretada por Executivo OU Governos Provinciais; **E.** Terminologia «interrupção parcial da actividade laboral»; **F.** Quatro camadas explícitas nacional/territorial/operacional/individual com pendência onde conflitos legally driven; **G.** Snapshot melhorado por oito campos reconstrutores |
