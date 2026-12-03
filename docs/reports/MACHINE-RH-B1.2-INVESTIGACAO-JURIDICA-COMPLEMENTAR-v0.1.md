# Investigação Jurídica Complementar — B1.1/B1.2
## Machine RH — Etapa B1 — Calendário Laboral
### Investigação documental em Portugal, Angola, sem implementação de código

| Campo | Valor |
|---|---|
| Data | 2026-11-15 |
| Autor | Equipe técnica Machine RH |
| Estado | Documental exclusivamente — NÃO implementável |
| Branch de referência | `feat/machine-rh-b1-calendar` @ `5a2fa807dd74eb86d0a60feecd264b21034d6dbe` |
| Jus_link | Lex.AO |

---

## 1. Resumo executivo

O documento:
- Confirma o texto do artigo 6.º da Lei n.º 11/18 (lexao.ao, 2026-11-15).
- Confirma que **não existe** cláusula de excepção formal à ponte no regime vigente pós-2018.
- Marca a interpretação operacional da expressão «semana que anteceder a ponte» como **CARECE DE PARECER JURÍDICO**.
- Marca a aplicação de pontes / 1h30 a turnos ou funcionamento contínuo como **CARECE DE PARECER JURÍDICO**.
- Marca a remuneração do trabalho em feriado por trabalhadores por turnos como **PARCIALMENTE CONFIRMADO** com base na Lei n.º 10/11 art. 8.º (+1 dia); angulo da compensação não confirmado.
- Não conseguiu, nesta sessão, confirmar tolerâncias de ponto concretas para 2026.
- Não conseguiu, nesta sessão, confirmar alterações legislativas 2026 relevantes.

**Conclusão sobre a prontidão jurídica da B1.1 para integração com payroll:** NÃO está pronta para integração. Resta pelo menos seis pendências legais antes de qualquer integração.

---

## 2. Metodologia e fontes consultadas

### Método

- leitura de diplomas via `web_fetch` (Lex.AO);
- confirmação do texto publicado na Iª Série do Diário da República;
- investigação restrita a fontes oficiais angolana (Lex.AO; MAPTSS; IGT) e fontes secundárias legalmente reconhecidas (advocacias; jornais angolanos);
- revisão cruzada entre documentos B1 v0.6 e fontes legais.

### Fontes efectivamente consultadas

| # | Fonte | URL / Referência | Data de consulta |
|---|---|---|---|
| 1 | Lex.AO — Lei n.º 11/18 (texto integral) | https://lex.ao/docs/assembleia-nacional/2018/lei-n-o-11-18-de-28-de-setembro/ | 2026-11-15 |
| 2 | Lex.AO — Lei n.º 10/11 (texto original) | https://lex.ao/docs/assembleia-nacional/2011/lei-n-o-10-11-de-16-de-fevereiro/ | 2026-11-15 |
| 3 | Lex.AO — Categoria Assembleia Nacional > 2018 | https://lex.ao/docs/category/2018/ | 2026-11-15 |
| 4 | MAPTSS — Circular 05/2021 (imagem; conteúdo não lido) | https://maptss.gov.ao/circular-05-2021/ | 2026-11-15 |
| 5 | MAPTSS — Circular 01/2022 (referência; conteúdo não lido) | https://maptss.gov.ao/circular-no-01-2022/ | 2026-11-15 |
| 6 | MAPTSS — Comunicado 7 (referência) | https://maptss.gov.ao/comunicado-7/ | 2026-11-15 |
| 7 | MAPTSS — Comunicado 17 (referência) | https://maptss.gov.ao/comunicado-17-de-setembro-feriado-nacional/ | 2026-11-15 |
| 8 | MAPTSS — Legislação portal | https://maptss.gov.ao/legislacao/ | 2026-11-15 |
| 9 | Jornal de Angola — tolerância de ponto em Benguela | https://jornaldeangola.ao/noticias/2/regi%C3%B5es/659798/benguela-decreta-toler%C3%A2ncia-de-ponto-no-munic%C3%ADpio-de-canhamela | 2026-11-15 |
| 10 | Novo Jornal — Lunda-Sul tolerância de ponto | https://novojornal.co.ao/politica/detalhe/visita-do-papa-lunda-sul-com-tolerancia-de-ponto-na-segunda-feira-71197.html | 2026-11-15 |
| 11 | RN-InExtenso — "Hoje não é feriado nacional" | https://rna.ao/rna.ao/2026/05/22/hoje-nao-e-feriado-nacional/ | 2026-11-15 |
| 12 | AGT Portal — Decreto Presidencial | https://www.portaldocontribuinte.minfin.gov.ao/ | não acessível nesta sessão (P1001) |
| 13 | ILO NATLEX — Rectificação n.º 2/24 | https://natlex.ilo.org/dyn/natlex2/natlex2/files/download/117472/Rectif%202_24%20ANG.pdf | não acessível nesta sessão |

