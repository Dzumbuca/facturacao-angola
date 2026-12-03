# Especificação Funcional — Etapa B1
## Calendário Laboral e Feriados — Machine RH

| Campo | Valor |
|---|---|
| Versão | v0.1 |
| Data | 2026-11-15 |
| Projecto | Machine RH — Machine Facturas |
| Branch | `main` |
| Commit referência | `a0a836ea` |
| Repositório | `facturacao-angola` |
| Estado | **Documental — NÃO implementar** |
| Autorização | Não existe autorização para alterar código, schema, migrations ou executar runs |

---

## 1. Escopo

Etapa B1 — estabelece a base independente, reutilizável e auditável para o calendário laboral do Machine RH.

Este documento deverá ser lido em conjunto com:
- `MACHINE-RH-ETAPA-B-ESPECIFICACAO-v0.6.md`
- `MACHINE-RH-B1-ARQUITECTURA-TECNICA-v0.1.md`
- `MACHINE-RH-B1-MATRIZ-VALIDACAO-LEGAL-v0.1.md`
- `MACHINE-RH-B1-TESTES-ACEITACAO-v0.1.md`
- `MACHINE-RH-B1-AUDITORIA-CODIGO-EXISTENTE-v0.1.md`

---

## 2. Sumário normativo

| Diploma | Aplica-se | Referência |
|---|---|---|
| Lei n.º 12/23 de 27 de Dezembro | Lei Geral do Trabalho | `art. 197.º–200.º`; `art. 179.º–180.º, 182.º`; `art. 199.º–200.º` |
| Lei n.º 10/11 de 16 de Fevereiro | Feriados Nacionais e Locais | `art. 2.º a 10.º` |
| Lei n.º 11/18 de 28 de Setembro | Alteração da Lei n.º 10/11 | `art. 2.º a 6.º` |
| Decreto Presidencial n.º 50/25 de 19 de Fevereiro | Contra-ordenações laborais | — |
| Rectificação n.º 2/24 de 1 de Março | Rectifica a LGT (artigos 16.º, 34.º, 55.º, 151.º, 303.º, 304.º) | — |
| Lei n.º 7/15 de 15 de Junho | Lei Geral anterior — **revogada** pela Lei n.º 12/23 | — |

---

## 3. Camadas do calendário

| Camada | Conteúdo | Origem |
|---|---|---|
| Nacional | 12 feriados fixos + 2 móveis (Carnaval, Sexta-Feira Santa) | Lei n.º 10/11 / Lei n.º 11/18 |
| Comemorativas | 8 datas; não suspendem; não contam como dias úteis | Lei n.º 10/11 art. 3.º / Lei n.º 11/18 |
| Local | Feriados municipais; cada município apenas | Lei n.º 10/11 art. 4.º |
| Pontes | A segunda-feira após feriado à terça; sexta-feira após feriado à quinta | Lei n.º 11/18 art. 6.º |
| Tolerância de ponto | Determinada por diploma/despacho em circunstâncias extraordinárias | Lei n.º 10/11 art. 5.º |
| Operacional da empresa | Feriados específicos do sector/empresa/contrato colectivo | Empresa (sob acordo) |
| Escala individual | Turno, descanso, semana | Contrato individual |

---

## 4. Feriados nacionais (Lei n.º 10/11 art. 2.º, com Lei n.º 11/18 art. 2.º)

| # | Data | Nome | Subordinação |
|---|---|---|---|
| 1 | 1 Janeiro | Dia do Ano Novo | al. a) |
| 2 | 4 Fevereiro | Dia do Início da Luta Armada | al. b) |
| 3 | 8 Março | Dia Internacional da Mulher | al. c) |
| 4 | 23 Março | Dia da Libertação da África Austral | al. d) |
| 5 | Carnaval | (móvel) | h |
| 6 | 4 Abril | Dia da Paz e da Reconciliação Nacional | al. e) |
| 7 | Sexta-Feira Santa | (móvel) | e |
| 8 | 1 Maio | Dia Internacional do Trabalhador | al. f) |
| 9 | 17 Setembro | Dia do Fundador da Nação e do Herói Nacional | al. g) |
| 10 | 2 Novembro | Dia dos Finados | al. h) |
| 11 | 11 Novembro | Dia da Independência Nacional | al. i) |
| 12 | 25 Dezembro | Dia de Natal e da Família | al. j) |

**Exclusões de ponte** — `al. a` (1 Jan), `d` (4 Abr), `i` (11 Nov), `k` (25 Dez) não produzem ponte.

**Datas comemorativas** — `art. 3.º`: 4 Jan, 15 Jan, 2 Mar, 15 Mar, 14 Abr, 25 Mai, 1 Jun, 10 Dez. Não suspendem.

