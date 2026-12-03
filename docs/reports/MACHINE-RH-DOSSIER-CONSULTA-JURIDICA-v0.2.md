# Dossier de Consulta Jurídica — Machine RH
## Calendário Laboral de Angola — B1 (versão 0.2)

| Campo | Valor |
|---|---|
| Versão | v0.2 |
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

- **Empresas angolanas** — sede e estabelecimentos distintos em províncias e municípios diferentes;
- **Sectores não especificados** — comércio, serviços, indústria, agricultura;
- **Força de trabalho diversificada** — trabalhadores com horário normal (Seg–Sex), trabalhadores por turnos (rotativos, nocturnos), trabalhadores em regimes especiais;
- **Cumprimento de convenções colectivas** — tanto sectoriais como específicas de cada empresa;
- **Entidades com funcionamento normal** — suspensão total aos feriados; e **entidades com funcionamento contínuo** — funcionamento em feriado nos serviços que não possam ser interrompidos;
- **Software para desktop e web** — implementação flexível de regimes de trabalho por embalagem.

**Estes são cenários de utilização previstos. Não são características confirmadas de um cliente concreto.** O sistema será configurado por tenant através de interface própria (em desenvolvimento normal).

## 3. Objectivo da consulta

Solicitar ao advogado designado que se pronuncie fundamentadamente sobre:

| # | Questão | Referência legal |
|---|---|---|
| Q1 | Interpretação da expressão «semana que antecede a ponte», prevista na Lei n.º 11/18 | Lei n.º 11/18, art. 6.º, n.º 3 |
| Q2 | Acréscimo de 1h30 diária no período normal de trabalho nos dias úteis que antecedem a ponte | Lei n.º 11/18, art. 6.º, n.º 3 |
| Q3 | Aplicabilidade das pontes a trabalhadores por turnos | Lei n.º 11/18, art. 6.º; Lei n.º 12/23 |
| Q4 | Aplicabilidade das pontes a empregadores em funcionamento contínuo | Lei n.º 10/11, art. 7.º; Lei n.º 12/23, art. 199.º |
| Q5 | Interrupção da actividade laboral a partir das 12h30 nos dias 24 e 31 de Dezembro | Lei n.º 12/23, art. 199.º; Lei n.º 10/11, art. 7.º, n.º 5 |
| Q6 | Excepções aplicáveis aos regimes de funcionamento contínuo | Lei n.º 12/23, art. 199.º, n.º 2; Lei n.º 10/11 |
| Q7 | Remuneração do trabalho prestado em feriados por trabalhadores por turnos | Lei n.º 10/11, art. 8.º; Lei n.º 12/23 |
| Q8 | Articulação entre adicional nocturno e adicional de turno | Lei n.º 12/23, art. 162.º, art. 182.º |
| Q9 | Articulação entre feriados nacionais, feriados locais e tolerâncias de ponto | Lei n.º 10/11, art. 4.º, art. 5.º, art. 7.º; Lei n.º 11/18 |
| Q10 | Competência sancionadora da IGT por violação do regime de pontes | Lei n.º 12/23; Lei n.º 10/11; Lei n.º 11/18 |
| Q11 | Alterações legislativas relevantes até 15 de Novembro de 2026 | Pesquisa §5 e demais fontes oficiais |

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

- Processamento OFICIAL só com regras `legalStatus = VALIDADO`;
- Simulação nunca persiste registros oficiais nem amortiza descontos;
- Snapshot imutável das regras utilizadas em cada processamento;
- Bloqueio de aprovação se as regras não estiverem validadas.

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
| 2 | Lei n.º 11/18 de 28 de Setembro | Diário da República, Iª Série n.º 147 de 28 de Setembro de 2018 |
| 3 | Lei n.º 12/23 de 27 de Dezembro | Diário da República, Iª Série n.º 245 de 27 de Dezembro de 2023 |
| 4 | Rectificação n.º 2/24 de 1 de Março | Diário da República, Iª Série n.º 38 de 1 de Março de 2024 (não confirmada) |
| 5 | Decreto Presidencial n.º 50/25 | Diário da República, Iª Série de 19 de Fevereiro de 2025 (não confirmado) |
| 6 | Decreto Presidencial n.º 227/18 | Diário da República, Iª Série de 27 de Setembro de 2018 |

### 5.2. Fontes institucionais

| # | Entidade | Competência |
|---|---|---|
| 1 | MAPTSS | Tutela de regras laborais; Sancionador institucional |
| 2 | IGT — Inspecção-Geral do Trabalho | Fiscalização, inspecção e contra-ordenações |
| 3 | Governo Provincial, sob proposta dos Governos Provinciais + parecer favorável do MAP-Território | Feriados locais |
| 4 | Titular do Poder Executivo | Tolerâncias de ponto |
| 5 | Diário da República | Publicação oficial das normas |

