# Dossier de Consulta Jurídica — Machine RH
## Calendário Laboral de Angola — B1 (versão 0.4)

| Campo | Valor |
|---|---|
| Versão | v0.4 |
| Data | 2026-11-15 |
| Estado | Documento de consulta. **Não é parecer jurídico.** |
| Branch de referência | `feat/machine-rh-b1-calendar` @ `5a2fa807dd74eb86d0a60feecd264b21034d6dbe` |
| Método | Pesquisa documental + parecer por advogado angolano especializado em Direito do Trabalho |

---

## 1. Identificação do projecto

**Machine RH** é um módulo de processamento de retribuição e folha de pagamento integrado no projecto **Machine Facturas**, dirigido por **Black Machine**, actualmente em desenvolvimento em `C:\Users\Administrador\Desktop\facturacao-angola`. Inclui o módulo **RH**, com folha de pagamentos, descontos, férias, licenças e regime de feriados.

O módulo é baseado em:
- Next.js 16 + React 19
- Prisma 5.22 + PostgreSQL (produção / staging local)
- NextAuth v5
- Multi-tenancy com `runWithTenant` e `runWithRlsContext`

A **Etapa A** (protecção de processamento salarial) está implementada e aprovada.
A **Etapa B1.1** (motor nacional de calendário) está implementada e commitada; não integra payroll.
A **Etapa B1.2** é uma investigação jurídica interna, concluída com reservas.

## 2. Cliente-tipo previsto

O Machine RH foi desenhado para utilização por:

- **Empresas angolanas** — estabelecimentos em províncias e municípios diferentes;
- **Sectores não especificados** — comércio, serviços, indústria, agricultura;
- **Força de trabalho diversificada** — horários normais, turnos rotativos, nocturnos, sectores especiais;
- **Convenções colectivas** — sectoriais e de empresa;
- **Entidades com funcionamento normal** — suspensão total aos feriados; e **entidades com funcionamento contínuo** — operação em feriado por sectores que não podem ser interrompidos.

**Estes são cenários de utilização previstos. Não são características confirmadas de um cliente concreto.**

## 3. Objectivo da consulta

Solicitar ao advogado designado que se pronuncie fundamentadamente sobre as 12 questões seguintes:

| # | Matéria | Diploma aplicável |
|---|---|---|
| Q1 | Interpretação da expressão «semana que antecede a ponte» | Lei n.º 11/18, art. 6.º, n.º 3 |
| Q2 | Acréscimo diário de 1h30 no período normal de trabalho nos dias úteis da semana anterior à ponte | Lei n.º 11/18, art. 6.º, n.º 3 |
| Q3 | Aplicação das pontes aos trabalhadores por turnos | Lei n.º 10/11, art. 6.º; Lei n.º 12/23 |
| Q4 | Aplicação das pontes a entidades em funcionamento contínuo | Lei n.º 10/11, art. 7.º; Lei n.º 12/23, art. 199.º |
| Q5 | Interrupção da actividade a partir das 12h30 nos dias 24 e 31 de Dezembro | Lei n.º 12/23, art. 199.º; Lei n.º 10/11, art. 7.º, n.º 5 |
| Q6 | Excepções aplicáveis aos regimes de funcionamento contínuo | Lei n.º 12/23, art. 199.º, n.º 2; Lei n.º 10/11 |
| Q7 | Remuneração do trabalho prestado em feriados por trabalhadores por turnos | Lei n.º 10/11, art. 8.º; Lei n.º 12/23 |
| Q8 | Articulação entre adicional nocturno e adicional de turno | Lei n.º 12/23, art. 162.º; Lei n.º 12/23, art. 182.º |
| Q9 | Articulação entre feriados nacionais, feriados locais e tolerâncias de ponto | Lei n.º 10/11, art. 4.º, art. 5.º, art. 7.º; Lei n.º 11/18 |
| Q10 | Competência fiscalizadora e sancionadora da Inspecção Geral do Trabalho | Lei n.º 12/23; Lei n.º 10/11; Lei n.º 11/18 |
| Q11 | Alterações legislativas relevantes até 15 de Novembro de 2026 | Pesquisa §5 e demais fontes oficiais |
| Q12 | Competência do Executivo e dos Governos Provinciais para decretar tolerâncias de ponto | Lei n.º 10/11, art. 5.º; Lei n.º 10/11, art. 10.º |

