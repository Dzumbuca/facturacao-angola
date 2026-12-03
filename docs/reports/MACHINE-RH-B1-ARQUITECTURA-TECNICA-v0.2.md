# Arquitectura Técnica — Etapa B1 v0.2
## Calendário Laboral — Machine RH

**Estado:** Documental. Nenhum código implementado nesta fase.

---

## 1. Princípios

1. Determinismo — dados idênticos ⇒ resultados idênticos.
2. Versionamento imutável — datas aplicadas nunca são editadas; apenas substituídas (`supersededBy`).
3. Separação calendário legal vs. operacional.
4. Rastreabilidade de origem de cada evento.
5. Snapshot audit-ready por cada processamento salarial.
6. Multi-tenant com isolamento por `tenantId`.
7. Africa/Luanda como referência temporal.
8. Funções puras e testáveis sem dependência de dados reais.

## 2. Camadas (coerentes com Especificação Funcional v0.2)

| Camada | Responsabilidade | Origem |
|---|---|---|
| L1 Calendário Nacional | Lista fixa + datas móveis | Lei 10/11 art. 2.º + Lei 11/18 |
| L2 Datas Comemorativas | 8 datas; não suspendem | Lei 10/11 art. 3.º (Lei 11/18) |
| L3 Feriados Locais | Por tenant | Lei 10/11 art. 4.º |
| L4 Pontes | Derivadas dinamicamente | Lei 11/18 art. 6.º |
| L5 Tolerâncias de Ponto | Por decreto/despacho | Lei 10/11 art. 5.º |
| L6 Vésperas 24/31 dez | A partir das 12h30 | Lei 12/23 art. 199.º |
| L7 Calendário Operacional | Empresa | Empregador/colectivo |
| L8 Escala Individual | Por trabalhador | Contrato individual |

## 3. Modelo conceptual (não implementado)

```
CalendarEntry
  id                uuid
  tenantId          uuid?             // null = global
  scope             enum["NATIONAL_HOLIDAY","LOCAL_HOLIDAY","MEMORIAL_DAY","PONTE","TOLERANCIA_PONTO","VESPERA","OPERATIONAL"]
  date              date              // dia civil em Luanda
  name              string
  source            string            // "Lei n.º 10/11, art. 2.º, al. c)"
  sourceDocumentUrl string?
  isPublicHoliday   bool
  affectsSector     bool              // true só para feriado local ou tolerância
  sectors           string[]?         // se sectorialmente restrito
  startsAt          timestamptz?      // se suspensivo parcial (12h30 para vésperas)
  endsAt            timestamptz?
  sourceVersion     int
  supersededBy      uuid?             // histórico imutável
  effectiveFrom     date
  effectiveTo       date?
  ponteSourceDate   date?             // quando gerar ponte a partir de feriado à terça/quinta
  ponteExtraHours   decimal?          // 1.5 h na semana anterior
  notes             text
```

## 4. Estrutura de domínio

```ts
type WorkdayContext = {
  date: string; // ISO date (Luanda local)
  utcInstant: string; // para queries
  isNationalHoliday: boolean;
  isLocalHoliday: boolean;
  isMemorialDay: boolean;
  isPonte: boolean;
  ponteSourceDate?: string;
  isTolerance: boolean;
  isVesperaAfternoon: boolean;
  expectedWorkday: boolean;
  expectedHours: number;
  compensationRule?: 'none' | 'one-day-of-pay' | 'one-day-of-rest' | 'both';
  sourceRulesApplied: Array<{ scope, name, source, article }>;
};
```

## 5. Fuso horário `Africa/Luanda`

Próximos estados a evitar:

- Misturar `Date.UTC` com `Africa/Luanda` sem explicitar as conversões.
- Usar offset mágico fixo `−3_600_000` ou `.getTimezoneOffset()` do computador de execução.
- Comparar `DateTime` Prisma (UTC) com strings sem timezone indicado.

Regra correcta:

1. Definir `Africa/Luanda` como referência temporal da aplicação — constante explícita e imutável.
2. Em cálculos de datas civis (dias de feriado, dias úteis) sempre usar `Africa/Luanda`.
3. Conversão para UTC apenas ao consultar `RhTimeEntry.occurredAt` (que é gravado como `DateTime` UTC).
4. Limites mensais:
   - `periodStart = new Date('2026-01-01T00:00:00+01:00')` (in UTC: `2025-12-31T23:00:00Z`)
   - `periodEnd   = new Date('2026-02-01T00:00:00+01:00')` (in UTC: `2026-01-31T23:00:00Z`)
5. Testes verificar 00:00 Luanda equivalem a 23:00 UTC anterior.
6. Nunca assumir que o servidor está dentro de Africa/Luanda; referência a can be FSO no browser ou Node.

## 6. Determinismo em cálculos de dias úteis

`computeWorkdayContext(dateL, tenant, employee)` deve devolver:

```
{
  isWorkingDay: boolean,
  hoursExpected: number,
  applicableRules: [...],
  compensations: [...],
  suspensionReason: string?,
}
```

### 6.1. Argumentos

```
assertContext(date, tenant, employee) — returns at the snapshot level via tenant rules and employee scale
```

### 6.2. Regras de aplicação

1. Consultar `RhCalendarEntry` filtrando por `scope`, `date` e `tenantId` → excepto NATIONAL_HOLIDAY que é `tenantId=null`.
2. Cruzar com `employee.scale` (se `model RhEmployee.shift` ou period detalhar de outra forma).
3. Computar expectedHours:
   - Horário normal: 8h (padrão lei)
   - Turno específico: conforme horário emp
4. Identificar férias de obra específica (B1 alem de férias) para não computar noite/ferido em hora extra.
5. Retornar o contexto serializável (para persistir em snapshot)

## 7. Versionamento e isolamento

- `CalendarEntry` nunca editar. `supersededBy` → nova versão.
- Cada snapshot deve referenciar `CalendarEntry.version`.
- Tenant isolado: `tenantId = '<tenant>'`; nacional = `null`.
- Feriados comemorativos não podem ser configurados como `LOCAL_HOLIDAY` sem outra aprovação; não são feriados em sentido técnico.
- Compatibilidade histórica: alterações legais aplicam-se desde a data de publicação; períodos anteriores mantêm a regra anterior.

## 8. Propostas de funções puras (sem código)

| Função | Tipo | Retorno |
|---|---|---|
| `getLuandaDateToday()` | query | `YYYY-MM-DD` |
| `getHolyDay(date, tenant)` | lookup | `CalendarEntry?` |
| `isBusinessDay(date, tenant)` | predicate | boolean |
| `isNationalHoliday(date)` | predicate | `CalendarEntry[]` |
| `isTolerance(date, tenant)` | predicate | `CalendarEntry[]` |
| `ponteForHoliday(date)` | compute | `CalendarEntry?` |
| `computeWorkdayContext(lst)` | query | `WorkdayContext` |
| `parseIntlizYearsISO()` | map | `CalendarEntry[]` |

Todas testáveis sem dados reais de produção.

## 9. Anti-patterns

- `businessDaysInMonth` actual ignora feriados (não utilizar como está)
- Datas do computador sem timezone handling
- Hard-coded `2026` a ser utilizada para cálculos; sempre parâmetro
- `getDay()` em cálculos sem consideração de Africa/Luanda
- Mutar feriados nacionais por tenant
- Misturar férias (B4) com feriados (B1) nos mesmos componentes