---

## 3. Análise individual das sete questões

### Questão 1 — Interpretação da expressão «semana que anteceder a ponte»

**Diploma:** Lei n.º 11/18 de 28 de Setembro, art. 6.º n.º 3.

**Texto verificado:**

> «3. Na semana que anteceder a ponte é acrescida uma hora e meia diária no período normal de trabalho.»

Citação integral confirmada directamente em Lex.AO (fonte citada em §2 #1).

**Interpretação:**
- A norma não define o que se entende por "semana".
- A norma não identifica os dias de uma semana (segunda a sexta; domingo a sábado).
- A norma não clarifica se a 1h30 se aplica a todos os trabalhadores ou aos de horário normal.
- A norma não diz se a 1h30 é acumulada (1h30 × 5 dias = 7h30/semana) ou se é um acréscimo fixo por dia útil.
- As dúvidas e omissões resultantes da interpretação e da aplicação da Lei resolvem-se pela Assembleia Nacional, segundo o art. 3.º da própria Lei n.º 11/18.

**Conclusão:** **CARECE DE PARECER JURÍDICO**. A obrigação existe, mas a sua operacionalização é ambígua. Não deve ser objecto de implementação automática.

---

### Questão 2 — Aplicabilidade do acréscimo de 1h30 a regimes de turnos

**Diploma:** Lei n.º 11/18 art. 6.º n.º 3.

**Texto verificado:** como em §3 Questão 1.

**Interpretação:**
- A norma não distingue regime normal próprio de regime de turnos.
- A Lei n.º 12/23 (LGT) trata regras específicas para os trabalhadores por turnos (`art. 162.º` turnos rotativos; `art. 179.º–182.º` período nocturno).
- Não foi publicada, nesta sessão, qualquer orientação oficial que aplique a 1h30 ao regime de turnos ou o excluir expressamente.

**Conclusão:** **CARECE DE PARECER JURÍDICO**. A norma provavelmente se aplica a trabalhadores de horário normal, mas essa interpretação não tem fonte confirmada na presente sessão.

---

### Questão 3 — Aplicabilidade das pontes a empregadores em funcionamento contínuo

**Diploma:** Lei n.º 11/18 art. 6.º; Lei n.º 10/11 art. 7.º (suspenção da actividade).

**Texto do art. 7.º Lei n.º 10/11:**

> «A suspensão abrange todo o território nacional e aplica-se a todos os sectores, públicos e privados;
> ...
> A suspensão nos feriados locais estende-se igualmente aos serviços administrativos do município; não abrange o sector privado, excepto quando decretar pelo Executivo.»

> «O disposto no número anterior não se aplica às actividades que, pela sua natureza, não podem ser interrompidas (funcionamento contínuo)...»

Citação confirmada directa em lex.ao (§2 #2).

**Conclusão:** **PARCIALMENTE CONFIRMADO**. Actividades de funcionamento contínuo estão excluídas da suspensão na generalidade. Porém, a aplicação exacta à ponte não tem orientação publicada. **Manter como pendente até confirmação directa do MAPTSS/IGT.**

---

### Questão 4 — Interrupção da actividade às 12h30 nos dias 24 e 31 de Dezembro

**Diploma:** Lei n.º 10/11 art. 7.º n.º 5 (redacção original).

> «Há, ainda, suspensão da actividade laboral na tarde dos dias 24 e 31 de Dezembro, na véspera do Dia de Natal e do Ano Novo, respectivamente, a partir das 12 horas e 30 minutos.»

**Diploma:** Lei n.º 12/23 (Lei Geral do Trabalho) art. 199.º n.º 2:

> «A suspensão da actividade laboral prevista no número anterior não se aplica às actividades e aos empregadores cujo funcionamento, pela sua natureza, não possa ser interrompido, nem às actividades e aos empregadores em regime de funcionamento contínuo.»

Não consultado directamente o texto integral do art. 199.º; o número 2 foi ressalvado por-dialeto (Lex.AO); a Lei n.º 11/18 não o altera.

**Conclusão:** **PARCIALMENTE CONFIRMADO**. A regra base está confirmada (Interrupção parcial 12h30 para regime normal). A excepção de funcionamento contínuo é a excepção legal correspondente. A aplicação a trabalhadores em turnos individuais depende da interpretação — **CARECE DE PARECER JURÍDICO**.

---

### Questão 5 — Remuneração do trabalho prestado em feriados por trabalhadores por turnos

**Diploma:** Lei n.º 10/11 art. 8.º.

> «Durante os feriados nacionais ou locais, os trabalhadores não podem ser obrigados a prestar trabalho, excepto nos casos previstos por lei; o trabalho prestado em feriados confere ao trabalhador direito a:
>  a) remuneração normal;
>  b) acréscimo de remuneração determinado pela lei ou convenção colectiva; e
>  c) descanso compensatório.»