## 4. Contexto funcional do Machine RH

### 4.1. Workflow pretendido

```
Funcionário trabalha conforme escala;
Para cada período de processamento:
  1. Identifica-se a regra aplicável (feriado, ponte, tolerância);
  2. Computam-se dias úteis;
  3. Aplica-se escala de trabalho por trabalhador;
  4. Aplica-se descontos legais;
  5. Persiste folha OFICIAL ou SIMULAÇÃO sem persistência.
```

### 4.2. Compromissos protegidos pelo motor (Etapa A)

- Processamento OFICIAL só com regras `legalStatus = VALIDADO`
- Simulação nunca persiste registros oficiais nem amortiza descontos
- Snapshot imutável das regras utilizadas em cada processamento
- Bloqueio de aprovação se as regras não estiverem validadas

### 4.3. B1.1 já implementado (motor nacional — funções puras)

O motor nacional implementa, para uso futuro:
- os 12 feriados nacionais angolana via Lei n.º 10/11 + alteração Lei n.º 11/18;
- as 8 datas comemorativas (não suspendem actividade);
- ponte quando feriado coincide com terça ou quinta-feira;
- geração determinística do calendário anual (2026–2030);
- 12 meses validados autonomamente + 59 testes de aceitação.

Não foram implementados: feriados locais, tolerâncias de ponto, 1h30 na semana anterior à ponte, vésperas 24/31 dez, regimes especiais. A integração com payroll não está prevista nem autorizada nesta fase.

## 5. Enquadramento legislativo identificado

### 5.1. Fontes primárias (obrigatoriamente confirmáveis)

| # | Diploma | Banca de confirmação |
|---|---|---|
| 1 | Lei n.º 10/11 de 16 de Fevereiro | Diário da República, Iª Série n.º 31 de 16 de Fevereiro de 2011 |
| 2 | Lei n.º 11/18 de 28 de Setembro | Diário da República, Iª Série n.º 147 de 28 de Setembro de 2018, página 4659 |
| 3 | Lei n.º 12/23 de 27 de Dezembro | Diário da República, Iª Série n.º 245 de 27 de Dezembro de 2023 |
| 4 | Rectificação n.º 2/24 de 1 de Março | Diário da República, Iª Série de 1 de Março de 2024 (não confirmada) |
| 5 | Decreto Presidencial n.º 50/25 | Diário da República, Iª Série de 19 de Fevereiro de 2025 (não confirmado) |
| 6 | Decreto Presidencial n.º 227/18 | Diário da República, Iª Série de 27 de Setembro de 2018 |

### 5.2. Fontes institucionais

| # | Entidade | Competência |
|---|---|---|
| 1 | MAPTSS | Tutela de regras laborais; sancionador institucional |
| 2 | IGT — Inspecção-Geral do Trabalho | Fiscalização, inspecção e contra-ordenações |
| 3 | Governos Provinciais, sob proposta dos Governos Provinciais + parecer favorável do MAP-Território | Feriados locais |
| 4 | Titular do Poder Executivo | Tolerâncias de ponto por decreto |
| 5 | Diário da República | Publicação oficial das normas |

### 5.3. Fontes secundárias identificadas

| # | Fonte | Utilização |
|---|---|---|
| 1 | Lex.AO — plataforma de legislação anotada | Pesquisa auxiliar; **não é fonte oficial** |
| 2 | Angolex.com | Pesquisa auxiliar; **não é fonte oficial** |
| 3 | MAPTSS portal — Circular 05/2021 (imagem); Circular 01/2022 (imagem) | Não lida; circulares M 05/2021 e M 01/2022 |
| 4 | Jornal de Angola — tolerância em Benguela (Maianga) | Interpretação operacional |
| 5 | Novo Jornal — tolerância em Lunda-Sul | Interpretação operacional |

