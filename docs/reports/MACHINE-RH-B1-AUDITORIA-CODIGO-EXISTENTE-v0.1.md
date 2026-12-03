# Auditoria do Código Existente — B1 (Calendário e Feriados)

## 1. Escopo

Análise de `src/lib/rh-payroll.ts`, `src/app/api/rh/payroll/runs/route.ts`, `prisma/schema.prisma` — em modo auditoria. **Não alterámos nada.**

---

## 2. Apontamentos concretos

### 2.1. `src/lib/rh-payroll.ts` — `businessDaysInMonth` (linhas 120-130)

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

**Problemas encontrados:**
- Não exclui feriados nacionais (Lei 10/11, alterada pela Lei 11/18)
- Não exclui pontes (Lei 11/18 art. 6.º)
- Não exclui vésperas 24/31 dez (Lei 12/23 art. 199.º)
- Não subtrai datas feriadas/segunda-feira-nulas
- Aceita apenas `0` (domingo) e `6` (sábado) como não-úteis
- Não aceita parâmetros; não é configurável; não é auditável
- Não integra com permissões locais ou tenants

**Não é seguro usar para cálculos de dias úteis sem reteste com dados 2026.**

### 2.2. `expectedHoursPerDay` / `workedHoursPerDay` — linhas 91-117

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

**Problemas encontrados**:
- Não considera feriados/pontes/vésperas
- Assume que dias-padrão são sempre o same shift
- Error-prone para escalas diferentes (noturno, rotativo)

### 2.3. `src/app/api/rh/payroll/runs/route.ts` — linhas 59-60

```ts
const rangeStart = new Date(Date.UTC(year, monthNumber - 1, 1, 0) - 3_600_000);
const rangeEnd   = new Date(Date.UTC(year, monthNumber,   1, 0) - 3_600_000);
```

**Problemas encontrados**:
- Hard-coded offset `3_600_000` (1 hora)
- Não declarativo nem autoexplicativo
- Não tolerante a alteração de regras temporais

**Recomendação**:
```ts
const rangeStart = new Date(`${period}-01T00:00:00+01:00`);
const nextMonth = ... // compute safely
const rangeEnd   = new Date(`${nextMonth}-01T00:00:00+01:00`);
```

### 2.4. `RhShift.preview` … `RhEmployee → RhShift` (linha 2854)

- `RhShift.isNight` + `RhShift.nightPremiumPercent` — usado em payroll legado. O corte entre turnos rotativos e nocturno deriva de Lei art. 162.º vs art. 182.º.
- **Confirmação face a art. 182.º + art. 162.º n.º 2** — manter bloqueio no crítico.

---

## 3. Dependências com Etapa A

- `runs/route.ts` (POST) — NOVO: após autorização, stage B1 substitui/arquiteta `businessDaysInMonth` para usar a nova função com feriados.
- `processRhPayrollRun` amortiza deductions apenas em modo OFICIAL (fluxo da Etapa A não afeta).
- `RunPOST` guarda snapshot `RhPayslip.lines` — extensão para suportar componentes de B1 (extra ao sistema actual).

---

## 4. Dependências jurídicas identificadas

| Ponto | Prioridade | Fonte |
|---|---|---|
| Incidência INSS por componente | Alta | DP 227/18 — texto oficial completo |
| Férias trabalhadas em feriado oficial — compensação | Alta | Lei 10/11 art. 8.º |
| Férias em jornada contínua | Alta | Lei 12/23 art. 195.º-200.º |
| Tratamento fiscal de pago em véspera de Natal/Ano Novo | Média | Lei 12/23 art. 199.º |
| Combináveis de feriados nacionais 2027 vs 2028 | Média | Lei 10/11 (cálculo de Páscoa) |

---

## 5. Riscos ao introduzir calendário

1. **Bug em data móvel** — Páscoa errada afectar dezenas de folhas
2. **Escalada de testes** — calendário errado afecta cálculos em massa
3. **Interferência com Etapa A** — perdas/superposições gerenciados por enforcement actual
4. **Integração com `RhLeaveRequest`** — férias de tratamento separado; B1 não deve entrelaçar directamente (as Férias serão B4)
5. **Incerteza de ponto** — municípios podem adicionar feriados sem notificação

---

## 6. Recomendações

1. **Implementar primeiro apenas funções puras**: `isHoliday(date)`, `computeWorkdayContext(id=ctx)`.
2. **Integração posterior com `runs/route.ts`**, respeitando Etapa A intacta.
3. **Tabela robusta de tests 2026-2030** com todos os feriados móveis e pontes.
4. **Snapshot expandido** para B1: adicionar `calendarRulesApplied[]` ao JSON.
5. **Local Luanda/Africa** temporalmente testable.
6. **Do not introduce to prod before authorisation**.
