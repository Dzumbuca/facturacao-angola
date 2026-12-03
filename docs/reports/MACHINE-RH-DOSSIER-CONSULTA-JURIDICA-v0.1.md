# Dossier de Consulta Jurídica — Machine RH
## Calendário Laboral de Angola — B1

| Campo | Valor |
|---|---|
| Versão | v0.1 |
| Data | 2026-11-15 |
| Estado | Documento de consulta. **Não é parecer jurídico.** |
| Branch de referência: | `feat/machine-rh-b1-calendar` @ `5a2fa807dd74eb86d0a60feecd264b21034d6dbe` |
| Método: | Leitura documental + contacto pelo MAPTSS/IGT/escritório de advocacia especializado em Direito do Trabalho angolano |
| Distribuição | Advogado especializado em Direito do Trabalho angolano |

---

## 1. Identificação do projecto

**Machine RH** é um módulo de processamento de retribuição e folha de pagamento integrado no projecto **Machine Facturas**, da empresa **Black Machine** (angolanas), actualmente em desenvolvimento em `C:\Users\Administrador\Desktop\facturacao-angola`. Inclui o módulo **RH**, com folha de pagamentos, descontos, férias, licenças e regime de feriados.

O módulo é baseado em:
- Next.js 16 + React 19
- Prisma 5.22 + PostgreSQL (produção) / staging
- NextAuth v5
- Multi-tenancy com `runWithTenant` e `runWithRlsContext`
- Stacks segregadas (staging)

A **Etapa A** (protecção de processamento salarial) está implementada e aprovada.
A **Etapa B1.1** (motor nacional de calendário) está implementada e commitada; não integra payroll.
A **Etapa B1.2** é uma investigação jurídica interna, concluída com reservas.

## 2. Objectivo da consulta

Solicitar ao advogado designado que se pronuncie fundamentadamente sobre:

1. Interpretação da expressão «semana que antecede a ponte» — Lei n.º 11/18, art. 6.º, n.º 3;
2. Aplicação do acréscimo de 1h30 ao período normal de trabalho nos dias úteis que antecedem a ponte;
3. Aplicabilidade das pontes aos trabalhadores por turnos;
4. Aplicabilidade das pontes a entidades em funcionamento contínuo;
5. Interrupção da actividade laboral a partir das 12h30 nos dias 24 e 31 de Dezembro — regime normal e exclusões legais;
6. Excepções aplicáveis aos regimes de funcionamento contínuo;
7. Remuneração do trabalho prestado em feriados por trabalhadores por turnos;
8. Articulação entre adicional nocturno e adicional de turno;
9. Articulação entre feriados nacionais, feriados locais e tolerâncias de ponto;
10. Competências do Executivo e dos Governos Provinciais para decretar tolerâncias de ponto;
11. Alterações legislativas relevantes até 15 de Novembro de 2026.

## 3. Contexto funcional do Machine RH

### 3.1. Workflow pretendido

```
Funcionário trabalha conforme escala;
A cada dia trabalhado, paga-se-lhe o salário correspondente.
Para cada período de processamento:
  1. Identifica-se a regra aplicável (feriado, ponte, tolerância);
  2. Computam-se dias úteis;
  3. Aplica-se escala de trabalho por trabalhador;
  4. Aplica-se descontos legais (INSS trabalhador, IRT, etc.);
  5. Persiste folha OFICIAL ou SIMULAÇÃO sem persistência.
```

### 3.2. Compromissos protegidos pelo motor (Etapa A)

- Processamento OFICIAL só com regras `legalStatus = VALIDADO`
- Simulação nunca persiste registros oficiais nem amortiza descontos
- Snapshot imutável das regras utilizadas em cada processamento
- Bloqueio de aprovação se as regras não estiverem validadas

### 3.3. B1.1 já implementado (motor nacional — funções puras)

O motor nacional de calendário implementa, para uso futuro:
- os 12 feriados nacionais angolana via Lei n.º 10/11 + alteração Lei n.º 11/18;
- as 8 datas comemorativas (não suspendem actividade);
- ponte quando feriado coincide com terça ou quinta‑feira;
- geração determinística do calendário anual (2026–2030);
- 12 meses validados autonomously + 59 testes de aceitação.

