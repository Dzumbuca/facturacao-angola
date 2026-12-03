# Arquitectura Técnica — Etapa B1 v0.3
## Calendário Laboral — Machine RH

**Estado:** Documental.

---

## 1. Princípios

1. Determinismo
2. Versionamento imutável — `supersededBy`
3. Africa/Luanda como fuso horário oficial
4. Separação calendário legal vs. operacional
5. Rastreabilidade
6. Snapshot audit-ready
7. Multi-tenant com isolamento por `tenantId`
8. Funções puras; não dependem de produção

## 2. Camadas

| Camada | Responsabilidade | Origem |
|---|---|---|
| L1 Calendário Nacional | Lei 10/11 + Lei 11/18 | Lei 10/11 art. 2.º, Lei 11/18 |
| L2 Datas Comemorativas | 8 datas; sem suspensão | Lei 11/18 art. 3.º |
| L3 Feriados Locais | Por tenant | Lei 10/11 art. 4.º |
| L4 Pontes | Terça→Seg; Quinta→Sex | Lei 11/18 art. 6.º (redacção de substituição à Lei 10/11 — LEI 10/11 original: domingo→segunda, proibido) |
| L5 Tolerância de Ponto | Decreto presidencial | Lei 10/11 art. 5.º |
| L6 Vésperas 24/31 dez | A partir das 12h30 | Lei 12/23 art. 199.º |
| L7 Calendário Operacional | Empresa | Empresa/colectivo |
| L8 Escala Individual | Trabalhador | Contrato |

## 3. Texto consolidado de ponte — Lei 11/18, artigo 6.º

> «ARTIGO 6.º» (Ponte)
> 1. Quando o dia de feriado nacional coincidir com o dia de Terça ou Quinta-feira, há lugar à suspensão da actividade laboral no dia útil anterior ou no dia imediatamente a seguir, respectivamente, Segunda ou Sexta-feira.
> 2. A suspensão da actividade laboral nos dias referidos no número anterior dá lugar a denominada «Ponte».
> 3. Na semana que anteceder a ponte é acrescida uma hora e meia diária no período normal de trabalho.

**Nenhuma excepção**. A Lei n.º 11/18 (28-Set-2018) substitui o artigo 6.º da Lei n.º 10/11 com as regras acima.

## 4. Modelo conceptual (não implementado)

```
CalendarEntry
  id                uuid
  tenantId          uuid?             // null = global
  scope             enum["NATIONAL_HOLIDAY","LOCAL_HOLIDAY","MEMORIAL_DAY","PONTE","TOLERANCIA_PONTO","VESPERA","OPERATIONAL"]
  date              date
  name              string
  source            string
  sourceDocumentUrl string?
  isPublicHoliday   bool
  affectsSector     bool
  sectors           string[]?
  startsAt          timestamptz?
  endsAt            timestamptz?
  sourceVersion     int
  supersededBy      uuid?
  effectiveFrom     date
  effectiveTo       date?
  ponteSourceDate   date?
  ponteExtraHours   decimal?          // 1.5h
  notes             text
```

## 5. Fuso horário Africa/Luanda — regra fundamental

```
rangeStart = new Date(`${period}-01T00:00:00+01:00`)
rangeEnd   = new Date(`${nextMonth}-01T00:00:00+01:00`)
```

E.g.:
```ts
const rangeStart = new Date('2026-03-01T00:00:00+01:00'); // 2026-02-28T23:00:00Z
const rangeEnd   = new Date('2026-04-01T00:00:00+01:00'); // 2026-03-31T23:00:00Z
```

**Não usar** `new Date(Date.UTC(…) - 3_600_000)`. Eliminar constantes de 1 hora do código.

## 6. Determinismo em cálculos de dias úteis

```ts
computeWorkdayContext(date, tenant, employee): WorkdayContext
```

- Fills holidays nacional + local pertinentes.
- Identifica ponte aplicada se feriado coincide com terça/quinta.
- Proveniência da fonte documentada.

## 7. Anti-patterns

- `businessDaysInMonth` ignorar feriados
- `timeZone` do sistema do dispositivo / servidor em vez de Africa/Luanda
- `new Date()` no tempo de execução do cálculo
- Pontes condicionadas a excepções não legisladas

## 8. Testes da arquitectura (futuro)

- Entrada determinística ⇒ saída idêntica
- Calendário 2026 com todas as pontes
- Tools de comparação: `diff-pt` / `compare-spectra`

## 9. Implementações propostas (documentação futura)

| Função | Tipo | Retorno |
|---|---|---|
| `getLuandaDateToday()` | query | `YYYY-MM-DD` |
| `getHolydaysForMonth(period, tenant, region)` | query | `CalendarEntry[]` |
| `isHolidayBy(date)` | predicate | `CalendarEntry?` |
| `ponteForHoliday(date)` | compute | `CalendarEntry?` |
| `normalHoursPerWeek(employee)` | config | `number` |
| `snapshotCalendarUsed(...)` | persist | `CalendarEntryLoans[]` |