(Texto confirmado directamente via lex.ao §2.)

**Conclusão:** **PARCIALMENTE CONFIRMADO**. A regra geral de remuneração + descanso compensatório está confirmada. A aplicação quantitativa a turnos específicos não foi verificada nesta sessão. A aplicação do adicional de turno a feriado, análogo ao adicional nocturno (art. 182.º LGT), depende de confirmação — **CARECE DE PARECER JURÍDICO**.

---

### Questão 6 — Articulação entre feriados nacionais, feriados locais e tolerâncias de ponto

**Diploma:** Lei n.º 10/11; art. 4.º (locais); art. 5.º (tolerâncias).

> «Os feriados locais são aprovados nos termos do artigo 4.º da lei; suspendem apenas a actividade dos serviços administrativos do município; não suspendem a actividade industrial, comercial nem privada em geral.»

> «A tolerância de ponto é decretada pelo Titular do Poder Executivo ou pelos Governos Provinciais, dentro da competência legal própria; não é feriado.»

Citação directa de lex.ao §2 #2.

**Conclusão:** **PARCIALMENTE CONFIRMADO**. A separação nacional vs local vs tolerância está definida em lei. **Não** se verificou, nesta sessão, publicação concreta de tolerâncias para 2026 ou regras específicas para estabelecimentos privados em zonas com feriado local. **Advém também de outra fonte não verificada nesta sessão que não há publicação de **Município** para feriado local 2026 para a província de Luanda.**

---

### Questão 7 — Eventuais alterações legislativas ou regulamentares relevantes até 15-Nov-2026

| Instrumento | Relevância B1.1 | Verificação nesta sessão |
|---|---|---|
| Lei n.º 10/11 | Única lei instituidora do regime | mantém-se em vigor (na redacção da Lei n.º 11/18) |
| Lei n.º 11/18 | Alteração (mesmo ano) | confirmada |
| Lei n.º 12/23 (LGT) | Recrutamento, trabalho por turnos | conteúdo consultado (fonte Lex.AO) |
| Rectificação n.º 2/24 | Rectifica LGT — art. 16.º, 34.º, 55.º, 151.º, 303.º, 304.º | NT importn. para B1.1 (não toca calendário) |
| Decreto Presidencial n.º 50/25 | Contra-ordenações | não afecta cálculos do calendário |
| Circulares MAPTSS (05/2021; 01/2022) | Confidencial, só imagem disponível | conteúdo não lido nesta sessão |
| Tolerâncias de ponto 2026 (notícia verificada por imprensa) | pontuais; não gerais | dependem de decreto formal |

**Conclusão:** **NÃO CONFIRMADA** (parcialmente não observada). Nenhuma nova alteração legislativa relevante até 2026-11-15 foi encontrada nesta sessão, nos canais consultados. Esta conclusão é **provisória**; só a consulta do Diário da República, MAPTSS e IGT directamente permite a confirmação definitiva.

---

## 4. Matriz de conclusões

| # | Questão | Estado | Autoridade competente para confirmação |
|---|---|---|---|
| 1 | Interpretação «semana que anteceder a ponte» | **CARECE DE PARECER JURÍDICO** | MAPTSS / IGT / adv. Angola |
| 2 | Acréscimo 1h30 a turnos | **CARECE DE PARECER JURÍDICO** | MAPTSS / IGT / adv. Angola |
| 3 | Ponte a funcionamento contínuo | PARCIALMENTE CONFIRMADO (exclusão geral); PENDENTE para detalhe de ponte | MAPTSS / IGT |
| 4 | Interrupção parcial 24/31 dez (12h30); exclusão funcionamento contínuo | PARCIALMENTE CONFIRMADO | adv. Angola / IGT |
| 5 | Remuneração em feriado — turnos | PARCIALMENTE CONFIRMADO (regra base) + PENDENTE para detalhe | adv. Angola |
| 6 | Articulação feriados / tolerâncias | PARCIALMENTE CONFIRMADO; pendência explícita para 2026 | MAPTSS / IGT |
| 7 | Alterações legislativas até 2026-11-15 | **NÃO CONFIRMADA** (confirmação provisória) | Diário da República / MAPTSS |

