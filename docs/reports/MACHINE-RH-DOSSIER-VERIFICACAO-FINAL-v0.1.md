# Verificação Final — Dossier de Consulta Jurídica v0.2
## Machine RH — B1.x

| Campo | Valor |
|---|---|
| Versão | v0.1 |
| Data | 2026-11-15 |
| Alvo | `MACHINE-RH-DOSSIER-CONSULTA-JURIDICA-v0.2.md` |
| Estado | Documento de auditoria estática — não modifica o dossier |

---

## 1. Resumo executivo

A v0.2 **NÃO** está pronta para entrega ao advogado. Contém uma falha estrutural na correspondência entre as perguntas do §3 / §7 e as secções 6.x, e omite a questão das competências do Executivo e do Governo Provincial das 11 perguntas dirigidas ao advogado.

**Classificação: NECESSITA DE REVISÃO.**

## 2. Verificações

### 2.1. Existem exactamente 11 perguntas em §7?

**Sim.** §7 enumera Q1 a Q11, individualmente, cada uma com identificador único. Texto fiel:

| # | Texto (resumo fiel) |
|---|---|
| Q1 | «Semana que antecede a ponte» — como se operacionaliza, art. 6.º n.º 3 Lei 11/18; períodos, dias, natureza do acréscimo, turnos |
| Q2 | 1h30 diária no período normal de trabalho — obrigação jurídica Lei 11/18 art. 6.º n.º 3; natureza de extraordinário; aplicabilidade a horários especiais e turnos; empregador/trabalhador |
| Q3 | Aplicação das pontes a turnos — condições; remuneração; dias |
| Q4 | Aplicabilidade das pontes a empregadores em funcionamento contínuo — razão legal de exclusão ou inclusão |
| Q5 | Interrupção 12h30 nos dias 24 e 31 de Dezembro — natureza, alcance, trabalhadores abrangidos, exclusões para funcionamento contínuo |
| Q6 | Excepções aplicáveis aos regimes de funcionamento contínuo — actividades, sectores e regimes; quem reconhece |
| Q7 | Remuneração do trabalho prestado em feriados por trabalhadores por turnos — regime; adicionais; descanso compensatório; substituição |
| Q8 | Adicional nocturno e adicional de turno — dois adicionais independentes; situações cumulativas; relação art. 162.º vs art. 182.º LGT |
| Q9 | Articulação entre feriados nacionais, feriados locais e tolerâncias — ordem e prioridade |
| Q10 | Competência sancionadora da IGT por incumprimento do regime de pontes — coimas e sanções |
| Q11 | Alterações legislativas até 15 Nov 2026 — legislação/regulamento/circular/decisão |

Todas as perguntas §3 e §7 estão coerentes entre si (mesmas 11 perguntas, mesmas referências).

### 2.2. Cada pergunta tem identificador único?

**Sim.** Q1 … Q11 sem repetição.

### 2.3. A numeração é consistente em todas as secções?

**Não totalmente.** §3 ↔ §7 encontram correctamente correspondência; §6 contém **13 subsecções**, com `### 6.1` a `### 6.13`, quatro das quais **não são distinguíveis como perguntas** e uma das quais **não está incluída nas 11 perguntas**.

### 2.4. Cada pergunta de §3 corresponde à pergunta de §7?

**Sim.** Correspondência 1:1, mesmo número, mesmo teor. As 11 perguntas estão expressas em ambos.

### 2.5. Cada pergunta de §7 tem espaço de resposta em §12?

**Sim.** §12 enumera campos 1-11 correspondentes a Q1–Q11. O texto do modelo é genérico — todos os 11 Q's cabem nos 9 campos.

### 2.6. As referências legais correspondem à questão analisada?

**Em geral, sim.** Porém, em §3/Q3 ("Aplicação das pontes a turnos") — a referência indica "Lei n.º 11/18, art. 6.º; Lei n.º 12/23". Em §6.4 a questão é enquadrada como uma continuação da regra da ponte pela mesma lei — coerente.

### 2.7. A competência do Executivo para decretar tolerâncias está contemplada?

**Não.** O dossier **não** inclui nenhum Q dirigido ao advogado com esta questão. O dossier descreve, em §6.11 («Competências — autoridades provinciais e autoridades dependentes») e em §5.2 («Fontes institucionais — Titular do Poder Executivo»), definição de autoridades com competência para decretar tolerâncias. Porém, **não** coloca uma pergunta concreta ao advogado sobre essa competência.

### 2.8. A competência do Governo Provincial está contemplada?