### 5.4. Documentos identificados, pendentes de verificação integral

| # | Documento | Estado actual |
|---|---|---|
| 1 | Lei n.º 12/23, art. 199.º — texto integral | Não confirmado integralmente |
| 2 | Circular MAPTSS n.º 05/2021 | Não confirmado (imagem apenas) |
| 3 | Circular MAPTSS n.º 01/2022 | Não confirmado (imagem apenas) |
| 4 | Rectificação n.º 2/24 — texto integral | Não confirmado |
| 5 | Decreto Presidencial n.º 50/25 — texto integral | Não confirmado |
| 6 | Decreto Presidencial n.º 227/18 (INSS) | Não confirmado |
| 7 | Decreto Presidencial com tabela IRT vigente em 2026 | Não confirmado — competência da AGT |
| 8 | Diplomas e despachos relativos a tolerâncias de ponto publicados em 2026 | Não catalogados |
| 9 | Convenções colectivas aplicáveis ao sector do cliente (a definir em implementação) | Aplicáveis após definição |

**Cada um destes documentos tem de ser confirmado pelo advogado especializado no momento da apreciação do dossier.**

## 6. Questões jurídicas para apreciação

### 6.1. Q1 — Interpretação de «semana que antecede a ponte»

- Lei n.º 11/18, art. 6.º, n.º 3:
> «Na semana que anteceder a ponte é acrescida uma hora e meia diária no período normal de trabalho.»

**Dúvidas para parecer:**
- O que se entende pela expressão «semana que antecede a ponte»?
- Quais são os dias considerados para efeito do acréscimo?
- A obrigação nasce única e exclusivamente quando há ponte?
- Qual o cálculo a aplicar para cada dia útil da semana anterior?
- Qual é a natureza jurídica do acréscimo — extraordinário vs adicional fixo?
- Aplica-se a todos os trabalhadores ou apenas a uma categoria?
- Existe jurisprudência aplicável?

### 6.2. Q2 — Acréscimo diário de 1h30 no período normal de trabalho

**Dúvidas para parecer:**
- O acréscimo de 1h30 diário na semana anterior é: (i) trabalho extraordinário sujeito a remuneração +50%; (ii) adicional automático sem natureza de trabalho extraordinário; (iii) ou outro?
- Como é classificado em termos de descanso / compensação?
- Como se contabiliza no registo de presenças?
- Aplica-se em que circunstâncias aos trabalhadores de horários especiais?
- Como se aplica ao trabalhador em turnos (rotativo, nocturno, contínuo)?
- Aplica-se ao empregador, ao trabalhador, ou a ambos?

### 6.3. Q3 — Aplicação das pontes aos trabalhadores por turnos

**Dúvidas para parecer:**
- Aplica-se o regime de ponte a trabalhadores em regime de turnos?
- Em que condições?
- Qual a remuneração aplicável e os dias abrangidos?
- Como se articula com o descanso compensatório?

### 6.4. Q4 — Aplicação das pontes a empregadores em funcionamento contínuo

**Dúvidas para parecer:**
- As entidades cujo funcionamento, por natureza, não pode ser interrompido aplicam o regime de ponte?
- Qual a razão legal dessa exclusão (ou inclusão)?
- O empregador em funcionamento contínuo obriga-se ao acréscimo de 1h30?
- Como se implementa a aplicação da regra para o funcionamento contínuo?

### 6.5. Q5 — Interrupção às 12h30 nos dias 24 e 31 de Dezembro

**Dúvidas para parecer:**
- Qual a natureza da "interrupção da actividade" e o seu alcance?
- Aplica-se a todos os trabalhadores, incluindo turnos?
- A exclusão para funcionamento contínuo é automática para todas as actividades incluídas?
- Como se remuneram os períodos entre 08:00 e 12:30 e entre 12:30 e 24:00 para um turno com início às 06:00 ou às 14:00?
- Há corte salarial para a tarde não trabalhada?

