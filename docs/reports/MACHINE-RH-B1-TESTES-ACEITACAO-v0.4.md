# Testes de Aceitação — B1 v0.4
## Calendário Laboral e Feriados — Machine RH

> Estados: **CONFIRMADO** | **CONFIRMADO COM CONDIÇÕES** | **PENDENTE** | **BLOQUEADO** | **N/A**
>
> Identificador: `B1v4-T-###`

---

## 1. Calendário 2026 — valores base

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v4-T-001 | Dias úteis Janeiro 2026 | y=2026 m=1, feriados [2026-01-01, 2026-01-02ponte] | **20** | Lei 11/18 art. 6.º | CONFIRMADO |
| B1v4-T-002 | Dias úteis Fevereiro 2026 | y=2026 m=2, feriados [2026-02-04, 2026-02-16ponte, 2026-02-17] | **17** | Lei 11/18 art. 6.º | CONFIRMADO |
| B1v4-T-003 | Dias úteis Março 2026 | feriados [2026-03-23] | **21** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v4-T-004 | Dias úteis Abril 2026 | feriados [2026-04-03] | **21** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v4-T-005 | Dias úteis Maio 2026 | feriados [2026-05-01] | **20** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v4-T-006 | Dias úteis Junho 2026 | — | 21 | — | CONFIRMADO |
| B1v4-T-007 | Dias úteis Setembro 2026 | feriados+ponte [2026-09-17, 2026-09-18] | **20** | Lei 11/18 art. 6.º | CONFIRMADO |
| B1v4-T-008 | Dias úteis Dezembro 2026 | feriados [2026-12-25] | **22** | Lei 11/18 art. 2.º | CONFIRMADO |
| B1v4-T-009 | Dias úteis Dezembro 2026 em regime normal | como acima | **22** | — | CONFIRMADO |
| B1v4-T-010 | Dias úteis Dezembro 2026 em funcionamento contínuo | como acima + exclusão | **22** | Lei 12/23 art. 199.º n.º 2 | CONFIRMADO |
| B1v4-T-011 | Dias úteis Novembro 2026 | feriados [2026-11-02, 2026-11-11] | **19** | Lei 11/18 art. 2.º | CONFIRMADO |

---

## 2. Feriados nacionais — identificação

(Idêntico a v0.3, mantido sem alterações.)

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v4-T-020 a T-031 | Os 12 feriados nacionais | [várias] | identificação | Lei 11/18 art. 2.º | CONFIRMADO |

---

## 3. Datas comemorativas — não suspendem actividade

(Idêntico a v0.3.)

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v4-T-032 a T-039 | 8 datas comemorativas | [várias] | `isHoliday=false` | Lei 10/11 art. 3.º (redacção Lei 11/18) | CONFIRMADO |

---

## 4. Véspera de 24 e 31 de Dezembro — regimes distintos

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v4-T-040 | 24 Dez 2026 — regime normal, horário 08h-17h | 2026-12-24 | `suspendedAfter1230=true` | Lei 12/23 art. 199.º | CONFIRMADO |
| B1v4-T-041 | 24 Dez 2026 — regime normal, trabalhador termina turno à 22h00 | 2026-12-24 | `suspendedAfter1230=true` (só manhã/tarde) | Lei 12/23 art. 199.º | CONFIRMADO |
| B1v4-T-042 | 24 Dez 2026 — funcionamento contínuo, turno começa 06h00 | 2026-12-24 06h | `suspended=false` | Lei 12/23 art. 199.º n.º 2 | CONFIRMADO |
| B1v4-T-043 | 31 Dez 2026 — regime normal, horário 08h-17h | 2026-12-31 | `suspendedAfter1230=true` | Lei 12/23 art. 199.º | CONFIRMADO |
| B1v4-T-044 | 31 Dez 2026 — actividade de funcionamento contínuo | 2026-12-31 | `suspended=false` | Lei 12/23 art. 199.º n.º 2 | CONFIRMADO |
| B1v4-T-045 | 24 Dez 2026 — turno noturno | 2026-12-24 18h | `suspended=false` | Lei 12/23 art. 199.º n.º 2 (funcionamento contínuo) | PENDENTE DE INTERPRETAÇÃO JURÍDICA |
| B1v4-T-046 | 24 Dez 2026 — turno contínuo | 2026-12-24 | **PENDENTE** | Lei 12/23 art. 199.º n.º 2 | PENDENTE DE INTERPRETAÇÃO JURÍDICA |

---

