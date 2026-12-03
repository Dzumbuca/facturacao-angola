# Etapa B1.1 — Âmbito Restrito
## Machine RH — Calendário Laboral e Feriados

| Campo | Valor |
|---|---|
| Versão | v0.1 |
| Data | 2026-11-15 |
| Projecto | Machine RH |
| Estado | Documental. **Não implementar sem autorização.** |
| Dependência superior | B1 — módulo de calendário |

---

## 1. Objecto

A B1.1 consiste **apenas** na criação de um módulo de calendário puro e testável:

- gerador de calendário anual para Angola (nacional + datas comemorativas);
- cálculo de pontes;
- cálculo de datas móveis (Carnaval, Sexta-Feira Santa);
- tolerâncias de ponto representadas como entidades, sem ligação a UI/processamento;
- testes unitários determinísticos.

**Não constitui autorização para ligar o calendário ao processamento salarial.**

## 2. Escopo proibido para B1.1

| Item | Motivo |
|---|---|
| Alterar `src/lib/rh-payroll.ts` | Fora do âmbito B1.1 |
| Alterar `src/app/api/` (rotas, controllers) | Fora do âmbito B1.1 |
| Alterar `src/components/rh/` (UI suporta Etapa A) | Fora do âmbito B1.1 |
| Alterar `prisma/schema.prisma` | Fora do âmbito B1.1 |
| Criar migrations | Fora do âmbito B1.1 |
| Alterar `RhShift`, `RhLeaveRequest`, `RhHoliday` | Fora do âmbito B1.1 |
| Alterar integrações com folha de cálculo | Fora do âmbito B1.1 |
| Adicionar snap `lines.calendarSnap` ao processamento | Snapshot só depois da B1.2/B1.3 |
| Alterar `runs/route.ts` | Fora do âmbito B1.1 |
| Alterar "payroll-manager.tsx" | Fora do âmbito B1.1 |
| Adicionar colunas a `RhPayslip` | Fora do âmbito B1.1 |

## 3. Escopo permitido para B1.1

| Item | Detalhe |
|---|---|
| Criar `src/lib/calendar/` | Módulo isolado novo |
| Criar `src/lib/calendar/generateHolidays.ts` | Gerador de feriados nacionais para um ano |
| Criar `src/lib/calendar/generatePontes.ts` | Calculador de pontes após feriado |
| Criar `src/lib/calendar/generateMemorialDays.ts` | Gerador das 8 datas comemorativas |
| Criar `src/lib/calendar/dateUtils.ts` | Cálculo determinístico de Páscoa e datas móveis |
| Criar `src/lib/calendar/africaLuanda.ts` | Constantes: `Africa/Luanda`; conversões UTC↔local |
| Criar `src/lib/calendar/types.ts` | Tipos `CalendarEntry`, `WorkdayContext` |
| Criar `src/lib/calendar/holidayRules.ts` | Regras legais estáticas |
| Criar `tests/calendar/*.test.ts` | Testes unitários sintéticos |
| Documentação das funções puras | No próprio código (TSDoc) |

## 4. Funcionalidades permitidas em B1.1

### 4.1. Funções puras

| Função | Argumentos | Retorno |
|---|---|---|
| `getNationalHolidays(year)` | `number` | `CalendarEntry[]` |
| `getMemorialDays(year)` | `number` | `CalendarEntry[]` |
| `getBridges(holidays)` | `CalendarEntry[]` | `CalendarEntry[]` |
| `computeEastern(year)` | `number` | `Date` (algoritmo de Meeus) |
| `getFullAngolaCalendar(year)` | `number` | `CalendarEntry[]` |
| `isNationalHoliday(date, entries)` | `Date, CalendarEntry[]` | `boolean` |
| `isLocalInLuanda(date)` | `Date` | `boolean` |
| `isPont(date, entries)` | `Date, CalendarEntry[]` | `boolean` |
| `getExpectedShiftHours(date, employee, entries)` | `Date, Employee, CalendarEntry[]` | `number` |
| `formatRollup(date, entries)` | `Date, CalendarEntry[]` | `WorkdayContext` |

### 4.2. Testes sintéticos obrigatórios

