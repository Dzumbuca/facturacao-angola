# Arquitectura Técnica — Etapa B1
## Calendário Laboral — Machine RH

**Estado:** documental. **Não executar quaisquer alterações no código nem no schema.**

---

## 1. Camadas aplicacionais

| # | Camada | Responsabilidade | Reutilizável |
|---|---|---|---|
| 1 | Calendário Nacional | Lista fixa + móveis (Carnaval, Sexta Santa) | Sim (singleton) |
| 2 | Datas Comemorativas | 8 datas; não suspendem a actividade | Sim (singleton) |
| 3 | Feriados Locais | Configuráveis por tenant com source de aprovação | Sim (por município) |
| 4 | Tolerâncias de Ponto | Registadas por decreto/despacho | Sim (singleton por evento) |
| 5 | Pontes | Derivadas de feriados à terça/quinta | Sim (computacional) |
| 6 | Vésperas 24/31 dez | Suspensão a partir das 12h30 | Sim (singleton) |
| 7 | Calendário Operacional | Regras internas (contrato, acordo colectivo, RH) | Sim (por tenant) |
| 8 | Escala individual | Turno/horário do trabalhador | Sim (por trabalhador) |

---

## 2. Modelo conceptual (NÃO implementar)

```
CalendarEntry
  id                UUID
  tenantId          UUID?  // null = global; "<tenant>" = tenant-specific
  scope             ENUM[NATIONAL, LOCAL, MEMORIAL, PONTE, TOLERANCE, VESPERA, COMPANY_OPERATIONAL]
  date              date
  name              string
  source            string          // ex.: "Lei n.º 10/11 art. 2.º al. 3" 
  sourceDocument    string?         // texto da norma
  isPublicHoliday   bool
  affectsAllSectors bool
  sectors           string[]?        // se suspensão sectorial
  startsAt          ISO datetime?    // se parcial (ex.: 12h30)
  endsAt            ISO datetime?
  territory         string?          // "national" | "<municipio>" | "<tenant>"
  effectiveFrom     date
  effectiveTo       date?           // períodos históricos
  version           int
  supersededBy      UUID?           // versionamento imutável
  ponteHours        decimal?        // 1.5h se feriado à terça/quinta
  ponteTargetDate   date?
  ponteReason       string?
  notes             text
```

---

## 3. Tipos de entrada

| Tipo | Fonte | Behavior |
|---|---|---|
| NATIONAL_HOLIDAY | Lei 10/11 art. 2.º (Lei 11/18) | Suspensão total |
| LOCAL_HOLIDAY | Lei 10/11 art. 4.º | Suspensão verificada por tenant |
| MEMORIAL_DAY | Lei 10/11 art. 3.º (Lei 11/18) | Apenas actos celebração; não suspende |
| PONTE | Lei 11/18 art. 6.º | Suspensão na véspera e 1h30 no período |
| TOLERANCIA_PONTO | Despacho / diploma | Suspensão decretada |
| VESPERA | Lei 12/23 art. 199.º | Suspensão a partir das 12h30 |
| ORDINARY | dia normal útil | Calculado |

---

## 4. Estratégia de cálculo

`computeWorkdayContext(tenantId, employeeId, day)`:

1. Carregar `RhCalendarEntry` para dia específico (NATIONAL + LOCAL aplicáveis ao tenant + MEMORIAL + TOLERANCIA + PONTE do ano).
2. Filtrar apenas os que são relevantes (`territory` compatível com tenant e employee's municipality).
3. Retornar estrutura:

```ts
{
  date: ISO,
  isHoliday: bool,
  isMemorialDay: bool,
  isPont: bool,
  isTolerance: bool,
  type: ...
  suspendedFrom?: ISO;
  works: bool;
  shiftHours: number;
  compensatoryDay?: ISO;
  source: { name, article, url },
  snapshot: { ... }
}
```

4. Aplicar esta decisão a **todos** os consumidores (folha de cálculo, relatórios de presença, output faltas, output turnos, cálculo extra).

---

## 5. Fuso horário

- Todos os timestamps internos são UTC.
- Calendário usa datas locais (`Africa/Luanda`).
- `rangeStart = new Date('YYYY-MM-01T00:00:00+01:00')`
  - Instancia UTC equivalente ao início do dia laboral em Luanda.
- Para fins de sincronização/cálculos, sempre interpretar em `Africa/Luanda`.
- Não usar offset mágico `3_600_000` (1 hour).

---

## 6. Versionamento de regras

- Um `CalendarEntry` nunca é editado; apenas substituído (`supersededBy`).
- A data `effectiveFrom` é autoritária; a lei aplicável depende da *rubrica* vigente.
- Alterações à Lei 11/18 criando 23 Mar (*Dia da Libertação da África Austral*) aplica-se apenas a partir da sua publicação (2018-09-28). Datas anteriores à 2018 usam a redação anterior.

---

## 7. Isolamento multiempresa

- Tenant A não vê entry de tenant B.
- `territory = "national"` é global (não tenant-specific).
- `territory = "<tenantId>"` é específico.
- `territory = "<municipio>"` pode ser configuração do tenant daquela localidade.
- Feriados nacionais não podem ser desactivados por tenant (controlo de integridade).
- Feriados locais podem ser configurados apenas por tenant.
- POS: a validação completa é obrigatória no momento de aplicação do calendário.

---

## 8. Validação e auditoria

- Toda a utilização do calendário para cálculo salarial ou teia contable deve gerar um audit log (`RhSalaryPeriod.ruleSnapshot`).
- O snapshot deve incluir: data de cálculo, lista de feriados e regras aplicadas, versão do tenant rules.
- Nunca permitir auditoria de alteração em histórico.

---

## 9. Anti-patterns a evitar

1. `Monday-Friday` como hardcoded working days.
2. `new Date(Date.UTC(...) - 3600_000)` — replace.
3. `=== 'domingo'` para decidir feriado.
4. Mutação de feriados nacionais via tenant settings.
5. Tabela de businessDaysInMonth sem feriados.
6. Recepção da data do computador sem tratamento UTC↔local.
7. Calendário hard-coded em código.
8. Funções sem testes com dados 2026.

---

## 10. Convenções

- Todos os testes calendaricos são com calendário de referência independente.
- Use sempre `Africa/Luanda` no frontend e servidor.
- Date calculations sempre em UTC.

---

## 11. Dependências para implementação (e fase de auto-validação)

Fase B1.1:
  - modelo conceptual estável (ler documento)
  - bộ de dados 2026 para testes
  - função `isHoliday(date)` imutável

Fase B1.2:
  - personalizações por tenant (ainda não são necessárias; primeiro implementar só nacionais e pontes)

Fase B1.3:
  - comunitários (feriados locais)

Fase B1.4:
  - sistema de auditoria de regras aplicadas