### 5.3. Fontes secundárias identificadas

| # | Fonte | Utilização |
|---|---|---|
| 1 | Lex.AO | Pesquisa auxiliar — não é fonte oficial |
| 2 | Angolex.com | Pesquisa auxiliar — não é fonte oficial |
| 3 | MAPTSS portal — Circular 05/2021 (IP-onlyimagem) e Circular 01/2022 | Não conferida; o conteúdo não foi lido |
| 4 | Jornal de Angola — tolerância em Benguela (Maianga, Bengo — exemplo) | Referência local |
| 5 | Novo Jornal — tolerância em Lunda-Sul | Referência local |

### 5.4. Documentos identificados, pendentes de verificação integral

| # | Documento | Estado actual |
|---|---|---|
| 1 | Lei n.º 12/23, art. 199.º — texto integral | Não confirmado integralmente |
| 2 | Circular MAPTSS n.º 05/2021 | Não confirmado (imagem apenas) |
| 3 | Circular MAPTSS n.º 01/2022 | Não confirmado (imagem apenas) |
| 4 | Rectificação n.º 2/24 — texto integral | Não confirmado |
| 5 | Decreto Presidencial n.º 50/25 — texto integral | Não confirmado |
| 6 | Decreto Presidencial n.º 227/18 (INSS) | Não confirmado |
| 7 | Decreto Presidencial com tabela IRT vigente em 2026 | Não confirmado — responsabilidade da AGT |
| 8 | Diplomas e despachos relativos a tolerâncias de ponto publicados em 2026 | Não catalogados |
| 9 | Convenções colectivas aplicáveis ao sector do cliente (a definir) | Não aplicável nesta fase |

**Cada um destes documentos tem de ser confirmado pelo advogado especializado no momento da apreciação do dossier.**

## 6. Questões jurídicas para apreciação

### 6.1. Interpretação de «semana que antecede a ponte» — Lei n.º 11/18, art. 6.º, n.º 3

Texto do diploma (Lex.AO):

> «3. Na semana que anteceder a ponte é acrescida uma hora e meia diária no período normal de trabalho.»

**Dúvidas para parecer:**
- O que se entende pela expressão «semana que antecede a ponte»?
- Quais são os dias considerados para efeito do acréscimo?
- A 1h30 é computada por cada dia útil da semana anterior (consórcio 1h30 × dias úteis = x horas adicionais por semana)?
- O acréscimo é aplicável a todos os trabalhadores, ou apenas a uma categoria?
- Qual o horário aplicável na semana anterior à ponte?
- Existe jurisprudência ou orientação do MAPTSS sobre o tema?

Não apresentar a 1h30 como obrigação confirmada. Esta questão é **premissas gerais** sujeita a esclarecimento.

### 6.2. Natureza jurídica do acréscimo — Trabalho adicional

**Dúvidas:**
- O acréscimo de 1h30 diário na semana anterior é: (i) trabalho extraordinário sujeito a remuneração +50%; (ii) adicional automático sem natureza de trabalho extraordinário; (iii) ou outro?
- Como é classificado em termos de descanso / compensação?
- Como se contabiliza no registo de presenças?

### 6.3. Adicional de 1h30 vs turnos

**Dúvidas:**
- Aplica-se a trabalhadores em regime de turnos (nocturno, rotativo, contínuo ou intermitente)?
- Como se aplica quando o trabalhador está inserido em escala especial que não cobre dias úteis com 08:00–17:00?

### 6.4. Aplicação das pontes a trabalhadores por turnos

**Dúvidas:**
- Aplica-se a trabalhadores em regime de turnos contínuos ou rotativos?
- Aplicável a uma categoria de trabalhadores especificamente?
- Em caso positivo, em que dias?
- Como se articula com o descanso compensatório?

### 6.5. Aplicação das pontes a empregadores em funcionamento contínuo

**Dúvidas:**
- Como se articula a ponte com o funcionamento contínuo?
- O empregador em funcionamento contínuo obriga-se a 1h30 diário na semana anterior?
- Como se implementa a aplicação da regra para o funcionamento contínuo?

### 6.6. Interrupção às 12h30 nos dias 24 e 31 de Dezembro

**Dúvidas:**
- Qual a natureza da "suspensão da actividade" e o seu alcance para o regime normal?
- Aplica-se a todos os trabalhadores, incluindo turnos?
- A exclusão do n.º 2 do art. 199.º LGT para funcionamento contínuo é automática para todas estas actividades?
- Como se remuneram os períodos entre as 08:00 e as 12:30 e entre as 12:30 e as 06:00 para um turno com início às 06:00 ou às 14:00?
- Há corte salarial para a tarde não trabalhada?

### 6.7. Excepções aplicáveis aos regimes de funcionamento contínuo

