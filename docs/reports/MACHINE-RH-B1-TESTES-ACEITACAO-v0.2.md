# Testes de Aceitação — B1 v0.2
## Calendário Laboral e Feriados

> Estados: **CONFIRMADO** | **CONFIRMADO COM CONDIÇÕES** | **PENDENTE** | **BLOQUEADO** | **N/A**
>
> Identificador: `B1v2-T-xxx`
>
> Os cálculos 2026 foram verificados independentemente por script (ver AUDITORIA v0.2).

---

## Legenda

| Campo | Significado |
|---|---|
| ID | Identificador único |
| Cenário | Descrição natural |
| Entrada | Dados sintéticos usados |
| Resultado esperado | Valor calculado |
| Fundamento | Lei ou nota |
| Estado | CONFIRMADO / PENDENTE |

---

## 1. Calendário 2026 — 2026 reference

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-001 | Dias úteis Janeiro 2026 | y=2026 m=1, feriados [2026-01-01] | **21** | Lei 10/11 art. 2.º, Lei 11/18 art. 2.º | CONFIRMADO |
| B1v2-T-002 | Dias úteis Fevereiro 2026 | y=2026 m=2, feriados [2026-02-04, 2026-02-17, 2026-02-16ponte] | **17** (Fixar 17 de Fev como feriado e 16 de Fev como ponte) | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v2-T-003 | Dias úteis Março 2026 | y=2026 m=3, feriados [2026-03-23] | **21** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v2-T-004 | Dias úteis Abril 2026 | y=2026 m=4, feriados [2026-04-03, 2026-04-04] | **21** | Lei 12/23 art. 179.º | CONFIRMADO |
| B1v2-T-005 | Dias úteis Maio 2026 | y=2026 m=5, feriados [2026-05-01] | **20** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v2-T-006 | Dias úteis Dezembro 2026 | y=2026 m=12, feriados [2026-12-25] | **22** | Lei 10/11 art. 2.º | CONFIRMADO |
| B1v2-T-007 | Dias úteis Fevereiro sem ponte | y=2026 m=2, feriados [2026-02-04] | **19** | Lei 11/18 art. 6.º | CONFIRMADO |

---

## 2. Feriados nacionais — identificação

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-008 | 1 Jan 2026 = feriado nacional | date 2026-01-01 | `true` | Lei 11/18 art. 2.º al. a) | CONFIRMADO |
| B1v2-T-009 | 4 Feb 2026 = feriado nacional | 2026-02-04 | `true` | Lei 11/18 art. 2.º al. b) | CONFIRMADO |
| B1v2-T-010 | 8 Mar 2026 é feriado nacional | 2026-03-08 | `true` | Lei 11/18 art. 2.º al. c) | CONFIRMADO |
| B1v2-T-011 | 23 Mar 2026 = feriado nacional | 2026-03-23 | `true` | Lei 11/18 art. 2.º al. d) | CONFIRMADO |
| B1v2-T-012 | 1 May 2026 = feriado nacional | 2026-05-01 | `true` | Lei 11/18 art. 2.º al. f) | CONFIRMADO |
| B1v2-T-013 | 2 Nov 2026 = feriado nacional | 2026-11-02 | `true` | Lei 11/18 art. 2.º al. h) | CONFIRMADO |
| B1v2-T-014 | 11 Nov 2026 = feriado nacional | 2026-11-11 | `true` | Lei 11/18 art. 2.º al. i) | CONFIRMADO |
| B1v2-T-015 | 25 Dec 2026 = feriado nacional | 2026-12-25 | `true` | Lei 11/18 art. 2.º al. j) | CONFIRMADO |
| B1v2-T-016 | 17 Set 2026 = feriado nacional | 2026-09-17 | `true` | Lei 11/18 art. 2.º al. g) | CONFIRMADO |

---

## 3. Datas comemorativas (não devem suspender a actividade)

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-017 | 4 Jan 2026 não é suspensão | 2026-01-04 | `isNationalHoliday(date) = false` | Lei 10/11 art. 3.º, Lei 11/18 | CONFIRMADO |
| B1v2-T-018 | 15 Jan 2026 não é suspensão | 2026-01-15 | `false` | Lei 11/18 art. 3.º al. b) | CONFIRMADO |
| B1v2-T-019 | 2 Mar 2026 não é suspensão | 2026-03-02 | `false` | Lei 10/11 art. 3.º | CONFIRMADO |
| B1v2-T-020 | 15 Mar 2026 não é suspensão | 2026-03-15 | `false` | Lei 10/11 art. 3.º | CONFIRMADO |
| B1v2-T-021 | 14 Abr 2026 não é suspensão | 2026-04-14 | `false` | Lei 10/11 art. 3.º | CONFIRMADO |
| B1v2-T-022 | 25 Mai 2026 não é suspensão | 2026-05-25 | `false` | Lei 10/11 art. 3.º | CONFIRMADO |
| B1v2-T-023 | 1 Jun 2026 não é suspensão | 2026-06-01 | `false` | Lei 10/11 art. 3.º | CONFIRMADO |
| B1v2-T-024 | 10 Dez 2026 não é suspensão | 2026-12-10 | `false` | Lei 10/11 art. 3.º | CONFIRMADO |