**Não explicitamente.** §5.2 identifica "Governo Provincial, sob proposta dos Governos Provinciais" — descrever mas não pergunta. §6.11 pergunta "Quais autoridades podem decretar tolerâncias de ponto, nos termos da Lei n.º 10/11 art. 5.º?".Mas esta pergunta **não aparece** em §3 nem em §7, e portanto **não** tem espaço de resposta em §12 e **não** será respondida pelo advogado.

### 2.9. A competência sancionadora da IGT está contemplada separadamente?

**Sim — explicitamente.** Q10 em §3 e §7; §6.12 corresponde identicamente; §12 inclui-a.

### 2.10. Nenhuma destas três competências foi confundida com as outras?

**A competência da IGT foi correctamente separada.** Mas:

- As competências do **Executivo** (titular do Poder Executivo) e dos **Governos Provinciais** estão descritas como fontes institucionais em §5.2 e como dúvidas em §6.11, mas **não são perguntas separadas ou Conjunto** em §3 / §7.
- O dossier sugere ser questão mais importante para o sistema — materia isolada em §6.11 — mas omite-a da lista de questões a responder pelo advogado.
- Resumo de competências (em §6.11) inclui: pergunta sobre autoridades competentes, condições de validez, momento do decreto, âmbito territorial. Todas sem correspondente em §3/§7/§12.

## 3. Correspondência entre secções

| Pergunta | §3 (lista) | §6 (subsecção) | §7 (pergunta) | §12 (row) | Estado |
|---|---|---|---|---|---|
| Q1 | sim | §6.1 | sim | row 1 | OK |
| Q2 | sim | §6.2 (e §6.3?) | sim | row 2 | dupla sub-secção |
| Q3 | sim | §6.4 (mas referido a §6.3?) | sim | row 3 | OK |
| Q4 | sim | §6.5 | sim | row 4 | OK |
| Q5 | sim | §6.6 (mas também referida em §6.4?) | sim | row 5 | OK |
| Q6 | sim | §6.7 | sim | row 6 | OK |
| Q7 | sim | §6.8 | sim | row 7 | OK |
| Q8 | sim | §6.9 | sim | row 8 | OK |
| Q9 | sim | §6.10 | sim | row 9 | OK |
| «autoridades que decretam tolerâncias» | **não existe Q** | §6.11 | **não existe Q** | row **vazia** | **Ausente** |
| Q10 | sim | §6.12 | sim | row 10 | OK |
| Q11 | sim | §6.13 | sim | row 11 | OK |

## 4. Erros identificados

### 4.1. Pergunta ausente — Competências para decretar tolerâncias

**Problema:** A questão «Quem pode decretar tolerâncias de ponto, em que condições e com que alcance territorial?» — uma dúvida central ao sistema — existe como §6.11 e é descrita institucionalmente em §5.2, mas **não aparece como pergunta ao advogado em §3 nem em §7**, e não tem espaço de resposta em §12.

**Correcção proposta:** adicionar Q12 (ou desconhecer Q11 como Q11b) em §3 e §7:

> **Q12 — Competência para decretar tolerâncias de ponto —** Quais autoridades podem decretar tolerâncias de ponto, ao abrigo da Lei n.º 10/11 art. 5.º? Quais as condições para a sua validade? Pode a tolerância ser decretada em qualquer momento antes do dia pretendido? Pode ser aplicada ao município exclusivo com âmbito territorial restrito?

**Impacto:** sem esta pergunta, o advogado não se pronunciará sobre a competência do Executivo e dos Governos Provinciais, deixando uma lacuna fundamental na implementação das tolerâncias (L6 e L7) do motor nacional.

### 4.2. Número de subsecções em §6 não corresponde às perguntas

**Problema:** §6 contém 13 secções (6.1 – 6.13) mas só são 11 perguntas. As duplicações são:

- §6.3 («Adicional de 1h30 vs turnos») é uma sub-pergunta relacionada com Q2, não uma pergunta independente;
- §6.4 contém divergência parcialmente com Q3 (aplica-se a turnos especificamente sobreaseating).
- §6.6 («Interrupção às 12h30 nos dias 24 e 31 de Dezembro») é o que está em Q5 e Q6.
- §6.12 e §6.13 não duplicam Q10 e Q11, mas estão também fora da contagem correta das perguntas.

**Correcção proposta:** renomear secções §6 a correspondência com Q1–Q11 para evitar o descompasso entre perguntas e sub-perguntas. Reestruturar num one-to-one claro:

§6.1 ↔ Q1
§6.2 ↔ Q2
§6.3 ↔ Q3
§6.4 ↔ Q4
§6.5 ↔ Q5
§6.6 ↔ Q6
§6.7 ↔ Q7
§6.8 ↔ Q8
§6.9 ↔ Q9
§6.10 ↔ Q10
§6.11 ↔ Q11 (**nova** — competências para decretar tolerâncias)
§6.12 ↔ Q10 (renumerado Q12 mantendo número original) | Q12
§6.13 ↔ Q11 (renumerado Q13 — alterações legislativas) | Q13