Não foram implementados: feriados locais, tolerâncias de ponto, 1h30 na semana anterior à ponte, vésperas 24/31 **dez**, regimes especiais. A integração com payroll não está prevista nem autoriza nesta fase.

## 4. Arquitectura conceptual do calendário laboral

### 4.1. Quatro camadas conceptuais

| # | Camada | Origem |
|---|---|---|
| 1 | **Nacional** | Lei nacional — não é desactivável por empresa |
| 2 | **Territorial** | Província/município/estabelecimento onde o trabalhador presta actividade laboral |
| 3 | **Operacional** | Empresa, sector, colectivo de trabalho, acordo |
| 4 | **Individual** | Escala (turno, descanso) de cada trabalhador |

### 4.2. Oito categorias técnicas (correspondentes)

| # | Categoria | Regra legal |
|---|---|---|
| L1 | Calendário Nacional | Lei n.º 10/11 + Lei n.º 11/18 |
| L2 | Datas Comemorativas | Lei n.º 11/18 art. 3.º — não suspendem actividade |
| L3 | Calendário Territorial (local) | Lei n.º 10/11 art. 4.º |
| L4 | Calendário Operacional | Empresa/colectivo de trabalho |
| L5 | Escala Individual | Contrato individual |
| L6 | Tolerância de Ponto | Lei n.º 10/11 art. 5.º (Executivo ou Governo Provincial) |
| L7 | Vésperas 24/31 dez | Lei n.º 12/23 art. 199.º |
| L8 | Pontes | Lei n.º 11/18 art. 6.º |

L2, L6, L7 e L8 são categorias técnicas que pertencem a uma das quatro camadas conceptuais — não criam uma camada independente.

## 5. Enquadramento legislativo identificado

### 5.1. Documentos confirmados (texto obtido via Lex.AO)

| Diploma | Conteúdo confirmado | Localiza documentação |
|---|---|---|
| Lei n.º 10/11 de 16 de Fevereiro | Lei dos Feriados Nacionais e Locais — alterações pelas Leis 11/18 e 26/18 | arts. 2.º, 3.º, 4.º, 5.º, 6.º, 7.º, 8.º, 10.º |
| Lei n.º 11/18 de 28 de Setembro | Alteração aos art. 2.º, 3.º, 6.º | Art. 2.º (lista de feriados), 3.º (datas comemorativas), 6.º (pontes) |
| Lei n.º 12/23 (Lei Geral do Trabalho) | LGT | arts. 179.º–182.º (período nocturno); art. 199.º (interrupção 12h30 24/31 dez) |
| Lei n.º 7/15 de 15 de Junho | LGT revogada | não aplicada |
| Lei n.º 28/20 e Lei n.º 11/17 | IRT | fora do âmbito B1.1 |

**Próximos quadros de verificação:**
- Véspera 24/31 dez envolve art. 7.º n.º 5 da Lei n.º 10/11 (texto original de 2011), com nova redação pelo art. 199.º da Lei n.º 12/23 (exclusão para funcionamento contínuo, n.º 2). Lex.AO não foi lido nesta parte directamente.

### 5.2. Documentos ainda não confirmados textualmente nesta sessão

- Lei n.º 10/11 (Art. 4.º — feriados locais; Art. 5.º — tolerâncias; Art. 7.º — suspensão; Art. 8.º — remuneração) — lido via Lex.AO, mas **não confrontado com Diário da República**;
- Lei n.º 12/23 (art. 199.º) — lido apenas por referência em Lex.AO; texto integral não verificado;
- Decreto Presidencial n.º 50/25 (Contra-ordenações laborais);
- Rectificação n.º 2/24 (Rectifica LGT, 6 alterações);
- Circulares MAPTSS (Circular 05/2021; Circular 01/2022);
- Decreto Presidencial consolidado sobre INSS (DP 227/18).

**Cada um destes documentos tem de ser confirmado pelo advogado especializado no momento da apreciação do dossier.** Esta limitação é integralmente reconhecida.

## 6. Questões jurídicas para apreciação

### 6.1. Interpretação de «semana que antecede a ponte» — art. 6.º n.º 3

Texto do diploma (Lex.AO, Lei n.º 11/18):