### 6.6. Q6 — Excepções aplicáveis aos regimes de funcionamento contínuo

**Dúvidas para parecer:**
- Em que actividades, sectores e regimes se aplica a excepção de funcionamento contínuo?
- Quem reconhece formalmente essa excepção?
- mediante que ato?
- É automática ou requer pedido?

### 6.7. Q7 — Remuneração do trabalho prestado em feriados por trabalhadores por turnos

**Dúvidas para parecer:**
- Qual o regime de remuneração para turnos que prestam serviço em feriados nacionais?
- Pode o adicional de feriado ser cumulado com adicional nocturno (art. 182.º LGT) ou adicional de turno (art. 162.º)?
- É possível substituir a remuneração por descanso compensatório?  Em qualquer caso entra o trabalhador?
- Como se remunera ao trabalhador em turno que presta actividade em feriado?

### 6.8. Q8 — Adicional nocturno vs adicional de turno

**Dúvidas para parecer:**
- Existem dois adicionais independentes (nocturno e de turno)?
- Em que situações são cumuláveis ou mutuamente exclusivos?
- O art. 162.º n.º 2 abrange o art. 182.º LGT? (Em sentido idêntico ao texto do diploma, LGT art. 162.º: "é aplicável o adicional nocturno previsto no artigo 182.º")

### 6.9. Q9 — Articulação entre feriados nacionais, feriados locais e tolerâncias

**Dúvidas para parecer:**
- Como se ordenam esses três regimes no calendário de cada trabalhador?
- Qual a prioridade entre eles em caso de sobreposição?
- Podem coexistir no mesmo município um feriado nacional e um feriado local no mesmo dia?
- A tolerância de ponto prioriza ou suplementa o feriado nacional?
- Como se representa nas folhas um dia classificado como tolerância de meio-dia?

### 6.10. Q10 — Competência fiscalizadora e sancionadora da Inspecção Geral do Trabalho

**Dúvidas para parecer:**
- Em que circunstâncias a IGT pode aplicar coimas e sanções pelo incumprimento do regime das pontes?
- Quais as competências da IGT em casos de violação da legislação laboral?
- Como se processa o procedimento sancionatório?
- Em que casos se autuam e aplicam sanções administrativas?

### 6.11. Q11 — Alterações legislativas relevantes até 15 de Novembro de 2026

**Dúvidas para parecer:**
- Que alterações legislativas publicadas em 2025 ou 2026 afectam o regime de pontes?
- Há directivas ou instruções do MAPTSS/IGT para 2026?
- As Circulares MAPTSS Circular 05/2021; Circular 01/2022 — têm conteúdo aplicável às pontes?
- Há alguma alteração antes da data de hoje que não foi localizada?

### 6.12. Q12 — Competência do Executivo e dos Governos Provinciais para decretar tolerâncias de ponto

**Dúvidas para parecer:**
1. Quais autoridades têm competência legal para decretar tolerâncias de ponto?
2. Qual o fundamento na Lei n.º 10/11, especialmente o artigo 5.º?
3. Quais são os requisitos formais e materiais para a validade desses actos?
4. Qual o alcance territorial de uma tolerância decretada por um Governo Provincial?
5. Pode uma tolerância abranger apenas determinado município, estabelecimento ou sector?
6. Como distinguir uma tolerância nacional de uma tolerância provincial?
7. Que documentação oficial deve ser utilizada pelo Machine RH para reconhecer uma tolerância?
8. Como deve o sistema tratar actos cuja autenticidade ou âmbito territorial não estejam confirmados?

## 7. Perguntas objectivas ao advogado

A seguir, 12 perguntas (correspondentes a Q1–Q12):

**Q1 — «Semana que antecede a ponte».** Como se operacionaliza esta expressão, tendo em conta o art. 6.º, n.º 3, da Lei n.º 11/18? Identifique períodos, dias úteis e natureza jurídica do acréscimo, bem como aplicabilidade a turnos.

