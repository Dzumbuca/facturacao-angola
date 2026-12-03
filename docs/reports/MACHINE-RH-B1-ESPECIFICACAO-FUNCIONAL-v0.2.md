# Especificação Funcional — Etapa B1 v0.2
## Calendário Laboral e Feriados — Machine RH

| Campo | Valor |
|---|---|
| Versão | v0.2 |
| Data | 2026-11-15 |
| Projecto | Machine RH |
| Estado | Documental exclusivamente — NÃO implementar |
| Base | v0.6 (especificação Etapa B); v0.7 (auditoria complementar); v0.1 (próxima revisão) |

---

## 1. Sumário normativo

| Diploma | Aplica-se | Artigo-chave |
|---|---|---|
| Lei n.º 12/23 de 27 de Dezembro | Lei Geral do Trabalho | `art. 197.º–200.º`; `art. 199.º–200.º` |
| Lei n.º 10/11 de 16 de Fevereiro | Lei dos Feriados Nacionais e Locais | `art. 2.º, 3.º, 4.º, 5.º, 6.º, 8.º` |
| Lei n.º 11/18 de 28 de Setembro | Alteração da Lei n.º 10/11 | `art. 2.º, 3.º, 6.º` |
| Decreto Presidencial n.º 50/25 de 19 de Fevereiro | Contra-ordenações | — |
| Rectificação n.º 2/24 de 1 de Março | Rectifica LGT | `art. 16.º, 34.º, 55.º, 151.º, 303.º, 304.º` |
| Lei n.º 7/15 de 15 de Junho | Revogada pela Lei n.º 12/23 | — |

---

## 2. Camadas do calendário

| Camada | Conteúdo | Origem |
|---|---|---|
| NATIONAL_HOLIDAY | 12 feriados nacionais fixos + 2 móveis (Carnaval, Sexta Santa) | Lei n.º 10/11 art. 2.º, na redacção da Lei n.º 11/18 |
| MEMORIAL_DAY | 8 datas de celebração nacional (não suspendem) | Lei n.º 10/11 art. 3.º, na redacção da Lei n.º 11/18 |
| LOCAL_HOLIDAY | Feriados municipais — só serviços administrativos do município/cidade | Lei n.º 10/11 art. 4.º |
| PONTE | Suspensão no dia útil anterior/seguinte a feriado à terça/quinta | Lei n.º 11/18 art. 6.º |
| TOLERANCIA_PONTO | Suspensão decretada em circunstâncias extraordinárias | Lei n.º 10/11 art. 5.º |
| VESPERA_FIM_ANO | Reduzida a partir das 12h30 nos dias 24 e 31 de Dezembro | Lei n.º 12/23 art. 199.º |
| COMPACT_OPERATIONAL | Calendário operacional da empresa | Empresa |
| EMPLOYEE_SCALE | Escala individual (turnos, descanso fixo/variável) | Contrato |

---

## 3. Feriados nacionais (Lei n.º 10/11 art. 2.º, com Lei n.º 11/18 art. 2.º)

Lista oficial após a redacção da Lei n.º 11/18:

| # | Data | Nome | Subordinação |
|---|---|---|---|
| 1 | 1 Janeiro | Dia do Ano Novo | al. a) |
| 2 | 4 Fevereiro | Dia do Início da Luta Armada de Libertação Nacional | al. b) |
| 3 | 8 Março | Dia Internacional da Mulher | al. c) |
| 4 | 23 Março | Dia da Libertação da África Austral (Lei n.º 11/18) | al. d) |
| 5 | Carnaval | (móvel) | al. h) ou h |
| 6 | 4 Abril | Dia da Paz e da Reconciliação Nacional | al. e) |
| 7 | Sexta-Feira Santa | (móvel) | e |
| 8 | 1 Maio | Dia Internacional do Trabalhador | al. f) |
| 9 | 17 Setembro | Dia do Fundador da Nação e do Herói Nacional | al. g) |
| 10 | 2 Novembro | Dia dos Finados | al. h) |
| 11 | 11 Novembro | Dia da Independência Nacional | al. i) |
| 12 | 25 Dezembro | Dia de Natal e da Família | al. j) |

**Datas móveis 2026**: Carnaval = **17 Fevereiro 2026 (terça-feira)**; Sexta-Feira Santa = **3 Abril 2026 (sexta-feira)**.