> «3. Na semana que anteceder a ponte é acrescida uma hora e meia diária no período normal de trabalho.»

**Dúvidas para parecer:**
- O que se entende pela expressão «semana que antecede»?
- A «hora e meia diária» é por dia útil trabalhado (2h30 × 5 = 7h30/semana) ou aplica-se exclusivamente ao período de feriado da semana anterior à ponte (i.e., só se executa no período útil imediatamente anterior à ponte)?
- Aplica-se a todos os trabalhadores ou apenas aos de horário normal?
- Aplica-se se o feriado for quinta e a ponte for na sexta seguinte — neste caso, qual é a semana "que antecede"?
- Como se aplica quando a ponte é segunda-feira seguinte à terça-feira de feriado (Thu→Fri)?
- Existe interpretação jurisprudencial aplicável?

### 6.2. Aplicação das pontes a trabalhadores por turnos

**Dúvidas:**
- A ponte é aplicável a trabalhadores em regime de turnos contínuos ou rotativos, por não existir uma excepção expressa?
- A ponte deve aplicar-se a uma categoria específica de trabalhadores somente?
- Sendo um regime extraordinário, é considerado como parte do horário especial?

### 6.3. Aplicação das pontes a empregadores em funcionamento contínuo

**Dúvidas:**
- A suspensão na terça ou quinta-feira deve aplicar-se a empregadores cujo funcionamento, por natureza, não pode ser interrompido?
- Caso não se aplique a esses empregadores, eles mantêm o direito à hora e meia extra de 1h30 diário na semana anterior à ponte?
- Caso se aplique, a aplicação é geral ou depende de pedido da entidade?

### 6.4. Interrupção à 12h30 nos dias 24 e 31 de Dezembro

**Dúvidas:**
- Qual a natureza da "suspensão da actividade" e o seu alcance?
- Aplica-se a todos os trabalhadores — incluindo turnos?
- A exclusão para funcionamento contínuo aplica-se automaticamente a todos esses empregadores?
- Como se contabilizam horas de turno iniciado às 12h00 e terminado às 22h00 nesse dia?
- As vésperas são pagas? Se sim, com que remuneração e descontos?

### 6.5. Remuneração do trabalho prestado em feriados (turnos)

**Dúvidas:**
- Qual o regime de remuneração aplicável a turnos que prestam serviço em feriados nacionais?
- A remuneração pelo feriado pode ser complementada por outros adicionais (nocturno, adicional de turno)?
- O descanso compensatório aplica-se a trabalhadores em turnos ou a regime especial?
- É possível, mediante acordo, substituir a remuneração por descanso compensatório noutro dia?

### 6.6. Adicional nocturno vs adicional de turno vs feriado

**Dúvidas:**
- Existem dois adicionais — adicional nocturno (art. 182.º LGT, 20%) e adicional de turno rotativo (art. 162.º LGT, n.º 2 — 20%, único e indivisível por natureza do turno)?
- O adicional nocturno, quando o trabalho é nocturno em feriado, é cumulável com adicional de feriado (art. 8.º Lei 10/11) ou com adicional de turno (art. 162.º LGT)?
- O adicional de turno abrange sempre o adicional nocturno (art. 162.º n.º 2 LGT — "incluindo o adicional nocturno previsto no artigo 182.º")?
- Em que situações se acumulam?

### 6.7. Articulação entre feriados nacionais, feriados locais e tolerâncias

**Dúvidas:**
- Podem coexistir dois feriados — nacional e local — no mesmo município no mesmo dia?
- Qual o efeito em termos de remuneração se o trabalhador é escalado para trabalhar num feriado local mas o seu contrato normal é por horário fixo?
- A tolerância decretada pelo Executivo (ou pelos Governos Provinciais) suplanta ou suplementa o feriado nacional?
- Há prioridade entre tolerância e feriado?
- Como se representa nas folhas um dia classificado como tolerância parcial (meio-dia)?

### 6.8. Competências das autoridades — tolerâncias de ponto

**Dúvidas:**
- Quais são as autoridades competentes para decretar tolerâncias de ponto no âmbito da Lei n.º 10/11 art. 5.º?
- Quais são as condições estabelecidas para a tolerância ser válida?
- A tolerância pode ser decretada em qualquer momento antes do dia pretendido?
- Pode a tolerância ter âmbito territorial restrito a um município?