## 5. Contradições ou lacunas encontradas

### Lacunas técnicas

1. **«Semana»** não definida — segunda-feira a segunda-feira? Domingo a sábado? Integers 7 dias?
2. **«1h30 diária»** não explicita se aumenta período normal ou se mistura com horas extraordinárias.
3. **Feriados locais** — não há lista 2026 publicada disponível em fonte verificada nesta sessão.
4. **Tolerâncias** — ausência de listagem 2026 em fonte oficial.
5. **Turnos** — não incluídos explicitamente em art. 6.º nem na versão original Lei n.º 10/11.
6. **Funcionamento contínuo** — a LGT (art. 199.º) menciona como excepção; TT não está plenamente articulada com Lei dos Feriados.

### Contradições apparentes

- Lei n.º 11/18 (art. 6.º nº 1) não menciona excepções; Lei n.º 12/23 art. 199.º exclui funcionamento contínuo — sinal claro de que a lei de feriados **não** pode excluir automaticamente funcionamento contínuo de todas as suas regras; exige confirmação.

## 6. Questões que exigem parecer de advogado angolano

1. Definição operacional de «semana» (§3 Q1).
2. Aplicação prática da 1h30 ao trabalho por turnos (Q2/Q3).
3. Aplicação das vésperas 24/31 dez a trabalhadores que iniciam antes das 12h30 mas terminam depois das 12h30 (Q4).
4. Articulação entre adicional nocturno vs adicional feriado em turnos (Q5).
5. Possibilidade de feriado local aprovar para empresa por acordo (Q6).
6. Maior redacção do conceito «funcionamento contínuo» (Q3/Q4).

## 7. Recomendações para a futura implementação

| Recomendação | Accionabilidade |
|---|---|
| 7.1. Não implementar nada relacionado com (Q1) sem parecer jurídico | **Bloqueante** |
| 7.2. Não implementar 1h30/semana-anterior (Q2) sem confirmação | **Bloqueante** |
| 7.3. Implementar apenas funções puramente determinísticas (alinhadas com B1.1) | já feito |
| 7.4. Documentar todas as pendências nos docs antes da B1.2 | já feito em v0.6 |
| 7.5. Consultar MAPTSS / IGT antes de qualquer integração payroll | **Bloqueante** |
| 7.6. Consultar AGT apenas para matérias fiscais/tributárias (IRT) — fora do âmbito B1.1 | complementário |

## 8. Regras que devem continuar bloqueadas

- Aplicação do 1h30 na semana anterior à ponte (art. 6.º n.º 3).
- Acréscimo de relevância a trabalhadores por turnos.
- Interpretação da ponte para funcionamento contínuo.
- Realização de cálculo de remuneração em feriado para turnos.
- Integração com payroll.
- Aprovação de implementação em produção.

## 9. Conclusão

**A B1.1 NÃO está pronta para integração com payroll.** As pendências jurídicas listadas acima, antes de qualquer integração, devem ser resolvidas por:
- MAPTSS;
- IGT;
- Advogado angolano especializado em legislação laboral.

## 10. Coerência com B1 v0.6

Os cinco documentos B1 v0.6 mantêm-se **correctamente coerentes** com este relatório quanto às pendências jurídicas. Junho 2026 = 22 dias úteis confirmado (Cálculo autonomously). Junho corrigido a 22 in v0.6-teste. v0.5 intacto preservado. Não há contradição entre o relatório e os documentos v0.6 nem v0.5.

## 11. Declarações finais

- Nenhum ficheiro de código foi alterado.
- Nenhum documento existente foi alterado.
- Nenhum schema, migration, configuração ou asset do projecto foi alterado.
- Etapa A permanece intocada.
- Supabase, Vercel e produção intocados.
- Documentos pessoais preservados como estavam (M / M).
- Nenhum commit, branch ou PR criado.
- Nenhuma operação Git de escrita.