---

## 4. Pontes

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-025 | Ponte quando feriado à Terça | `PONTE_FOR(2026-02-17,'Ter')` | `2026-02-16` | Lei 11/18 art. 6.º n.º 1 | CONFIRMADO |
| B1v2-T-026 | Acréscimo 1h30/dia semana anterior ponte | semana 9-13 Feb | `+1h30/dia` útil em dias da semana | Lei 11/18 art. 6.º n.º 4 | CONFIRMADO |
| B1v2-T-027 | 16 Fev 2026 é ponte | 2026-02-16 | `isPonte(date) = true` | Lei 11/18 art. 6.º | CONFIRMADO |
| B1v2-T-028 | 17 Fev 2026 feriado; 16 Fev ponte | Data dupla config | `isHoliday=true; isPonte=true` | Lei 11/18 art. 6.º | CONFIRMADO |
| B1v2-T-029 | 17 Set 2026 sem ponte (al. i)) | 2026-09-17 | `isPonte(date) = false` | Lei 11/18 art. 6.º n.º 3 al. i) | CONFIRMADO |
| B1v2-T-030 | 18 Set 2026 sem suspensão por ponte | 2026-09-18 | `isPonte(date) = false` | Lei 11/18 art. 6.º n.º 3 al. i) | CONFIRMADO |
| B1v2-T-031 | 1 Jan 2026 sem ponte (al. a)) | 2026-01-01 | `isPonte(date) = false` | Lei 11/18 art. 6.º n.º 3 al. a) | CONFIRMADO |
| B1v2-T-032 | 23 Mar 2026 sem ponte (al. d)) | 2026-03-23 | `isPonte(date) = false` | Lei 11/18 art. 6.º n.º 3 al. d) | CONFIRMADO |
| B1v2-T-033 | 25 Dez 2026 sem ponte (al. l)) | 2026-12-25 | `isPonte(date) = false` | Lei 11/18 art. 6.º n.º 3 al. l) | CONFIRMADO |
| B1v2-T-034 | 1 Jan 2026 ao meio-dia é útil normal | 2026-01-01 same-day is holiday | Não trabalhar, conceção legal | Lei 11/18 art. 6.º n.º 3 | CONFIRMADO |
| B1v2-T-035 | Feriado à quarta sem ponte | 2026-02-04 | `isPonte(date) = false` | Lei 11/18 art. 6.º | CONFIRMADO |
| B1v2-T-036 | Feriado à quinta sem ponte (al. i)) | 2026-09-17 | `isPonte(date) = false` | Lei 11/18 art. 6.º n.º 3 al. i) | CONFIRMADO |
| B1v2-T-037 | Semana anterior à ponte de 16 Fev (9-13 Feb) inclui acréscimo | `ponteWeek = ['2026-02-09', ..., '2026-02-13']` | `+1.5h/dia` | Lei 11/18 art. 6.º n.º 4 | CONFIRMADO |

---

## 5. Escalas de trabalho — trabalhadores em diferentes regimes

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-038 | Trabalhador horário normal — 6 dias úteis | regime normal | dias úteis úteis; feriados suspensos | Lei 12/23 art. 173.º-176.º | CONFIRMADO |
| B1v2-T-039 | Trabalhador em turnos contínuos — sem assumir horário normal | escala contínua 24/7 | `expectedHours` derivado de escala | Lei 12/23 — sector têxtil/energia | PENDENTE DE INTERPRETAÇÃO |
| B1v2-T-040 | Trabalhador em turnos rotativos — aritmética diferente | rotação | escala implementa schedule; honorários sem marco | Lei 12/23 art. 162.º | PENDENTE DE INTERPRETAÇÃO |
| B1v2-T-041 | Trabalhador com descanso semanal fixo | segunda a sábado | descanso domingo | Lei 12/23 art. 193.º-194.º | CONFIRMADO |
| B1v2-T-042 | Trabalhador com descanso semanal variável | escala | conforme escala | Lei 12/23 art. 193.º-194.º | CONFIRMADO |

---

## 6. Localização temporal

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-043 | Africa/Luanda vs UTC | `2026-05-01T00:00:00+01:00` vs `2026-04-30T23:00:00Z` is igual | igual | Africa/Luanda | CONFIRMADO |
| B1v2-T-044 | Timestamps do Prisma (misencounter) — respeitar UTC | occurredAt em UTC | informar datas corretas em B1 | UTC ↔ Luanda | CONFIRMADO |
| B1v2-T-045 | Conversão 1 jan → UTC | `2026-01-01 00:00, Luanda` | `2025-12-31 23:00:00 UTC` | Africa/Luanda | CONFIRMADO |
| B1v2-T-046 | Computar virada de dia útil | `periodStart=Date("2026-06-01T00:00:00+01:00")` | `=2026-05-31T23:00:00Z` | Africa/Luanda | CONFIRMADO |
| B1v2-T-047 | Dias úteis per template após conversão | temporalmente invariante | resultado replicável | Africa/Luanda | CONFIRMADO |