### 6.9. Alterações legislativas até 15 de Novembro de 2026

**Dúvidas:**
- Que alterações legislativas relevantes foram publicadas até 15 de Novembro de 2026?
- Existem directivas ou instruções do MAPTSS / IGT aplicáveis a 2026?
- As circulares MAPTSS publicadas (Circular 05/2021; Circular 01/2022) têm impacto directo no regime de pontes?
- Existe legislação nova ainda não localizada em fonte oficial que revogue ou modifique a Lei n.º 10/11 / Lei n.º 11/18 / art. 199.º da LGT?

## 7. Perguntas objectivas ao advogado

Por favor, responda explicitamente a cada pergunta:

**Pergunta 1 — «Semana que antecede a ponte».** Qual é a interpretação operacional correcta da expressão constante do art. 6.º, n.º 3, da Lei n.º 11/18? Identifique períodos, dias úteis considerados, intensidade (1h30/dia inteiro) e aplicabilidade a turnos.

**Pergunta 2 — Fortalecimento argumentativo.** A Lei n.º 11/18 (art. 6.º, n.º 3) fixa uma obrigação de 1h30 diária para a semana que antecede a ponte. É uma obrigação objectivamente accionável pelo trabalhador e susceptível de sanção pelo IGT?

**Pergunta 3 — Exclusividade a horário normal.** O disposto no art. 6.º n.º 3 é aplicável apenas aos trabalhadores com horário normal, ou também aos trabalhadores por turnos / contínuo?

**Pergunta 4 — Funcionamento contínuo.** As entidades cujo funcionamento, por natureza, não pode ser interrompido estão excluídas das pontes aplicáveis à terça ou à quinta? O motivo é o mesmo para todas as regras de feriado (art. 7.º Lei 10/11; art. 199.º LGT)?

**Pergunta 5 — Vésperas 24/31 dez.** Em que condições se aplica a interrupção a partir das 12h30 no dia 24 ou 31 de Dezembro? Quais os trabalhadores excluídos? Como se remunera o período da manhã trabalhada + tarde suspensa? Existe direito a remuneração fixa pela sessão plena?

**Pergunta 6 — Trabalho no feriado.** Como se remunera o trabalho em feriado para: (i) trabalhador horário normal; (ii) trabalhador por turnos; (iii) trabalhador com descanso compensatório? Existe a possibilidade alternativa?

**Pergunta 7 — Adicional nocturno e adicional de turno.** Existe acumulação entre adicional nocturno e adicional de turno (ou entre estes e adicional de feriado)? Quais as situações em que se confirmam primitivas comuns? O art. 162.º LGT n.º 2 abrange obrigatoriamente o art. 182.º?

**Pergunta 8 — Feriados locais e tolerâncias.** Este projecto deve implementar a configuração de feriados locais por município? Que autoridade competente os aprova? E as tolerâncias de ponto? Podem ser decretadas a qualquer momento? Quem as autoriza?

**Pergunta 9 — Competência sancionadora.** Em que circunstâncias o Inspecção Geral do Trabalho aplica coimas administrativas cabíveis por violação do regime de pontes?

**Pergunta 10 — Alterações legislativas em 2026.** Há legislação recentemente publicada (2025–2026) que modifique o regime das pontes, das férias, do trabalho nocturno ou da interrupção 24/31 dez?

**Pergunta 11 — Padlheiten todas as questões acima.** Em geral, existe interpretação conhecida (doutrina maioritária, jurisprudência) sobre estas questões?

## 8. Exemplos práticos de situações laborais

### Cenário A — Trabalhador horário normal na semana com ponte

**Contexto:** trabalhador com horário normal 08:00–17:00 (1h almoço não remunerada). Feriado à terça. Ponte decretada para segunda-feira anterior. Sexta-feira seguinte ao feriado corresponde a dia normal.

**Dúvida jurídica concreta:**  Como o trabalhador presta actividade laboral na semana que antecede a ponte (i.e. segunda a sexta da semana anterior), tem ele direito a um acréscimo de 1h30 diário (total 7h30)? Esse acréscimo é pago como trabalho extraordinário + 50% ou como adicional obrigatório sem natureza extraordinária? Qual o horário aplicável a partir da semana anterior (09:30 vs 08:00)? Quais as condições para o empregador não aplicar o acréscimo?

