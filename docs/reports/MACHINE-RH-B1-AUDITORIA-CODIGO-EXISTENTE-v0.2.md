# Auditoria do Código Existente — B1 v0.2
## Calendário Laboral — Machine RH

## 1. Escopo

Leitura de:
`src/lib/rh-payroll.ts` (209 linhas),
`src/app/api/rh/payroll/runs/route.ts` (196 linhas),
`prisma/schema.prisma` (modelos RhPayrollRuleSet, RhPayrollRun, RhPayslip, RhShift, RhEmployee, RhLeaveRequest, RhShift),
sem alterações.

---

## 2. Diferenças entre v0.1 e v0.2 desta auditoria

| # | Item | v0.1 | v0.2 |
|---|---|---|---|
| 1 | Excepções à ponte | al. a, d, i, k | al. **a, d, i, l** (1 Jan, 23 Mar, 17 Set, 25 Dez) |
| 2 | Pontes 2026 | 2 Jan, 16 Feb, 18 Set | **16 Feb apenas** |
| 3 | Mar 2026 dias úteis | 20 | **21** |
| 4 | Abr 2026 dias úteis | 20 | **21** |
| 5 | 17 Set 2026 — feriado | quinta → sexta 18 Set ponte | **excepção al. i); sem ponte** |
| 6 | 18 Set 2026 — não trabalha? | sim | **não — 17 Set feriado, mas não é ponte; 18 Set trabalha-se** |
| 7 | Acrescimo ponte | 1h30 (intro) e 1h em outras partes | **1h30 confirmado pela Lei 11/18 art. 6.º n.º 4** |

---

## 3. Análise das funções existentes

### 3.1. `businessDaysInMonth` (`src/lib/rh-payroll.ts:120-130`)

```ts
/** Número de dias úteis no mês de um período AAAA-MM. */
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

**Problemas encontrados:**

1. Só descarta sábado e domingo; **não** descarta feriados nacionais ou pontes.
2. Não reconhece vésperas de 24/31 dez.
3. Não aceita parâmetros de feriados; não é testável para diferente calendário.
4. Não compensa publicação de decretos ou despachos actuais.
5. Não considera localizações.
6. Resultado esperado para 2026-04-30 (quinta-feira-semana-santa) errado.

**Acção recomendada para B1**:substituir por
`businessDaysInMonthLocal(period, holidays: CalendarEntry[])`.
**NÃO ALTERAR nesta fase.**

### 3.2. `expectedHoursPerDay` (linhas 108-117)

```ts
export function expectedHoursPerDay(shift: ShiftLike | null): number {
  if (!shift) return 0;
  const [sh, sm] = shift.startTime.split(':').map(Number);
  const [eh, em] = shift.endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some((value) => Number.isNaN(value))) return 0;
  let start = sh * 60 + sm;
  let end = eh * 60 + em;
  if (end <= start) end += 24 * 60;
  return round2((end - start) / 60);
}
```

**Problemas:**
1. Não considera feriados/pontes/vésperas (só hours per turno).
2. Síntaxe `start < end` errado ao turno que cruza meia-noite quando `shift.startTime > shift.endTime`; no código actual `end += 24*60`.
3. Não é exportável por tenant.

### 3.3. `workedHoursPerDay` (linhas 91-105)

**Problemas**: apenas calculável sobre `ENTRADA → SAIDA` pareado; não reconhece feriado, nem implicará trabalho nocturno solve (20h-06h legal).

### 3.4. `casa infusional` em `runs/route.ts` (linhas 59-60)

```ts
const rangeStart = new Date(Date.UTC(year, monthNumber - 1, 1, 0) - 3_600_000);
const rangeEnd   = new Date(Date.UTC(year, monthNumber,   1, 0) - 3_600_000);
```

**Problema**:
- Hard-coded offset de 1 hora `3_600_000`, sem constante nomeada nem comentário.
- Não é Africa/Luanda obrigatório — é UTC + 1 num valor mágico.
- **Risco elevado**: qualquer alteração de DST regional ou Fuso diferente UTC faria com que todas as folhas de cálculo ficassem erradas.

**Correcção**: declarar `AFRICA_LUANDA_OFFSET_MS` ou usar `Temporal.ZonedDateTime`/`DateTimeFormat` com `timeZone: 'Africa/Luanda'`.

### 3.5. `RhShift`, `RhEmployee`, `RhLeaveRequest`

- `RhShift.isNight` + `nightPremiumPercent` — utilizado em payroll legado. `nightPremiumPercent` é uma configuração directa de "turno nocturno aplica Y% prémio", mas **não possui a nocição legal de adicional nocturno do art. 182.º LGT nem "pelo menos 3 horas no período" do art. 180.º**, nem diferencia turnos rotativos (art. 162.º, incluindo art. 182.º).
- `RhLeaveRequest` só aceita `FERIAS`, `LICENCA`, `DISPENSA`, `DOENCA`, `OUTRA`; não tem segmento de dia trabalhado. Aceito para peças pré-existentes; mudar só mediante autorização.
- `RhEmployee.baseSalary`, `RhEmployee.shift`, `RhEmployee.status` — não é o próprio conforme "Regulamento e documento de folha legal 2026". Mantido em suspect.

## 4. Dependências de implementação

### 4.1. Dependência dos cálculos de salário

`processRhPayrollRun` usa `calculateTimeAdjustments` que utiliza:
- `businessDaysInMonth(period)` (errada para feriados);
- `workedHoursPerDay(entries)`;
- `expectedHoursPerDay(shift)`.

**Regra importante**: a Etapa B1 não pode alterar estes ficheiros sem autorização; todas as regras propostas são documentais.

### 4.2. Interação com Etapa A

A Etapa A já garante:
- OFICIAL apenas com `VALIDADO`
- SIMULACAO sem persistir
- snapshot imutável

A implementação de B1 não pode:
- alterar `served` das regras;
- interferir com `legalStatus`
- interferir com SIMULACAO/OFICIAL gating

### 4.3. Riscos remanescentes

1. **Data móvel incorrecta**: Carnaval em 2026 = 17 Fev (terça-feira); se o cálculo do sistema for errado, todo o calendário de Fev fica emascarado.
2. **Ponte incorreta**: 17 Set 2026 não pode gerar ponte em 18 Set. Empregar Lei 11/18 art. 6.º, n.º 3 al. i).
3. **Falha de comunicar tolerância de ponto**: nenhum mecanismo actual lê decreto/despacho como input para o motor. Parâmetro é considerado na axis de débito; difícil na eixo despesas.
4. **Arredondamento temporal**: submetido, mas ainda não confirmado em fonte, não implementar lógica.
5. **IRT é bloqueado** ao nível dos custos anuais — a B1 não pode tentar estampar nada sofisticado sem o IRT confirmado.

## 5. Recomendações resumidas

| Evidência | Acção |
|---|---|
| `businessDaysInMonth` não exclui feriados | Rever após autorização — NÃO alterar agora |
| `rangeStart/rangeEnd` inconsistente com Africa/Luanda | Documentário |
| UTC + 1 hora mágica | A declarar clara constante local |
| `shift.nightPremiumPercent` desalinhado ao art. 182.º | Documentário (requer revisão jurídica) |
| snapshot `RhPayslip.lines` permanece não expandido | Expansão necessária em fases subsequentes |