Alternativamente, inserir «Competências» como Q11 bis e manter Q11 como alterações legislativas, total sub-perguntas (12 ou 13).

**Impacto:** numericamente menos visual; mais dificuldade em leitura cruzada.

### 4.3. §6.1 ainda não qualifica fonte de base sem utilizar "Lex.AO" como fonte confirmatória

**Problema:** O dossier cita Lex.AO explicitamente como fonte primária onde diz "Texto do diploma (Lex.AO)". Porém, Lex.AO é uma fonte secundária, não confirmação oficial no Diário da República.

**Correcção proposta:** identificar Lex.AO expressamente como **fonte secundária** e indicar onde se encontra o texto integral no Diário da República (Iª Série n.º 147, de 28 de Setembro 2018, página 4659).

**Impacto:** o advogado confrontará a citação com a fonte oficial — se não puder confirmar, rejeitará a citação.

### 4.4. Numeração da tabela §3 diferente da §7

**Problema:** §3 usa markdown table format (`| Q1 | … |`) onde Q2 contém "acréscimo de 1h30 diária no período normal de trabalho nos dias úteis que antecedem a ponte" e §7 usa numeração em paragrafação (`**Q2 — 1h30 diária no período normal de trabalho.**`). O texto diverge ligeiramente na forma.

**Correcção proposta:** igualar a descrição exacta.

**Impacto:** cosmético.

## 5. Confirmação específica — três competências

| Competência | Contemplação |
|---|---|
| Competência do Executivo para decretar tolerâncias de ponto | **Em falta.** Descrita em §5.2 e §6.11, mas não convertida em pergunta ao advogado. |
| Competência dos Governos Provinciais | **Em falta.** Idem. §5.2 menciona "Governo Provincial", mas sem enquadrar em Q do §3 ou §7. |
| Competência sancionadora da IGT | **Contemplada** como Q10 e §6.12. |
| (Opcional) Competência dump do MAPTSS para definir calendário | §5.4 e §11 listam documentação pendente; não há pergunta ao advogado sobre competências do MAPTSS no que concerne à regulamentação das pontes. Mesmo padrão de omissão. |
| (Opcional) Competência do INSS para contribuir para cálculo de bases | Não aplicável ao tema do dossier (responsabilidade da AGT em IRT). |

## 6. Estado final do dossier

### ✓ O que está correcto

- 11 perguntas em §3 e §7;
- §12 com campos de resposta para as 11 perguntas listadas;
- §6 contém 13 subsecções mas as 11 correspondentes estão presentes;
- §7 Q1–Q11 em estrutura granular coerente entre si;
- B1.1 preservada intacta;
- Etapa A intocada;
- Documentos pessoais intactos.

### ✗ O que está incorrecto

- Pergunta sobre competências para decretar tolerâncias (Executivo / Governo Provincial) **ausente** das perguntas formais;
- Inconsistência entre §6 (13 subsecções) e §3/§7 (11 perguntas);
- Referência de Lex.AO como "Texto do diploma" sem identificação como fonte secundária;
- Descrição diferente entre §3 e §7 na formatação das perguntas (confirraridade).

## 7. Classificação final

**NECESSITA DE REVISÃO.**

A v0.2 não está pronta para entrega ao advogado.

## 8. Recomendações específicas

1. Adicionar **Q3 (ou Q12 nova inserção)** ao dossier com perguntas sobre competências do Executivo e / dos Governos Provinciais para decretação de tolerâncias, incluindo condições de validade e alcance territorial.
2. Reorganizar §6 em correspondência 1:1 com as perguntas §3 e §7 — poderefazer como §6.1 a §6.11 (eventualmente §6.12 para nova Q12).
3. Identificar Lex.AO expressamente como fonte secundária; citar Diário da República como fonte primária.
4. Observar a distinção das duas competências (tolerância administrativa vs sancionadora).
5. Eliminar inconsistências de formatação entre §3 e §7; manter a mesma estrutura/nomenclatura.
6. Não entregar a qualquer advogado sem aplicar estas correcções.

## 9. Declarações finais

- Dossier v0.2 intocado;
- Dossier v0.1 intocado;
- Documentos B1 v0.6 e B1.2 intocados;
- Etapa A intocada;
- Schema, migrations, configurações intocados;
- Nenhum git add, commit, push ou PR;
- Produção, Supabase e Vercel intocados;
- Documentos pessoais intocados.

Aguarda autorização para revisão.