### Cenário B — Trabalhador em turnos rotativos

**Contexto:** trabalhador em regime de turnos, escala rotativa 06:00–14:00 / 14:00–22:00 / 22:00–06:00. Feriado terça-feira.

**Dúvida jurídica concreta:** Aplica-se o regime de ponte a esta categoria de trabalhador? Se aplicável, em que dias? Como se articula com o descanso compensatório que pode ser devido? Há um adicional específico?

### Cenário C — Trabalhador nocturno

**Contexto:** trabalhador horário nocturno (22:00–06:00) com horário fixo. Feriado terça-feira.

**Dúvida jurídica concreta:** Aplica-se adicional nocturno (art. 182.º) e adicional de feriado (art. 8.º Lei 10/11) acumulativamente? Se o trabalhador for escalado para trabalhar na terça-feira, tem direito a remuneração com 20% adicional nocturno + feriado como se é dia de feriado?

### Cenário D — Trabalhador de entidade em funcionamento contínuo

**Contexto:** unidade produtiva que opera em regime contínuo 24/7 (alimentação; cuidados de saúde; energia). Feriado terça-feira.

**Dúvida jurídica concreta:** A unidade produtiva está excluída da "suspensão" de actividade? A empresa deve pagar adicional de feriado para trabalho prestado? Os trabalhadores escalados devem executar trabalho normal sem suspensão? Aplica-se acréscimo de 1h30 na semana anterior à ponte?

### Cenário E — Trabalhador escalado para trabalhar num feriado

**Contexto:** trabalhador escalado para trabalhar num feriado.

**Dúvida jurídica concreta:** Lei n.º 10/11 art. 7.º — o trabalhador não pode ser obrigado a prestar trabalho em feriado? Aplica-se automaticamente o pagamento normal + acréscimo + descanso compensatório? Como se quantifica?

### Cenário F — Trabalhador num município abrangido por tolerância de ponto

**Contexto:** trabalhador num município no qual foi decretada tolerância de ponto pelo Governo Provincial para um dia específico (ex.: acidente).

**Dúvida jurídica concreta:** O trabalhador tem direito a não comparecer? Há corte salarial? A empresa pode exigir alternativas que justifiquem ausência sem coimas? Ficam os benefícios devidos?

### Cenário G — Trabalhador escalado para 24 ou 31 de Dezembro

**Contexto:** trabalhador escalado para turno de 06:00 às 14:00 no dia 24 de Dezembro.

**Dúvida jurídica concreta:** Aplica-se interrupção às 12h30? Como se compensa? Existe remuneração extra? Quais as excepções aplicáveis ao regime do trabalho em turno nessa data?

## 9. Riscos de interpretação incorrecta

1. **Corte salarial excessivo** — aplicação de penalizações a trabalhadores sem base legal.
2. **Provisionamento insuficiente** — ruína da folha de pagamento por não aplicar os acréscimos legais a que o empregador está obrigado.
3. **Conflito laboral** — litígio por falta de pagamento do 1h30 ou do adicional de feriado.
4. **Risco de fiscalização** — Inspecção Geral do Trabalho abrir procedimento concursal contra o empregador.
5. **Coimas** — contraordenações fiscais e contraordenações laborais (até 17 salários médios, em casos de não pagamento do subsídio de Natal).
6. **Decisão forçada de tratamento discriminatório** — aplicação a uns trabalhadores sem base e não a outros, por inexistência de critérios objectivos.
7. **Software de folha de pagamento invasor** — comportamento automático sem o devido parecer.
8. **Risco reputacional** — perante clientes e perante tribunal laboral.

## 10. Regras que não devem ser automatizadas antes do parecer

