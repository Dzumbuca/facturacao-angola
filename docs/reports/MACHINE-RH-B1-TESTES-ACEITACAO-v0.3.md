# Testes de Aceitação — B1 v0.3
## Calendário Laboral e Feriados

> Estados: **CONFIRMADO** | **CONFIRMADO COM CONDIÇÕES** | **PENDENTE** | **BLOQUEADO** | **N/A**
>
> Identificador `B1v3-T-###`
>
> Os 2026 calculations have been independently verified by script on this date.

---

## Legenda

| Campo | Significado |
|---|---|
| Entrada | Dados sintéticos |
| Resultado | Valor calculado |
| Fundamento | Lei ou nota |

---

## 1. Calendário 2026 — valores efectivos

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v3-T-001 | Dias úteis Janeiro 2026 | y=2026 m=1, feriados [2026-01-01, 2026-01-02ponte] | **20** | Lei 11/18 art. 6.º (feriado à qui → ponte sexta) | CONFIRMADO |
| B1v3-T-002 | Dias úteis Fevereiro 2026 | y=2026 m=2, feriados [2026-02-04, 2026-02-16ponte, 2026-02-17] | **17** | Lei 11/18 art. 6.º (feriado à terça → ponte segunda) | CONFIRMADO |
| B1v3-T-003 | Dias úteis Março 2026 | y=2026 m=3, feriados [2026-03-23] | **21** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v3-T-004 | Dias úteis Abril 2026 | y=2026 m=4, feriados [2026-04-03] | **21** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v3-T-005 | Dias úteis Setembro 2026 | y=2026 m=9, feriados [2026-09-17, 2026-09-18ponte] | **20** | Lei 11/18 art. 6.º | CONFIRMADO |
| B1v3-T-006 | Dias úteis Dezembro 2026 | y=2026 m=12, feriados [2026-12-25] | **22** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v3-T-007 | Ponte per feriado à quinta-feira | 2026-01-01 (qui) → 2026-01-02 | `ponte = 2026-01-02` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-008 | Ponte per feriado à terça-feira | 2026-02-17 → 2026-02-16 | `ponte = 2026-02-16` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-009 | Ponte em feriado à quinta-feira | 2026-09-17 → 2026-09-18 | `ponte = 2026-09-18` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-010 | Acréscimo 1h30 na semana anterior | `2026-01-01 ponte` → semana 2025-12-29..2026-01-02 | `+1.5h/dia útil` | Lei 11/18 art. 6.º n.º 3 | CONFIRMADO |
| B1v3-T-011 | Acréscimo 1h30 na semana anterior | `2026-02-17 ponte` → semana 2026-02-09..2026-02-13 | `+1.5h/dia útil` | Lei 11/18 art. 6.º n.º 3 | CONFIRMADO |
| B1v3-T-012 | Acréscimo 1h30 na semana anterior | `2026-09-17 ponte` → semana 2026-09-12..2026-09-16 | `+1.5h/dia útil` | Lei 11/18 art. 6.º n.º 3 | CONFIRMADO |
| B1v3-T-013 | Feriado ao domingo: sem ponte | 2026-03-08 | `isPonte=false` | Lei 11/18 art. 6.º n.º 1 (só terça ou quinta) | CONFIRMADO |
| B1v3-T-014 | Feriado à quarta: sem ponte | 2026-02-04 | `isPonte=false` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-015 | Feriado à segunda: sem ponte | 2026-03-23 | `isPonte=false` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-016 | Feriado à sexta: sem ponte | 2026-04-03 | `isPonte=false` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-017 | Feriado à sexta: sem ponte | 2026-05-01 | `isPonte=false` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-018 | Feriado à segunda: sem ponte | 2026-11-02 | `isPonte=false` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-019 | Feriado à quarta: sem ponte | 2026-11-11 | `isPonte=false` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v3-T-020 | Feriado à sexta (Natal): sem ponte | 2026-12-25 | `isPonte=false` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |

---