**Excepções de ponte** (Lei n.º 11/18 art. 6.º n.º 3):
- al. a) — 1 Janeiro (Ano Novo)
- al. d) — 23 Março (África Austral)
- al. i) — 17 Setembro (Herói Nacional)
- al. l) — 25 Dezembro (Natal)

Os restantes feriados nacionais não produzem ponte.

---

## 4. Datas de celebração nacional (Lei n.º 10/11 art. 3.º, com Lei n.º 11/18 art. 3.º)

| # | Data | Nome | Efeito |
|---|---|---|---|
| 1 | 4 Janeiro | Dia dos Mártires da Repressão Colonial | celebração, sem suspensão |
| 2 | 15 Janeiro | Dia do Antigo Combatente e Veterano da Pátria (Lei n.º 11/18) | celebração, sem suspensão |
| 3 | 2 Março | Dia da Mulher Angolana | celebração, sem suspensão |
| 4 | 15 Março | Dia da Expansão da Luta Armada de Libertação Nacional | celebração, sem suspensão |
| 5 | 14 Abril | Dia da Juventude Angolana | celebração, sem suspensão |
| 6 | 25 Maio | Dia de África | celebração, sem suspensão |
| 7 | 1 Junho | Dia Internacional da Criança | celebração, sem suspensão |
| 8 | 10 Dezembro | Dia Internacional dos Direitos Humanos | celebração, sem suspensão |

**NÃO suspendem actividade; NÃO descontam dias úteis; NÃO contam como feriados.**

---

## 5. Feriados locais (Lei n.º 10/11 art. 4.º)

- Aprovado por proposta dos Governos Provinciais e parecer favorável do Ministério da Administração do Território, mediante deliberação do Titular do Poder Executivo.
- Suspende **apenas** a actividade dos serviços administrativos do município/cidade.
- **Não** suspende actividade industrial, comercial nem privada em geral.
- Cada município aprova até 1 por ano.
- Configurável por tenant; cada tenant activa somente o feriado do município.
- Não geram ponte (art. 6.º n.º 3).

---

## 6. Pontes (Lei n.º 11/18 art. 6.º)

### 6.1. Texto consolidado da Lei n.º 11/18 — artigo 6.º

> 1. Quando um dia de feriado nacional coincidir com a Terça-feira, há suspensão da actividade laboral na Segunda-feira imediatamente anterior.
>
> 2. Quando um dia de feriado nacional coincidir com a Quinta-feira, há suspensão da actividade laboral na Sexta-feira imediatamente a seguir.
>
> 3. O disposto nos números anteriores não se aplica aos feriados locais, às datas de celebração nacional e aos feriados a que se referem as alíneas a), d), i) e l) do n.º 1 do artigo 2.º da Lei n.º 10/11: 1 Janeiro, 23 Março, 17 Setembro, 25 Dezembro.
>
> 4. Na semana que antecede a ponte é acrescida uma hora e meia diária no período normal de trabalho.

### 6.2. Aplicação 2026

| Feriado 2026 | Dia | Ponte |
|---|---|---|
| 1 Jan — Ano Novo | Qui | **Não** (al. a)) |
| 4 Feb — Luta Armada | Qua | Não (não é terça ou quinta) |
| 17 Feb — Carnaval | Ter | **Sim — Segunda 16 Fev** |
| 8 Mar — Mulher | Dom | Não (não é terça ou quinta) |
| 23 Mar — AF Austral | Seg | Não |
| 3 Apr — Sexta-Feira Santa | Sex | Não |
| 4 Apr — Paz | Sáb | Não |
| 1 May — Trabalhador | Sex | Não |
| 17 Sep — Herói Nacional | Qui | **Não** (al. i)) |
| 2 Nov — Finados | Seg | Não |
| 11 Nov — Independência | Qua | Não |
| 25 Dec — Natal | Sex | Não (al. l)) |

**A única ponte de 2026 é 16 Fevereiro (Carnaval — terça-feira).**

### 6.3. 1h30 adicional na semana anterior

Na semana que antecede à ponte de 16 Feb (9 a 13 Fev 2026), é acrescida 1h30 diária.

**Não aplicável a todos os trabalhadores por turnos automaticamente.** O tratamento jurídico de trabalhadores em regime de turnos contínuos ou escalas especiais exige validação.

---