**Q2 — 1h30 diária no período normal de trabalho.** É obrigação jurídica decorrente da Lei n.º 11/18 art. 6.º n.º 3? Tem natureza de trabalho extraordinário? Aplica-se também a trabalhadores de horários especiais e turnos? Aplica-se ao empregador, ao trabalhador, ou a ambos?

**Q3 — Aplicação das pontes a trabalhadores por turnos.** Aplica-se o regime de ponte a trabalhadores em regime de turnos? Em que condições? Qual a remuneração aplicável e os dias abrangidos?

**Q4 — Aplicabilidade das pontes a empregadores em funcionamento contínuo.** As entidades cujo funcionamento, por natureza, não pode ser interrompido aplicam o regime de ponte? Qual a razão legal dessa exclusão (ou inclusão)?

**Q5 — Interrupção 12h30 nos dias 24 e 31 de Dezembro.** Qual a natureza da interrupção e o seu alcance? Quais trabalhadores está abrangida? Quais as exclusões para funcionamento contínuo?

**Q6 — Excepções aplicáveis aos regimes de funcionamento contínuo.** Em que actividades, sectores e regimes se aplica a excepção de funcionamento contínuo? Quem reconhece formalmente essa excepção?

**Q7 — Remuneração do trabalho prestado em feriados por trabalhadores por turnos.** Qual o regime de remuneração e adicionais aplicáveis? Há descanso compensatório? Pode haver substituição por remuneração adicional?

**Q8 — Adicional nocturno e adicional de turno.** Existem dois adicionais independentes? Em que situações são cumuláveis? Qual a relação entre o art. 162.º e o art. 182.º da LGT?

**Q9 — Articulação entre feriados nacionais, feriados locais e tolerâncias.** Como se ordenam esses três regimes no calendário de cada trabalhador? Qual a prioridade entre eles em caso de sobreposição?

**Q10 — Competência fiscalizadora e sancionadora da Inspecção Geral do Trabalho.** Em que circunstâncias a IGT pode aplicar coimas e sanções pelo incumprimento do regime das pontes?

**Q11 — Alterações legislativas até 15 de Novembro de 2026.** Há legislação, regulamento, circular ou decisão publicada até 15 de Novembro de 2026 que revogue, refine ou confirme o regime das pontes, do 1h30 ou do 12h30 em 24 e 31 de Dezembro?

**Q12 — Competência do Executivo e dos Governos Provinciais para decretar tolerâncias.** Quais autoridades podem decretar tolerâncias de ponto, ao abrigo da Lei n.º 10/11, art. 5.º? Quais as condições para a sua validade (forma, prazo, sequência)? Pode a tolerância aplicar-se a um município, estabelecimento ou sector específico? Qual a diferença entre uma tolerância decretada pelo Executivo e uma decretada pelo Governo Provincial? Quais os actos administrativos que o Machine RH deve utilizar como prova documental?

## 8. Cenários ilustrativos

### Cenário A — Trabalhador normal em semana de ponte

Gerente, horário normal Seg–Sex 08:00–17:00 (1h almoço não remunerada). Feriado à terça. Ponte decretada para segunda-feira anterior.

**Dúvida concreta:** Tem o trabalhador direito a 1h30 diária adicional na semana anterior à ponte, conforme art. 6.º n.º 3 da Lei n.º 11/18? Como se aplica e como se remunera?

### Cenário B — Trabalhador em turnos rotativos

Escala: 06:00–14:00, 14:00–22:00, 22:00–06:00. Feriado terça-feira.

**Dúvida concreta:** Aplica-se a ponte a este trabalhador? Aplica-se 1h30 diária? Em que dias? Há descanso compensatório?

### Cenário C — Trabalhador nocturno em horário fixo

Horário fixo 22:00–06:00. Feriado terça-feira.

**Dúvida concreta:** Aplica-se adicional nocturno (art. 182.º LGT) e adicional de feriado (Lei n.º 10/11 art. 8.º) acumulativamente? Aplica-se ponte neste horário?