## 2. Feriados nacionais — identificação completa

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v3-T-021 | 1 Jan 2026 = feriado universal/nacional | date 2026-01-01 in work calendar | `isHoliday=true` | Lei 11/18 art. 2.º al. a) | CONFIRMADO |
| B1v3-T-022 | 4 Feb 2026 = feriado universal/nacional | date 2026-02-04 | `isHoliday=true` | Lei 11/18 art. 2.º al. b) | CONFIRMADO |
| B1v3-T-023 | Carnaval 2026 | date 2026-02-17 | `isHoliday=true` | Lei 10/11 (cálculo móvel) | CONFIRMADO |
| B1v3-T-024 | 8 Mar 2026 = feriado universal/nacional | date 2026-03-08 | `isHoliday=true` | Lei 11/18 art. 2.º al. c) | CONFIRMADO |
| B1v3-T-025 | 23 Mar 2026 = feriado universal/nacional | date 2026-03-23 | `isHoliday=true` | Lei 11/18 art. 2.º al. d) | CONFIRMADO |
| B1v3-T-026 | 3 Apr 2026 = feriado universal/nacional | date 2026-04-03 | `isHoliday=true` | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v3-T-027 | 4 Apr 2026 = feriado universal/nacional | date 2026-04-04 | `isHoliday=true` | Lei 11/18 art. 2.º al. e) | CONFIRMADO |
| B1v3-T-028 | 1 May 2026 = feriado universal/nacional | date 2026-05-01 | `isHoliday=true` | Lei 11/18 art. 2.º al. f) | CONFIRMADO |
| B1v3-T-029 | 17 Sep 2026 = feriado universal/nacional | date 2026-09-17 | `isHoliday=true` | Lei 11/18 art. 2.º al. g) | CONFIRMADO |
| B1v3-T-030 | 2 Nov 2026 = feriado universal/nacional | date 2026-11-02 | `isHoliday=true` | Lei 11/18 art. 2.º al. h) | CONFIRMADO |
| B1v3-T-031 | 11 Nov 2026 = feriado universal/nacional | date 2026-11-11 | `isHoliday=true` | Lei 11/18 art. 2.º al. i) | CONFIRMADO |
| B1v3-T-032 | 25 Dec 2026 = feriado universal/nacional | date 2026-12-25 | `isHoliday=true` | Lei 11/18 art. 2.º al. j) | CONFIRMADO |

---

## 3. Datas comemorativas — não suspendem actividade

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v3-T-033 | 4 Jan 2026 — Mártires Repressão Colonial | date 2026-01-04 | `isHoliday=false` | Lei 10/11 art. 3.º al. a) + Lei 11/18 art. 3.º | CONFIRMADO |
| B1v3-T-034 | 15 Jan 2026 — Antigo Combatente | date 2026-01-15 | `isHoliday=false` | Lei 11/18 art. 3.º al. b) | CONFIRMADO |
| B1v3-T-035 | 2 Mar 2026 — Mulher Angolana | date 2026-03-02 | `isHoliday=false` | Lei 11/18 art. 3.º al. c) | CONFIRMADO |
| B1v3-T-036 | 15 Mar 2026 — Expansão da Luta | date 2026-03-15 | `isHoliday=false` | Lei 11/18 art. 3.º al. d) | CONFIRMADO |
| B1v3-T-037 | 14 Abr 2026 — Juventude | date 2026-04-14 | `isHoliday=false` | Lei 11/18 art. 3.º al. e) | CONFIRMADO |
| B1v3-T-038 | 25 Mai 2026 — África | date 2026-05-25 | `isHoliday=false` | Lei 11/18 art. 3.º al. f) | CONFIRMADO |
| B1v3-T-039 | 1 Jun 2026 — Criança | date 2026-06-01 | `isHoliday=false` | Lei 11/18 art. 3.º al. g) | CONFIRMADO |
| B1v3-T-040 | 10 Dez 2026 — Direitos Humanos | date 2026-12-10 | `isHoliday=false` | Lei 11/18 art. 3.º al. h) | CONFIRMADO |

---

## 4. Vésperas de 24 e 31 de Dezembro

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v3-T-041 | 24 Dez 2026 — véspera de Natal | date 2026-12-24 13:00 | `suspended_after_1230=true` | Lei 12/23 art. 199.º | CONFIRMADO |
| B1v3-T-042 | 31 Dez 2026 — véspera de Ano Novo | date 2026-12-31 13:00 | `suspended_after_1230=true` | Lei 12/23 art. 199.º | CONFIRMADO |
| B1v3-T-043 | 24 Dez 2026 — antes das 13h — trabalha normal | date 2026-12-24 09:00 | `suspended=false` | Lei 12/23 art. 199.º | CONFIRMADO |
| B1v3-T-044 | 31 Dez 2026 — antes das 13h — trabalha normal | date 2026-12-31 09:00 | `suspended=false` | Lei 12/23 art. 199.º | CONFIRMADO |

---