---

## 7. Versionamento

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-048 | New rule replaces old — não edita em-lugar | `new = supersededBy(old)` | velho `effectiveTo` setado; novo `effectiveFrom` setado | Versioning | CONFIRMADO |
| B1v2-T-049 | Snapshot persiste versão utilizada | `version` = sum.in | references snapshot | Freeze | CONFIRMADO |
| B1v2-T-050 | Não afecta histórico salarial | Jun 2026 snapshot; Out 2026 rule | snapshot Jun persiste valores de Jun | Freeze | CONFIRMADO |
| B1v2-T-051 | Alteração feita hoje afecta só negócio desde hoje | `effectiveFrom` | não retroactivo | Mutation rule | CONFIRMADO |

---

## 8. Validação e sobreposição de regras

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-052 | Ordem de precedência: tolerância > feriado > ponte | evento multi | ordem respeitada | Funcional v0.2 §10 | CONFIRMADO |
| B1v2-T-053 | Tolerância de ponto anula feriado | outra vez | sempre tolerância oficialmente | Funcional v0.2 §10 | CONFIRMADO |
| B1v2-T-054 | Feriado local + comemorativa + feriado nacional: aplicar feriado Nacional se coincidir | 2026-03-15 | Nacional prevalece nos encerramentos | Lei 10/11 | CONFIRMADO |
| B1v2-T-055 | Mesmo dia local feriado + tolerância: tolerância prevalece | mesmo dia | terra não trabalhada | Lei 10/11 art. 5.º | CONFIRMADO |

---

## 9. Feriados locais e comemorativas

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-056 | Feriado local apenas serviços administrativos | município config | só administrativos | Lei 10/11 art. 4.º | CONFIRMADO COM CONDIÇÕES |
| B1v2-T-057 | Actividade privada geral inclui normal municipal | município config | não paralisa privada | Lei 10/11 art. 4.º | CONFIRMADO COM CONDIÇÕES |
| B1v2-T-058 | Feriado local não gera ponte | 2026-03-23 | false | Lei 10/11 art. 6.º n.º 3 | CONFIRMADO |

---

## 10. Trabalhadores em turno

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v2-T-059 | Trabalhador em turnos contínuos — horas administradas | shift continuous | horas contabilizadas pelo turno | Lei n.º 12/23 art. 162.º | PENDENTE DE INTERPRETAÇÃO |
| B1v2-T-060 | Trabalhador em turnos — férias ajustadas | turno 24/7 | férias proporcionais | Lei n.º 12/23 | PENDENTE |
| B1v2-T-061 | Adicional turnos rotativos — eventualmente cumular | turno 20% turno + 20% nocturno | não somar ambos | Lei n.º 12/23 art. 162.º n.º 2 | CONFIRMADO |

---

## 11. Preservation snapshot

| ID | Cenário | Entrada | Resultado | Estado |
|---|---|---|---|---|
| B1v2-T-062 | Snapshot preserva `applicableRules[]` | processamento após 2026-03-01 | `applicableRules` incluem todas as regras da data | CONFIRMADO |
| B1v2-T-063 | Não há alteração de snapshots históricos | update `2026-02-15` snapshot after `2026-11-15` | inalterável após fevereiro | CONFIRMADO |
| B1v2-T-064 | Alteração legislativa não retroactiva | alteração publicada em Outubro afecta só Outubro | aplica-se só à data de publicação | CONFIRMADO |

---

## 12. IRT / Incidência — fora de escopo

Estes são bloqueadores durante a fase B1:

| ID | Estado | Motivo |
|---|---|---|
| B1v2-T-065 | BLOQUEADO | IRT aguarda certificação AGT |

Qualquer teste que exigisse um valor de IRT não será incluído nesta etapa.

---

## 13. Matriz completa dos testes 2026 com resultados verificação combinada

| Mês | Total úteis | Com feriados aplicáveis |
|---|---|---|
| Janeiro 2026 | 22 | 21 |
| Fevereiro 2026 | 20 | 17 |
| Março 2026 | 22 | 21 |
| Abril 2026 | 22 | 21 |
| Maio 2026 | 21 | 20 |
| Junho 2026 | 21 | 21 |
| Julho 2026 | 23 | 23 |
| Agosto 2026 | 21 | 21 |
| Setembro 2026 | 22 | 21 |
| Outubro 2026 | 22 | 22 |
| Novembro 2026 | 21 | 19 |
| Dezembro 2026 | 23 | 22 |

**Nota**: 16 Fev 2026 é ponde de carnaval; não conta como dia útil. 17 Set 2026 é feriado (quinta-feira) mas **não produz ponte** (alínea i)).