### Cenário D — Trabalhador de entidade em funcionamento contínuo

Unidade produtiva 24/7. Feriado terça-feira.

**Dúvida concreta:** A entidade está excluída da "suspensão" de actividade? Como se aplicam adicionais? Aplica-se 1h30 na semana anterior à ponte?

### Cenário E — Trabalhador escalado para trabalhar num feriado

Escala inclui feriado nacional.

**Dúvida concreta:** Lei n.º 10/11 art. 7.º — o trabalhador não pode ser obrigado a prestar trabalho em feriado? Que regime de trabalho é aplicado? Há descanso compensatório? Como se remunera?

### Cenário F — Trabalhador num município abrangido por tolerância de ponto

Decreto do Governo Provincial para um dia específico.

**Dúvida concreta:** O trabalhador tem direito a não comparecer? Há corte salarial? Há compensação? Quem aplica coimas se o empregador obrigar o trabalhador a comparecer?

### Cenário G — Trabalhador escalado para 24 ou 31 de Dezembro

Trabalhador escalado para turno de 06:00 às 14:00 no dia 24 de Dezembro (Natal).

**Dúvida concreta:** Aplica-se a interrupção a partir das 12h30? Quais trabalhadores estão excluídos? Há corte salarial para a tarde? Há compensação? Como se remunera a manhã trabalhada e a tarde suspensa?

### Cenário H — Trabalhador com turno que atravessa o dia 24/12

Trabalhador escalado para turno de 22:00 às 06:00 no dia 23/12 (turno que atravessa a véspera de Natal).

**Dúvida concreta:** Como se articula a suspensão a partir das 12h30 de 24/12? O trabalhador é obrigado a continuar? Há remuneração diferenciada? Quais as excepções?

## 9. Riscos de interpretação incorrecta

1. **Corte salarial excessivo** — aplicação de penalizações a trabalhadores sem base legal;
2. **Provisionamento insuficiente** — ruína da folha por não aplicar o acréscimo a que o empregador está obrigado;
3. **Conflito laboral e eventual litígio** — falta de pagamento de acréscimo ou adicional;
4. **Risco de fiscalização** — Inspecção Geral do Trabalho abrir procedimento sancionatório;
5. **Coimas** — contra-ordenações laborais (até 17 salários médios, em casos de não pagamento do subsídio de Natal);
6. **Tratamento discriminatório** — uns trabalhadores recebem benefícios sem base; outros não, por falta de critérios objectivos;
7. **Software de folha de pagamento invasor** — comportamento automático sem o devido parecer;
8. **Risco reputacional** — perante clientes e tribunal laboral.

## 10. Regras que não devem ser automatizadas antes do parecer

| Regra | Motivo |
|---|---|
| Calcular 1h30 diária na semana anterior à ponte | Sem definição operacional |
| Aplicar a ponte a trabalhadores em turnos contínuos | Sem confirmação |
| Aplicar a ponte a trabalhadores por turnos rotativos | Sem confirmação |
| Aplicar 12h30 manhã de véspera a trabalhadores em turnos | Sem confirmação |
| Cálculo de remuneração de feriado aplicável a turnos | Sem confirmação |
| Supressão automática por tolerância de ponto | Requer decreto válido |
| Aplicar feriado local a todas as empresas do município | Sem critério objectivo |
| 1h30 na semana anterior à ponte com natureza de obrigação trabalhista | Sem definição |
| Dependência de cálculo automático do adicional nocturno + feriado + turno | Pendente validação jurídica |
| Condição de pagamento integral para falta justificada em feriado | Sem base legal suficiente |

Nenhum destes itens deve estar implementado antes do parecer jurídico.

## 11. Documentos e diplomas que precisam de confirmação