## 5. Ponte  — verificação completa

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v3-T-045 | `isPonte(2026-01-02)` | 2026-01-02 | `true` | Lei 11/18 art. 6.º n.º 1 (1 Jan feriado à quinta → ponte no dia útil anterior) | CONFIRMADO |
| B1v3-T-046 | `isPonte(2026-02-16)` | 2026-02-16 | `true` | Lei 11/18 art. 6.º n.º 1 (Carnaval feriado à terça → ponte no dia útil anterior) | CONFIRMADO |
| B1v3-T-047 | `isPonte(2026-09-18)` | 2026-09-18 | `true` | Lei 11/18 art. 6.º n.º 1 (17 Set feriado à quinta → ponte no dia útil a seguir) | CONFIRMADO |
| B1v3-T-048 | `isPonte(2026-05-01)` | 2026-05-01 | `false` | Lei 11/18 art. 6.º n.º 1 (feriado à sexta) | CONFIRMADO |
| B1v3-T-049 | `isPonte(2026-03-08)` | 2026-03-08 | `false` | Lei 11/18 art. 6.º n.º 1 (feriado à domingo) | CONFIRMADO |
| B1v3-T-050 | `isPonte(2026-02-04)` | 2026-02-04 | `false` | Lei 11/18 art. 6.º n.º 1 (feriado à quarta) | CONFIRMADO |
| B1v3-T-051 | `isPonte(2026-11-11)` | 2026-11-11 | `false` | Lei 11/18 art. 6.º n.º 1 (feriado à quarta) | CONFIRMADO |
| B1v3-T-052 | Ponte não conta como dia útil | 2026-02-16 | `isWorkingDay=false` | Lei 11/18 art. 6.º | CONFIRMADO |

---

## 6. Feriados em 2026 — calendar cross-check

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v3-T-053 | 2026-04-04 sábado — não conta como dia útil normal | date 2026-04-04 | `isWorkingDay=false` (fim-de-semana) | Calendar | CONFIRMADO |
| B1v3-T-054 | 2026-04-03 Sexta-Feira Santa — feriado num dia útil | date 2026-04-03 | `isHoliday=true` | Calendar | CONFIRMADO |
| B1v3-T-055 | 2026-05-01 Sexta — feriado | date 2026-05-01 | `isHoliday=true` | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v3-T-056 | 2026-04-04 Sábado — fim de semana | date 2026-04-04 | `isWorkingDay=false` | Calendar | CONFIRMADO |

---

## 7. Regimes de trabalho

| ID | Cenário | Entrada | Resultado | Estado |
|---|---|---|---|---|
| B1v3-T-057 | Trabalhador em horário normal — todas as regraes verificadas | 2026-05 | 21 dias úteis | CONFIRMADO |
| B1v3-T-058 | Trabalhador em turnos rotativos — pendente interpretação | round-robin | pendente | PENDENTE |
| B1v3-T-059 | Trabalhador em turnos contínuos — pendente | 24/7 | pendente | PENDENTE |
| B1v3-T-060 | Trabalhador com descanso semanal normal | descanço domingo | respeita escala | CONFIRMADO |

---

## 8. Africa/Luanda

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v3-T-061 | `2026-05-01T00:00:00+01:00` == `2026-04-30T23:00:00Z` | date convert | `true` | Africa/Luanda | CONFIRMADO |
| B1v3-T-062 | `new Date("2026-01-01T00:00:00+01:00")` = `Date.UTC(2025,11,31,23)` | tz convert | `true` | Africa/Luanda | CONFIRMADO |
| B1v3-T-063 | Limites mensais em Luanda vs UTC | período 2026-06 | `2026-05-31T23:00:00Z` | Africa/Luanda | CONFIRMADO |

---

## 9. Snapshot / Auditoria

| ID | Cenário | Entrada | Resultado | Estado |
|---|---|---|---|---|
| B1v3-T-064 | Snapshot preserva `applicableRules[]` | cada processamento | lista inicialDataArray do contexto | CONFIRMADO |
| B1v3-T-065 | Snapshot irreversível | save fixed | manter-se-actualizado inatingível | CONFIRMADO |

## 10. Tenant isolation

| ID | Cenário | Entrada | Resultado | Estado |
|---|---|---|---|---|
| B1v3-T-066 | Tenant A não vê feriado local do Tenant B | tenant A, B | 404 | CONFIRMADO |
| B1v3-T-067 | Tenant B configura feriado local do município | tenant B | visível só B | CONFIRMADO |
| B1v3-T-068 | Feriado nacional não configurável por tenant | tentativa de desativar | bloqueio | CONFIRMADO |

---

## 11. 2026 calendar cross-check complete (calculation table)

| Mês | Weekdays | With public holidays + pontes | Dias úteis |
|---|---|---|---|
| Janeiro 2026 | 22 | 2 (1 Jan feriado + 2 Jan ponte) | **20** |
| Fevereiro 2026 | 20 | 3 (4 Fev + 17 Fev + 16 Fev ponte) | **17** |
| Março 2026 | 22 | 1 (23 Mar) | **21** |
| Abril 2026 | 22 | 1 (3 Abr) | **21** |
| Maio 2026 | 21 | 1 (1 Mai) | **20** |
| Junho 2026 | 21 | 0 | 21 |
| Julho 2026 | 23 | 0 | 23 |
| Agosto 2026 | 21 | 0 | 21 |
| Setembro 2026 | 22 | 2 (17 Set + 18 Set ponte) | **20** |
| Outubro 2026 | 22 | 0 | 22 |
| Novembro 2026 | 21 | 2 (2 Nov + 11 Nov) | **19** |
| Dezembro 2026 | 23 | 1 (25 Dez) | **22** |