---

## 5. Dicas de funcionamento — pontes

### 5.1. Texto legal (Lei n.º 11/18 art. 6.º)

1. Quando feriado nacional coincidir com Terça-feira → suspensão na Segunda-feira anterior.
2. Quando feriado nacional coincidir com Quinta-feira → suspensão na Sexta-feira seguinte.
3. Os feriados locais, datas de celebração nacional e os feriados art. 2.º al. a), d), i), k) **não** geram ponte.
4. Na semana que antecede à ponte é acrescida **1h30 diária** ao período normal de trabalho.

### 5.2. Aplicação prática 2026

| Feriado 2026 | Dia da semana | Ponte |
|---|---|---|
| 1 Jan — Ano Novo | quinta | **sem ponte** (excepção art. 6.º n.º 3 al. a)) |
| 4 Feb — Luta Armada | quarta | sem ponte |
| 8 Mar — Mulher | domingo | sem ponte (não terça/quinta) |
| 23 Mar — África Austral | segunda | sem ponte |
| 17 Feb — Carnaval | terça | **16 Feb Segunda** |
| 3 Apr — Sexta-Feira Santa | sexta | sem ponte |
| 4 Apr — Paz | sábado | sem ponte |
| 1 May — Trabalhador | sexta | sem ponte |
| 17 Set — Herói Nacional | quinta | **18 Set Sexta** |
| 2 Nov — Finados | segunda | sem ponte |
| 11 Nov — Independência | quarta | sem ponte |
| 25 Dec — Natal | sexta | sem ponte (excepção k)) |

**Pontes 2026 efectivas:** 16 Fevereiro e 18 Setembro.

---

## 6. Vésperas de 24 e 31 de Dezembro

Lei n.º 12/23 art. 199.º:
- Suspensão da actividade laboral a partir das **12h30**
- O trabalhador continua a receber o salário
- Não é direito a remuneração extra; apenas benefício de manhã continuar em serviço
- Não é feriado; não é feriado local

---

## 7. Tolerâncias de ponto (art. 5.º Lei n.º 10/11 + art. 198.º Lei n.º 12/23)

- Determinada pelo Titular do Poder Executivo em circunstâncias extraordinárias.
- Pode também ser decretada pelos Governos Provinciais.
- **Não é feriado; não é ponte; não é data comemorativa; não é feriado local.**
- Deve ser registada separadamente com: data, diploma, âmbito territorial, sectores, horário de suspensão, exceções.

---

## 8. Feriados locais (Lei n.º 10/11 art. 4.º, Lei n.º 11/18 art. 6.º n.º 3)

- O Titular do Poder Executivo aprova, mediante proposta dos Governos Provinciais e parecer favorável do Ministério da Administração do Território.
- Suspendem apenas a actividade dos serviços administrativos no município/cidade.
- Não suspendem actividade privada ou industrial/comercial em geral.
- Cada município configura até 1 feriado local por ano.
- Configuráveis por tenant; cada tenant pode activar apenas o feriado do seu município.
- Não geram ponte (art. 6.º n.º 3).

---

## 9. Regimes de trabalho

| Regime | Descrição | Efeito no calendário |
|---|---|---|
| Horário normal | 2ª a 6ª, 8h/dia ou 40h/semana | Dias úteis padrão |
| Turnos contínuos | 24/7, rotativo | Todos os dias são potenciais dias de trabalho |
| Turnos rotativos | Rotatividade por horários | Não tem dias de descanso fixo; respeitam escalas |
| Descanso semanal variável | Descanso variável por escala | Calendário individual por trabalhador |
| Descanso semanal fixo | Domingo como descanso | Padrão |
| Horário de meio-tempo | 20h/semana | Escala personalizada |
| Horário flexível | Sinificado às horas | Calendário próprio |

---

## 10. Missão do calendário

- Responder, para cada tenant e cada trabalhador/período:
  1. É feriado nacional?
  2. É data comemorativa?
  3. Há tolerância de ponto decretada?
  4. Há ponte?
  5. A empresa/actividade do trabalhador está abrangida;
  6. O trabalhador deveria trabalhar neste dia?
  7. Quantas horas estavam previstas?
  8. Houve suspensão total ou parcial?
  9. Qual é a regra e a fonte aplicadas?

---

## 11. Sobreposição de regras

Quando mais de uma regra se aplica ao mesmo dia (ex.: feriado nacional + tolerância de ponto + feriado local), aplicar esta ordem de precedência:

1. Tolerância de ponto
2. Feriado nacional
3. Ponte
4. Feriado local
5. Véspera de 24/31 dez (12h30 suspendido)

O sistema deve manter um resultado único por dia por tenant.