**Dúvidas:**
- Mediante que documento se reconhece o regime de funcionamento contínuo?
- Quais as actividades que caracterizam o funcionamento contínuo?
- Há exclusão da suspensão de horas / dias laborais para essas actividades?

### 6.8. Remuneração do trabalho prestado em feriados por trabalhadores por turnos

**Dúvidas:**
- Qual o regime de remuneração para turnos que prestam serviço em feriados nacionais?
- Pode o adicional de feriado ser cumulado com adicional nocturno (art. 182.º LGT) ou adicional de turno (art. 162.º)?
- É possível substituir a remuneração por descanso compensatório? Em qualquer caso entra o trabalhador?

### 6.9. Adicional nocturno vs adicional de turno

**Dúvidas:**
- Existem dois adicionais independentes?
- Em que situações são cumuláveis ou mutuamente exclusivos?
- O art. 162.º LGT n.º 2 já abrange o art. 182.º LGT?

### 6.10. Articulação entre feriados nacionais, feriados locais e tolerâncias

**Dúvidas:**
- Podem coexistir no mesmo município um feriado nacional e um feriado local no mesmo dia?
- Qual o efeito em termos de remuneração, em termos de folha e em termos de custos?
- A tolerância de ponto prioriza ou suplementa o feriado nacional?
- Como se representa nas folhas um dia classificado como tolerância de meio-dia ou em horário reduzido?

### 6.11. Competências — autoridades provinciais e autoridades dependentes

**Dúvidas:**
- Quais autoridades podem decretar tolerâncias de ponto, nos termos da Lei n.º 10/11 art. 5.º?
- Quais as condições para serem válidas?
- Pode a tolerância de ponto ser decretada em qualquer momento antes do dia pretendido?
- Pode a tolerância de ponto aplicar-se a um município específico?

### 6.12. Competência sancionadora da IGT

**Dúvidas:**
- Quais as competências da IGT em casos de violação do regime das pontes?
- Como se processa o procedimento sancionatório?
- Em que casos a IGT aplica coimas administrativas?

### 6.13. Alterações legislativas em 2026

**Dúvidas:**
- Que alterações legislativas publicadas em 2025 ou 2026 afectam o regime de pontes?
- Há directivas ou instruções do MAPTSS/IGT para 2026?
- As Circulares MAPTSS Circular 05/2021; Circular 01/2022 — têm conteúdo aplicável às pontes?

## 7. Perguntas objectivas ao advogado

A seguir, 11 perguntas (após unificação das §2–§11):

**Q1 — «Semana que antecede a ponte».** Como se operacionaliza esta expressão, tendo em conta o art. 6.º, n.º 3, da Lei n.º 11/18? Identifique períodos, dias úteis e natureza jurídica do acréscimo, bem como aplicabilidade a turnos.

**Q2 — 1h30 diária no período normal de trabalho.** É obrigação jurídica decorrente da Lei n.º 11/18 art. 6.º n.º 3? Tem natureza de trabalho extraordinário? Aplica-se também a trabalhadores de horários especiais e turnos? Aplica-se ao empregador, ao trabalhador, ou a ambos?

**Q3 — Aplicação das pontes a trabalhadores por turnos.** Aplica-se o regime de ponte a trabalhadores em regime de turnos? Em que condições? Qual a remuneração aplicável e os dias abrangidos?

**Q4 — Aplicabilidade das pontes a empregadores em funcionamento contínuo.** As entidades cujo funcionamento, por natureza, não pode ser interrompido aplicam o regime de ponte? Qual a razão legal dessa exclusão (ou inclusão)?

**Q5 — Interrupção 12h30 nos dias 24 e 31 de Dezembro.** Qual a natureza da interrupção e o seu alcance? Quais trabalhadores está abrangida? Quais as exclusões para funcionamento contínuo?

**Q6 — Excepções aplicáveis aos regimes de funcionamento contínuo.** Em que actividades, sectores e regimes se aplica a excepção de funcionamento contínuo? Quem reconhece formalmente essa excepção?

**Q7 — Remuneração do trabalho prestado em feriados por trabalhadores por turnos.** Qual o regime de remuneração e adicionais aplicáveis? Há descanso compensatório? Pode haver substituição por remuneração adicional?

**Q8 — Adicional nocturno e adicional de turno.** Existem dois adicionais independentes? Em que situações são cumuláveis? Qual a relação entre o art. 162.º e o art. 182.º da LGT?

**Q9 — Articulação entre feriados nacionais, feriados locais e tolerâncias.** Como se ordenam esses três regimes no calendário de cada trabalhador? Qual a prioridade entre eles em caso de sobreposição?

**Q10 — Competência sancionadora da Inspecção Geral do Trabalho.** Em que circunstâncias a IGT pode aplicar coimas e sanções pelo incumprimento do regime das pontes?