| # | Diploma | Estado actual |
|---|---|---|
| 1 | Lei n.º 10/11 — texto integral | Ver §5.1 |
| 2 | Lei n.º 11/18 — texto integral | Ver §5.1 |
| 3 | Lei n.º 12/23 — texto integral; art. 199.º | Ver §5.1 |
| 4 | Rectificação n.º 2/24 | Ver §5.1 |
| 5 | Decreto Presidencial n.º 50/25 | Ver §5.1 |
| 6 | Decreto Presidencial n.º 227/18 (INSS) | Ver §5.1 |
| 7 | Decreto Presidencial com tabela IRT 2026 | Ver §5.1 |
| 8 | Circulares MAPTSS (Circular 05/2021 e Circular 01/2022) | Ver §5.4 |
| 9 | Diplomas de tolerância de ponto publicados até 15 Nov 2026 | Ver §5.4 |
| 10 | Convenções colectivas aplicáveis ao cliente | Aplicável após definição |

## 12. Modelo de resposta a preencher pelo advogado

Para cada questão, o advogado deve indicar os 10 campos seguintes:

| # | Pergunta | Diploma | Artigo | Conclusão | Fundamentação | Interpretação | Condições/Excepções | Grau de certeza | Recomendação | Data do parecer | Identificação do parecer |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Q1 | Semana anterior à ponte |  |  |  |  |  |  |  |  |  |  |
| Q2 | Acréscimo 1h30 |  |  |  |  |  |  |  |  |  |  |
| Q3 | Aplicação das pontes a turnos |  |  |  |  |  |  |  |  |  |  |
| Q4 | Aplicação das pontes a entidades em funcionamento contínuo |  |  |  |  |  |  |  |  |  |  |
| Q5 | Interrupção 12h30 em 24 e 31 dez |  |  |  |  |  |  |  |  |  |  |
| Q6 | Excepções para funcionamento contínuo |  |  |  |  |  |  |  |  |  |  |
| Q7 | Remuneração de feriado em turnos |  |  |  |  |  |  |  |  |  |  |
| Q8 | Articulação nocturno/turno |  |  |  |  |  |  |  |  |  |  |
| Q9 | Articulação feriados/tolerâncias |  |  |  |  |  |  |  |  |  |  |
| Q10 | Competência sancionadora da IGT |  |  |  |  |  |  |  |  |  |  |
| Q11 | Alterações legislativas até 15 Nov 2026 |  |  |  |  |  |  |  |  |  |  |
| Q12 | Competência do Executivo/Provincial para tolerâncias |  |  |  |  |  |  |  |  |  |  |

**Cada linha deve ser preenchida integralmente. Não pré-preencher.**

## 13. Recomendações para implementação tecnológica após validação

Após parecer do advogado, a implementação deverá observar:

1. **B1.1 preservado** — motor nacional ostenta os feriados, pontes e comemorativas — tudo determinístico e isolado;
2. **B1.2 mantida** — documentação jurídica rigorosa, fontes confirmadas;
3. **B1.3** — implementação de feriados locais por estabelecimento, mediante configuração explícita; tolerâncias de ponto como entidades externas parametrizáveis validadas;
4. **B1.4** — integração de adicionais de retribuição em feriados respeitantes a turnos;
5. **Integração payroll** — exige validação completa das regras acima validadas pelo advogado;
6. **Snapshot** — preenchê-lo integralmente para cada processamento;
7. **Manutenção** — revisão legal anual.

## 14. Coerência com os documentos v0.6 / v0.7 / B1.2 / B1.1 / v0.1 / v0.2

- Os 5 documentos B1 v0.6 preservam-se intocados;
- B1.2 preserva-se como investigação jurídica interna;
- B1.1 preservada — motor nacional;
- Dossier v0.1 e v0.2 preservados como histórico;
- Este dossier v0.3 é uma derivação de ambos.

## 15. Confirmação de integridade

- Nenhum ficheiro de código, schema, migration, configuração ou documento existente foi alterado;
- Etapa A intocada;
- Documentos pessoais preservados intactos;
- Supabase, Vercel, produção intocados;
- Nenhum commit, branch ou PR criado;
- Dossiers v0.1 e v0.2 preservados.