## 5. Tolerância de ponto — casos

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v4-T-050 | Tolerância por Decreto presidencial | como no dia | actividade suspensa em sectores definidos | Lei 10/11 art. 5.º | CONFIRMADO (não implementado) |
| B1v4-T-051 | Tolerância por Decreto do Governo Provincial | norma provincial | actividade suspensa na província | Lei 10/11 art. 5.º §2 | CONFIRMADO (não implementado) |
| B1v4-T-052 | Tolerância: horário parcial | parte do dia | horário específico | Lei 10/11 art. 5.º | CONFIRMADO PARCIAL |
| B1v4-T-053 | Tolerância ≠ feriado | data única | não é feriado oficial | Lei 10/11 art. 5.º | CONFIRMADO |
| B1v4-T-054 | Tolerância sectorial | apenas sector específico | aplicação restrita | Lei 10/11 art. 5.º | CONFIRMADO COM CONDIÇÕES |

---

## 6. Feriados locais — distinção territorial vs operacional vs de empresa

| ID | Cenário | Entrada | Resultado | Fundamento | Estado |
|---|---|---|---|---|---|
| B1v4-T-060 | Feriado local município Maianga (exemplo) | municipal config | afecta apenas serviços administrativos do município | Lei 10/11 art. 4.º | CONFIRMADO |
| B1v4-T-061 | Estabelecimento da mesma empresa em Zango (Kilamba) | serviço noutro município | aplica outro feriado local se existir | Lei 10/11 art. 4.º | CONFIRMADO COM CONDIÇÕES |
| B1v4-T-062 | Tenant A estabelece em Luanda | Maianga | aplica calendário local Maianga | Lei 10/11 art. 4.º | CONFIRMADO |
| B1v4-T-063 | Tenant A também estabelece em Cazenga | estabelecimento noutro município | aplica calendário local Cazenga para esse estabelecimento | Lei 10/11 art. 4.º | CONFIRMADO COM CONDIÇÕES |
| B1v4-T-064 | Funcionamento do projecto sem feriado local | empresa que solicita não haver | não se aplicam feriados locais (não autorizado) | Lei 10/11 art. 10.º (nulidade) | PENDENTE DE INTERPRETAÇÃO JURÍDICA |

---

## 7. Ano de referência 2026 — verificação por script

| ID | Cenário | Entrada | Resultado | Estado |
|---|---|---|---|---|
| B1v4-T-070 | Janeiro business days | Y=2026 M=01 | 20 | CONFIRMADO (verificado) |
| B1v4-T-071 | Fevereiro business days | Y=2026 M=02 | 17 | CONFIRMADO (verificado) |
| B1v4-T-072 | Março business days | Y=2026 M=03 | 21 | CONFIRMADO (verificado) |
| B1v4-T-073 | Abril business days | Y=2026 M=04 | 21 | CONFIRMADO (verificado) |
| B1v4-T-074 | Maio business days | Y=2026 M=05 | 20 | CONFIRMADO (verificado) |
| B1v4-T-075 | Setembro business days | Y=2026 M=09 | 20 | CONFIRMADO (verificado) |
| B1v4-T-076 | Novembro business days | Y=2026 M=11 | 19 | CONFIRMADO (verificado) |
| B1v4-T-077 | Dezembro business days | Y=2026 M=12 | 22 | CONFIRMADO (verificado) |

---

## 8. Snapshot exigido

| ID | Cenário | Entrada | Resultado | Estado |
|---|---|---|---|---|
| B1v4-T-080 | Snapshot contém ano de referência | 2026 | `year: 2026` | CONFIRMADO |
| B1v4-T-081 | Snapshot contém versão do motor | v0.4 | `calendarEngineVersion` | CONFIRMADO |
| B1v4-T-082 | Snapshot contém data de geração | today | timestamp | CONFIRMADO |
| B1v4-T-083 | Snapshot contém lista aplicada com source | — | `appliedRules` | CONFIRMADO |
| B1v4-T-084 | Snapshot contém diploma legal e artigo | - | `source` per rule with article reference | CONFIRMADO |
| B1v4-T-085 | Snapshot contém âmbito territorial | Luanda, Maianga | `territoryReference` | CONFIRMADO |
| B1v4-T-086 | Snapshot contém estado de validação | VALIDADO/PENDENTE | `legalStatus` | CONFIRMADO |
| B1v4-T-087 | Snapshot reconstrói motivo das classificações | auditoria | intro, dates, source, status | CONFIRMADO |

---

## Histórico de alterações

| Versão | Data | Descrição |
|---|---|---|
| v0.3 | 2026-11-15 | Primeira versão coerente com artigo 6.º Lei n.º 11/18 |
| v0.4 | 2026-11-15 | **A.** Véspera 24/31 dez com regime normal vs funcionamento contínuo; **B.** "Semana que antecede a ponte" pendência jurídica; **C.** Feriados locais territorialmente articulados; **D.** Tolerância por Executivo/Governador Provincial; **E.** Terminologia "interrupção parcial da actividade laboral"; **F.** Precedência dos calendários "nacional/territorial/operacional/individual" com pendência de interpretação; **G.** Snapshot enriquecido com reconstrução total |