**Q11 — Alterações legislativas até 15 de Novembro de 2026.** Há legislação, regulamento, circular ou decisão publicada até 15 de Novembro de 2026 que revogue, refine ou confirme o regime das pontes, do 1h30 ou do 12h30 em 24 e 31 de Dezembro?

## 8. Cenários ilustrativos

### Cenário A — Trabalhador normal em semana de ponte

Gerente, horário normal Seg–Sex 08:00–17:00 (1h almoço não remunerada). Feriado à terça. Ponte decretada para segunda-feira anterior.

**Dúvida concreta:** Tem o trabalhador direito a 1h30 diária adicional na semana anterior à ponte, conforme art. 6.º n.º 3 da Lei n.º 11/18? Como se aplica e como se remunera?

### Cenário B — Trabalhador em turnos rotativos

Escala: 06:00–14:00, 14:00–22:00, 22:00–06:00. Feriado terça-feira.

**Dúvida concreta:** Aplica-se a ponte a este trabalhador? Aplica-se 1h30 diária? Em que dias? Há descanso compensatório?

### Cenário C — Trabalhador nocturno em horário fixo

Horário fixo 22:00–06:00. Feriado terça-feira.

**Dúvida concreta:** Aplica-se adicional nocturno (art. 182.º LGT) e adicional de feriado (Lei n.º 10/11 art. 7.º) acumulativamente? Aplica-se ponte neste horário?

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
| 1 | Lei n.º 10/11 — texto integral | Ver §5.1 (pendente confirmação no Diário da República) |
| 2 | Lei n.º 11/18 — texto integral | Ver §5.1 (pendente confirmação no Diário da República) |
| 3 | Lei n.º 12/23 — texto integral; art. 199.º | Não confirmado; texto integral por verificar |
| 4 | Rectificação n.º 2/24 | Não confirmada |
| 5 | Decreto Presidencial n.º 50/25 | Não confirmado |
| 6 | Decreto Presidencial n.º 227/18 (INSS) | Não confirmado |
| 7 | Decreto Presidencial com tabela IRT 2026 | Não confirmado |
| 8 | Circulares MAPTSS (Circular 05/2021 e Circular 01/2022) | Imagens apenas; não validadas |
| 9 | Diplomas de tolerância de ponto publicados até 15 Nov 2026 | Não catalogados |
| 10 | Convenções colectivas aplicáveis ao cliente | Aplicável após definição do cliente |

## 12. Modelo de resposta a preencher pelo advogado

Para cada questão (Q1 a Q11), o advogado deve indicar:

| Campo | Descrição |
|---|---|
| Conclusão jurídica | Resposta adoptada pelo profissional |
| Diploma aplicável | Lei, decreto ou norma invocada |
| Artigo e número | Artigo, número, alínea |
| Fundamentação | Citação do diploma, princípio, lógica |
| Interpretação adoptada | Cláusula ou princípio adoptado como critério |
| Condições e excepções | Pressupostos e excludentes |
| Grau de certeza | Alta / Média / Baixa / Exigível parecer judicial |
| Recomendação operacional | Acção concreta para o software |
| Data e identificação do parecer | Data; assinatura do advogado |

**Preencher para cada uma das Q1 a Q11.** Não pré-preencher.

## 13. Recomendações para implementação tecnológica após validação

Após parecer do advogado, a implementação deverá observar:

1. **B1.1 preservado** — motor nacional ostenta os feriados, pontes e comemorativas — tudo determinístico e isolado.
2. **B1.2 mantida** — documentação jurídica rigorosa, fontes confirmadas.
3. **B1.3** — implementação de feriados locais por estabelecimento, mediante configuração explícita; tolerâncias de ponto como entidades externas parametrizáveis validadas.
4. **B1.4** — integração de adicionais de retribuição em feriados respeitantes a turnos.
5. **Integração payroll** — exige validação completa das regras acima validadas pelo advogado.
6. **Snapshot** — preenchê-lo integralmente para cada processamento.
7. **Manutenção** — revisão legal anual.

## 14. Coerência com os documentos v0.6 / v0.7 / B1.2 / B1.1

- Os 5 documentos B1 v0.6 preservam-se intocados.
- B1.2 preserva-se como investigação jurídica interna.
- B1.1 preservada — motor nacional.
- Este dossier v0.2 é uma derivação de ambos para preparar consulta.
- Todas as pendências jurídicas identificadas em B1.2 estão aqui transpostas para o dossier.
- Nenhuma regra é apresentada como confirmada onde a base é insuficiente.

## 15. Confirmação de integridade

- Nenhum ficheiro de código, schema, migration, configuração ou documento existente foi alterado.
- Etapa A intocada.
- Documentos pessoais preservados intactos.
- Supabase, Vercel, produção intocados.
- Nenhum commit, branch ou PR criado.
- Dossier v0.1 permanece intacto; este é um documento adicional.