## 7. Tolerâncias de ponto (Lei n.º 10/11 art. 5.º + Lei n.º 12/23 art. 198.º)

- Decretadas em circunstâncias extraordinárias pelo Titular do Poder Executivo.
- Pode também ser decretada pelos Governos Provinciais.
- **Não é feriado; não é ponte; não é data comemorativa.**
- Cada tolerância deve identificar:
  - Data;
  - Diploma/despacho e entidade emissora;
  - Âmbito territorial;
  - Sectores abrangidos;
  - Horário específico;
  - Excepções;
  - Fonte documentada.
- **Não é configurável livremente pela empresa.** Apenas por decreto ou despacho governamental válido.

## 8. Vésperas de 24 e 31 de Dezembro (Lei n.º 12/23 art. 199.º)

- Suspensão da actividade laboral a partir das **12h30**;
- Manhã trabalhada; tarde suspensa;
- Não é feriado; não é feriado local;
- É suspensa apenas a partir do horário indicado;
- A suspensão **não** priva o trabalhador do salário normal.

## 9. Regimes de trabalho

| Regime | Efeito no calendário |
|---|---|
| Horário normal (seg–sex) | Dias úteis padrão |
| Turno horário regular fixo | Adapta conforme turno |
| Turno nocturno | Suspense de tarde; 20% adicional |
| Turno contínuo (24/7) | Todos os dias potencialmente trabalhados |
| Turno rotativo | Cada trabalhador acedendo según escala |
| Descanso semanal fixo (ex.: domingo) | Respeitado pela escala |
| Descanso semanal variável | Conforme escala |
| Meia jornada / flexível | Escala personalizada |

**O calendário não pode presumir que todos os trabalhadores trabalham de segunda a sexta-feira.**

---

## 10. Precedência de regras

Ordem de aplicação quando múltiplas regras concorrem na mesma data:

1. Tolerância de ponto (suspensão decretada)
2. Feriado nacional — suspensão de actividade
3. Ponte — véspera de feriado terça/quinta (anterior na terça, seguinte na quinta)
4. Véspera de 24/31 dez (suspensão a partir das 12h30)
5. Feriado local — suspensão só para serviços administrativos
6. Data / feriado comemorativo — sem efeito legal no trabalho

---

## 11. Sobre o que NÃO se pode fazer

- Não suspender actividade em datas comemorativas.
- Não descontar salário em feriados (art. 7.º e 8.º Lei 10/11).
- Não aplicar ponte a feriados às excepções da lei.
- Não desconsiderar tolerância de ponto ou despacho governamental.
- Não considerar comemorativa = feriado.
- Não substituir automaticamente feriado local por feriado nacional.
- Não desconsiderar dias móveis (Carnaval, Sexta-Feira Santa) ignorando cálculo da Páscoa.

---

## 12. Mudanças relativamente à v0.1

| # | v0.1 | v0.2 |
|---|---|---|
| 1 | Excepções à ponte al. a), d), i), k) | Excepções correctas al. **a), d), i), l)** — 1 Jan, 23 Mar, 17 Set, 25 Dez |
| 2 | "Pontes 2026: 2 Jan, 16 Feb, 18 Sep" | Ponte 2026: **apenas 16 Feb**; 17 Set não gera ponte |
| 3 | "17 Set → ponte Sexta 18 Set" | 17 Set (al. i)) **sem ponte**; 18 Set sem suspensão |
| 4 | "1h30 adicional na semana anterior" | Confirmado; aplica-se durante semana anterior à ponte |
| 5 | Tabela 2026 — Mar 2026 = 20 | Mar 2026 = **21** (8 Mar domingo não deduz; apenas 23 Mar) |
| 6 | Tabela 2026 — Abr 2026 = 20 | Abr 2026 = **21** (4 Apr sábado não deduz; apenas Sexta Santa) |
| 7 | "Datas comemorativas = 4 Jan = feriado" corrigido | 4 Jan citado como comemorativa, não feriado |
| 8 | Acentcaçãovague em "comemorativas" | Clarificado: 8 datas; não suspendem; não são dias úteis |
| 9 | "17 set 2026 Quinta-feira → ponte" | Corrigido: excepção alínea i) |
| 10 | Falta de distinção datas comemorativas como não úteis | Clarificado: não contam |
| 11 | Dependência de fuso não explícita | Explicada sem ambiguidade |