| Regra | Motivo |
|---|---|
| Calcular 1h30 diária na semana anterior à ponte | Sem definição operacional |
| Aplicar a ponte a trabalhadores em turnos contínuos | Sem confirmação |
| Aplicar a ponte a trabalhadores por turnos rotativos | Sem confirmação |
| Aplicar 12h30 manhã de véspera a trabalhadores em turnos | Sem confirmação |
| Cálculo de remuneração de feriado aplicável a turnos | Sem confirmação |
| Supressão automática por tolerância de ponto | Requer decreto válido |
| Automaticamente aplicar feriado local a todas as empresas do município | Sem critério objectivo estipulado |
| Aplicação do adicional de 1h30 / adicional diário da semana anterior à ponte em sentido equivalente | Sem definição legal |
| Dependência de Cálculo automático do MIR/INSS para período de ponte | Pendente AGT |
| Condição de pagamento integral para funcionário com falta justificada em feriado | Independente da função |

Nenhum destes itens deve estar implementado no código antes do parecer jurídico.

## 11. Documentos e diplomas que precisam de confirmação

| Diploma | Necessidade de confirmação |
|---|---|
| Lei n.º 10/11 (Texto integral em Diário da República) | §1 (feriados / tolerâncias / remuneração) |
| Lei n.º 11/18 (Texto integral em Diário da República) | §1 (alterações 2018) |
| Lei n.º 12/23 (Texto integral em Diário da República) | §1 (LGT: férias; nocturno; vésperas) |
| Rectificação n.º 2/24 | §1 (refine LGT) — checagem |
| Decreto Presidencial n.º 50/25 | Confirmação das coimas |
| Decreto Presidencial consolidado sobre INSS | §1 (contribuição base) |
| Decreto Presidencial consolidado sobre IRT 2026 | §1 (IRT) — responsabilidade AGT |
| Circulares MAPTSS (Circular 05/2021; Circular 01/2022) | Confirmação de conteúdo específico das pontes |
| Decreto Provincial de tolerância local para 2026 | §1 (registo temporário de tolerâncias) |
| Tabela IRT de 2026 | §1 — confirmação AGT |

## 12. Modelo de conclusões a preencher pelo advogado

| Pergunta | Resposta fundamentada | Referência legal verdadeira |
|---|---|---|
| 1. «Semana que antecede a ponte» — operacionalização |  |  |
| 2. 1h30 diária obrigatória? |  |  |
| 3. Aplicação a turnos |  |  |
| 4. Aplicação a funcionamento contínuo |  |  |
| 5. Interrupção 12h30 nas vésperas |  |  |
| 6. Remuneração e adicionais de feriado |  |  |
| 7. Cumulativo nocturno / adicional de turno / feriado |  |  |
| 8. Competência de autoridades provinciais e tolerâncias |  |  |
| 9. Alterações legislativas 2026 |  |  |
| 10. Esclarecimento / aplicação em geral |  |  |

## 13. Recomendações para implementação tecnológica após validação

Após o parecer do advogado, a implementação deverá observar:

1. **B1.1 preservado** — motor nacional ostenta feriados, pontes, comemorativas — tudo determinístico e isolado.
2. **B1.2 disponibiliza** — documentação jurídica rigorosa, fontes confirmadas e perguntas respondidas.
3. **B1.3** — implementação de feriados locais por estabelecimento, mediante configuração explícita; tolerâncias de ponto como entidades externas parametrizáveis validadas.
4. **B1.4** — integração de adicionais de retribuição em feriados (LNFS) respeitantes.
5. **Sem esta sequência** — nenhuma integração com payroll.
6. **Snapshot** — ocupa-se preenchendo cada campo.
7. **Manutenção** — revisão legal anual (eventual mudança legislativa).

## 14. Coerência com os documentos v0.6 / v0.7 / B1.2

- Os 5 documentos B1 v0.6 preservam-se intocados.
- O B1.2 documento de investigação também se preserva.
- Este dossier é uma derivação de ambos para preparar consulta.
- Todas as pendências jurídicas identificadas em B1.2 estão aqui transpostas para o dossier.
- Nenhuma regra está apresentada como confirmada onde a base é insuficiente.
- Nenhuma regra depende exclusivamente de fonte secundária não verificada (exceto onde indicado).

## 15. Declaração final

- Nenhum ficheiro de código, schema, migration, configuração ou documento existente foi alterado.
- Etapa A intocada.
- Documentos pessoais preservados intactos.
- Supabase, Vercel, produção intocados.
- Nenhum commit, branch ou PR criado.