| # | Teste |
|---|---|
| 1 | 2026 dias completos: Jan 20, Fev 17, Mar 21, Abr 21, Mai 20, Set 20, Dez 22 |
| 2 | Carnaval 2026 = 17 Fev (terça-feira) |
| 3 | Sexta-Feira Santa 2026 = 3 Abr (sexta-feira) |
| 4 | 23 Mar 2026 = segunda (Lei 11/18 art. 2.º al. d)) |
| 5 | 17 Set 2026 = quinta — não gera ponte (art. 6.º § 1 — quinta) — espera-se ponte em 18 Set |
| 6 | Ponte 2 Jan 2026 (quinta → sexta) |
| 7 | Ponte 16 Fev 2026 (terça → segunda anterior) |
| 8 | Ponte 18 Set 2026 (quinta) |
| 9 | 8 Mar 2026 = domingo — não gera ponte |
| 10 | Semana anterior à ponte de 18 Set = 12–16 Set — 1h30/dia |
| 11 | Africa/Luanda: `new Date("2026-01-01T00:00:00+01:00").toISOString() === "2025-12-31T23:00:00.000Z"` |
| 12 | Testes com calendários de 2026–2030 (algoritmo de Páscoa Genealogy) |
| 13 | 5 iterações de determinismo: chamar `getFullAngolaCalendar` 5x ⇒ mesma lista exact |
| 14 | Testes são com `--environment=node` (sem dependência de browser) |

## 5. Separação de responsabilidades

### 5.1. Calendário puro (B1.1)

```ts
getFullAngolaCalendar(year: number): CalendarEntry[]
// 100% determinístico. 100% offline. 100% sem DB.
```

### 5.2. Acesso a dados / tenant (B1.2 — não B1.1)

```ts
getLocalHolidaysForTenant(tenantId: string, year: number): CalendarEntry[]
getTolerancesForTenant(tenantId: string, year: number): CalendarEntry[]
// Estes acedem a dados. Não pertencem à B1.1.
```

### 5.3. Integração com payroll / snapshot (B1.3+ — não B1.1)

```ts
attachCalendarToProcessingJob(rhPayrollRunId: string): Promise<SnapshotId>
// Proibido em B1.1.
```

## 6. Snapshot (não implementado em B1.1)

```json
// Exemplo APENAS ilustrativo (não declarar no B1.1):
"calendarSnapshot": {
  "generatedAt": "...",
  "version": 1,
  "rulesetVersion": "2026-11-15",
  "applicableRules": [...]
}
```

**B1.1 não adiciona a `lines` nada.**

## 7. Limites de aceite

1. **Nada** no cálculo salarial mudará.
2. **Nada** na UI será alterado.
3. **Nada** na base de dados (schema, migrations, registros).
4. Todas as funções são puras (sem IO).
5. Todos os testes passam sem servidor.
6. Cobertura alvo ≥ 90% das funções em `src/lib/calendar/`.
7. Performance: `getFullAngolaCalendar(2026)` < 10 ms em máquina típica.

## 8. Dependências

- **Nenhuma** dependência de produção.
- **Nenhuma** alteração em Etapa A.
- **Nenhuma** alteração em schema.prisma.

## 9. Riscos e mitigações

| Risco | Mitigação |
|---|---|
| Páscoa mal calculada | Implementar algoritmo de Meeus e testar 2026, 2027, 2028, 2029, 2030 |
| Africa/Luanda vs UTC | Conjunto de testes com pares de conversões explícitos |
| Tamanho do uniforme de testes | Sintéticos apenas; sem fixtures da produção |
| Contaminação cruzada com payroll hooks | Proibido em B1.1 |

## 10. Critérios de autorização para B1.1

B1.1 só deve ser iniciada após:

1. ☐ Confirmação explícita do utilizador para iniciar B1.1
2. ☐ Escolha de branch (sugestão: `feat/rh-calendario-b1-1`)
3. ☐ Confirmação de que a B1.1 **não** tocará em processamento salarial
4. ☐ Aceitação destes documentos como escopo contratual

## 11. Recomendação

Prioridade 1: verificar aqui se a especificação B1.1 não autoriza nada além do calendário puro. Concordar ou corrigir antes de autorizar implementação.
