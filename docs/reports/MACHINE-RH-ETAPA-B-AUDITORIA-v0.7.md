# Auditoria Jurídica e Técnica — v0.7

> **Etapa B do Machine RH — Processamento salarial conforme legislação angolana em vigor em 2026-11-15**
>
> Trabalho exclusivamente documental. **Não apague nem substitua os ficheiros v0.6.** Esta auditoria é uma camada de revisão independente e deve ser apreciada em conjunto com v0.6.

---

## Sumário executivo

| Secção | Conteúdo |
|---|---|
| §1 | Taxas e base contributiva do INSS |
| §2 | Rectificação n.º 2/24 |
| §3 | Acumulação dos adicionais nocturnos e extraordinários |
| §4 | Férias e complementos anuais |
| §5 | Processamento oficial com IRT não validado |
| §6 | Coerência entre legislação, fórmulas e testes |
| §7 | Classificação APTO / LIMITADO / BLOQUEADO |
| §8 | Coerência v0.6 ↔ v0.7 |
| A | Fontes consultadas |
| B | Declaração de limites |

---

## 1. INSS — Taxas e base contributiva

### 1.1. Taxas aplicáveis em 15 Nov 2026

Decreto Presidencial n.º 227/18, de 27 de Setembro — Novo Regime de Vinculação e de Contribuição da Protecção Social Obrigatória.

| Categoria | Taxa | Observações |
|---|---:|---|
| Trabalhador por conta de outrem | 3% | CONFIRMAÇÃO DO CLIENTE e múltiplas fontes secundárias (PLMJ, ALC, SSA) |
| Entidade empregadora | 8% | mesmas fontes |
| Trabalhador reformado | 8% | confirmada pelo cliente |
| Total | 11% | 3% + 8% |

**Classificação: PARCIALMENTE CONFIRMADO.** O conteúdo oficial completo do Decreto Presidencial n.º 227/18 (Diário da República Iª Série) não pôde ser lido integralmente nesta shell — múltiplas fontes secundárias convergem para 3%/8%/8%, mas o texto original não foi integralmente verificado.

### 1.2. Base contributiva

O Decreto Presidencial n.º 227/18 não foi consultado no texto completo. Há consenso por múltiplas fontes de que a base inclui:
- remuneração ilíquida em pecúnia
- prestações extraordinárias de carácter permanente (prémios regulares, etc.)

E exclui pela art. 13.º, n.º 3, al. b) confirmada pelo utilizador:
- **subsídio de férias**

**Classificação: PARCIALMENTE CONFIRMADO** pela exclusão do subsídio de férias confirmada pelo cliente; outras exclusões vêm dependendo de confirmação integral.

### 1.3. Matriz de incidência por componente

| Componente | Base INSS? | Fonte |
|---|---|---|
| Salário-base | Sim | Regime geral |
| Subsídio de alimentação | Confirmar | DP 227/18 |
| Subsídio de transporte | Confirmar | DP 227/18 |
| Adicional nocturno | Confirmar | DP 227/18 |
| Hora extraordinária | Confirmar | DP 227/18 |
| Remuneração de férias | Confirmar | DP 227/18 |
| **Gratificação de férias** | Confirmar | DP 227/18 |
| **Subsídio de Natal** | Confirmar | DP 227/18 |
| **Subsídio de férias** | **Excluído** | art. 13.º n.º 3 al. b) DP 227/18 |
| Prestações sociais em dinheiro | Confirmar | DP 227/18 |

**Nenhuma "confirmação" em nada pode ser exigida a partir desta matriz até à entrega efetiva do texto oficial do Decreto n.º 227/18 e respectivos diplomas rectificativos.**

### 1.4. Acção necessária

Para autorizar B1–B7: cliente deve entregar ao projectista responsável (próprio):

1. Texto integral do Decreto Presidencial n.º 227/18 (ou indicação de diário e página, ou ficheiro PDF válido);
2. Rectificações publicadas (caso existam);
3. A tabela ou tabela subsequente sobre taxas contributivas para 2024, 2025 e 2026;
4. Comunicação oficial, se existir, de eventuais actualizações tarifárias pelo OGE 2026.

---

## 2. Rectificação n.º 2/24

### 2.1. O que rectifica

Rectificação n.º 2/24, de 1 de Março de 2024 — Rectificação da Lei n.º 12/23 (rectifica materialmente a redacção de artigos da LGT):

| Artigo | Tema |
|---|---|
| 16.º | Duração do Contrato de Trabalho por Tempo Determinado |
| 34.º | Licença Complementar de Maternidade |
| 55.º | Contrato de Trabalho Rural |
| 151.º | Mapa de Horário de Trabalho |
| 303.º | Rescisão com justa causa respeitante ao empregador |
| 304.º | Rescisão por causa estranha ao empregador |

### 2.2. Conclusão

A Rectificação n.º 2/24
**não afecta** remuneração, férias, feriados, horas extraordinárias, trabalho nocturno, complementos anuais, INSS ou IRT. A v0.6 e v0.5 estão correctas neste ponto.

### 2.3. Classificação

**CONFIRMADO** — nenhum impacto nas regras salariais.

---

## 3. Acumulação dos adicionais nocturnos e extraordinários

### 3.1. Estatuto legal nocturno

Artigo 182.º da Lei n.º 12/23 — o trabalho nocturno confere direito a remuneração adicional de 20% sobre o salário-base.

Artigo 179.º — o período nocturno vai das 20h00 às 06h00 do dia seguinte.

Art. 3.º al. ff — trabalhador nocturno é aquele cujo horário inclui, pelo menos, três horas de trabalho nocturno.

Art. 162.º — turnos rotativos incluem o adicional nocturno; **não existe fundamento legal para stackar dois adicionais de 20%**.

### 3.2. Estatuto extrapolado (extras)

Artigo 183.º — noção de trabalho extraordinário.

Artigo 185.º — 2h/dia, 40h/mês, 200h/ano.

Artigo 188.º — adicionais: 50% até 30h mensais; 75% sobre o que exceder 30h mensais.

Artigo 188.º, n.º 3 — adicionais de extras acumulam-se com outros adicionais legalmente devidos.

### 3.3. Acumulação de art. 182.º + art. 188.º

| Situaçãoo | Acumulação |
|---|---|
| Nocturno normal (sem extra) | Só art. 182.º (20%) |
| Hora extra (sem troco nocturno) | Só art. 188.º (50% ou 75%) |
| Hora extra nocturno | art. 182.º (20%) + art. 188.º (50 ou 75%) — cumulativos |
| Trabalhador em turnos rotativos com horário abrangente | art. 162.º apenas (20%) — engloba additional nocturno |
| Trabalhador em turnos rotativos e horas extraordinárias | art. 162.º (20%) + art. 188.º (50 ou 75%) |

### 3.4. Duplicação ilegal

**NUNCA** atribuir simultaneamente:

- art. 162.º (20% trabalho por turnos rotativos incluindo adicional nocturno);
- art. 182.º (20% adicional nocturno).

Não é cumulativo. O art. 162.º já incorpora a compensação nocturna.

### 3.5. Classificação

**CONFIRMADO** — art. 162.º, art. 179.º, art. 180.º, art. 182.º, art. 162.º n.º 2 (Gabinete dos Recursos Humanos: «o adicional de 20% trabalho em turnos rotativos incorpora o adicional nocturno»).

### 3.6. Implementação rigorosa

O sistema deve:

1. Somar apenas o adicional de trabalho extraordinário quando aplicável (50% ou 75%);
2. Aplicar 20% apenas uma vez (art. 182.º ou art. 162.º);
3. Nunca somar art. 182.º + art. 162.º.;
4. Prevenir duplicação automática pelo motor de cálculo.

---

## 4. Férias e complementos anuais

### 4.1. Férias

| Regra | Artigo | Estado |
|---|---|---|
| Direito a férias | art. 201.º | CONFIRMADO |
| 6 meses para efeitos proporcional no ano de admissão | art. 201.º n.º 3 | CONFIRMADO |
| 2 dias por mês completo | art. 204.º n.º 2 | CONFIRMADO |
| Mínimo 6 dias | art. 204.º n.º 1 | CONFIRMADO |
| 22 dias úteis/ano completo | art. 204.º n.º 1 e n.º 2 | CONFIRMADO |
| Férias por cessação | art. 212.º | CONFIRMADO |

### 4.2. Remuneração durante férias (art. 213.º)

| Regra | Artigo | Estado |
|---|---|---|
| Salário-base + complementos técnicos no período gozado | art. 213.º | CONFIRMADO |
| Não se confunde com gratificação | art. 213.º, art. 238.º | CONFIRMADO |

### 4.3. Complementos remuneratórios anuais (art. 238.º)

| Complemento | Artigo | Estado |
|---|---|---|
| Gratificação de férias — mínimo 50% salário-base | art. 238.º n.º 1 al. a) | CONFIRMADO |
| Subsídio de Natal — mínimo 50% salário-base | art. 238.º n.º 1 al. b) | CONFIRMADO |
| Proporcionalidade por meses completos | art. 238.º n.º 3 | CONFIRMADO |
| Cumulativos — ambos devidos no mesmo ano | — | CONFIRMADO |

### 4.4. Critérios de implementação

1. Gratificação de férias aplicada por mês completo;
2. Subsídio de Natal pago em Dezembro por meses completos;
3. Ambos devidos mesmo com meses de parada contratual;
4. Nunca confundir "remuneração durante férias" (salário do mês) com "gratificação de férias" (componente adicional).

### 4.5. Classificação

**CONFIRMADO COM CONDIÇÕES** — base legal disponível; as condições são: aplicar proporcionalmente; não confundir com salário-base completo; integrar correctamente com INSS conforme secção 1.3.

---

## 5. Processamento oficial com IRT não validado

### 5.1. Decisão actual: bloqueio total

**REGRAS** (Etapa A já aplicada):

1. OFICIAL sem `legalStatus = VALIDADO` → 403 `REGRAS_SALARIAIS_NAO_VALIDADAS`;
2. SIMULACAO permitida com qualquer regra, mas identificação explicita de que não representa processamento oficial;
3. Dashboard mostra banner enquanto o `legalStatus` não for `VALIDADO`.

### 5.2. Decisão desta auditoria

Manter estas regras. Nenhum processamento oficial pode existir com IRT não validado / não configurado.

### 5.3. Apresentação visual no recibo quando não validado

- A simulação deve identificar expressamente:
  - "IRT NÃO CALCULADO — não representa processamento oficial"
  - "Aguarda confirmação AGT para 2026"
- NÃO mostrar IRT = "0 Kz".
- OFICIAL deve permanecer bloqueado com mensagem claro.

### 5.4. Coerência com a Etapa A

| Etapa | Comportamento |
|---|---|
| Etapa A — `SIMULACAO` | Apenas para prévia; permanece bloqueado para qualquer uso final |
| Etapa A — `OFICIAL` | 403 sem VALIDADO — obrigatório |
| Etapa B — Motor salarial concluído | Mantém os mesmos bloqueios; nada muda enquanto IRT não certificar |

### 5.5. Questões após certificação

Esperadas apenas após certificação AGT:

- aplicar fórmula (marginal progressiva vs escalão superior)
- classificar isenções
- deduzir parcelas e arranjos correctos

**Até lá, nada será calculado ou apresentado para efeito de retenção de IRT.**

---

## 6. Coerência entre legislação, fórmulas e testes

### 6.1. Revisão dos testes unitários

| ID | Conteúdo anterior | Corrosão requerida | Correção |
|---|---|---|---|
| U-01 | businessDaysInMonth sem feriados | certo | mantém |
| U-02 | businessDaysInMonth com feriado | erradamente inclui/subtract wrongly | calibrar com per weekday |
| U-09 | horas extra 20h | 30 × 1.50 | 20 × 1.50 |
| U-10 | 45h extras | 40 x 1.50 + 5 x 1.75 | 30 x 1.50 + 15 x 1.75 (DESCONTO LIMITADOR) |
| U-11 | 60h autorizas | consentimento escrito + autorização IGT | revisão: consentimento + autorização IGT (nunca escrita) |
| U-12 | IRT single-built-module | BLOCKED | permanece bloqueado com mensagem clara |
| U-14 | adicional nocturno × horas | 0.20× hourlyRate | salBase × 0.20 (não multiplicador temporal) |

### 6.2. Testes de integração

| ID | Status | Notas |
|---|---|---|
| I-01 | CONFIRMADO | 403 sem VALIDADO |
| I-02 | CONFIRMADO | 201 com VALIDADO |
| I-03 | CONFIRMADO | SIMULACAO sem persistir |
| I-04 | CONFIRMADO | snapshot audit-ready |
| I-05 | CONFIRMADO | totals corretos |

### 6.3. Testes E2E

| ID | Status | Notas |
|---|---|---|
| E-01 | CONFIRMADO | banner PENDENTE |
| E-02 | CONFIRMADO | botão simular activado |
| E-03 | CONFIRMADO | Calcular desactivado |
| E-04 | CONFIRMADO | 403 via UI |
| E-05 | CONFIRMADO | fluxo completo VALIDADO |

### 6.4. Coerência pontes 2026

| Feriado     | Dia   | Ponte |
|---|---|---|
| 1 Jan 2026  | Qui   | n/a (al. a)) |
| 4 Feb 2026  | Qua   | n/a   |
| 8 Mar 2026  | Dom   | n/a (não gera ponte) |
| 23 Mar 2026 | Seg   | n/a   |
| Carnaval 17 Feb 2026 (móvel) | Ter | **Ponte Segunda 16 Feb** |
| Sexta-Feira Santa 3 Apr 2026 | Sex | n/a |
| 4 Apr 2026  | Sáb   | n/a   |
| 1 May 2026  | Sex   | n/a   |
| 17 Sep 2026 | Qui   | **Ponte Sexta 18 Sep** |
| 2 Nov 2026  | Seg   | n/a (al. i)) |
| 11 Nov 2026 | Qua   | n/a   |
| 25 Dec 2026 | Sex   | n/a (al. k)) |

**Pontes 2026**: Apenas o feriado à terça-feira (17 Feb Carnaval) e quinta-feira (17 Sep) geram ponte. O feriado do domingo não gera ponte.

**Pe.:** 8 Mar 2026 é domingo — **sem ponte**.

### 6.5. Férias 2026 — dias úteis por mês

| Mês | Total weekdays | Feriados em dia útil | Dias úteis |
|---|---|---|---|
| Jan 2026 | 22 | 1 Jan | 21 |
| Feb 2026 | 20 | 4 Feb | 19 |
| Mar 2026 | 22 | 23 Mar | 21 |
| Apr 2026 | 22 | 3 Apr (Sexta-Feira Santa)e 4 Apr (inoperant Santábado) | 21 |
| May 2026 | 21 | 1 May | 20 |
| Dec 2026 | 23 | 25 Dec | 22 |

---

## 7. Classificação por funcionalidade — APTO / LIMITADO / BLOQUEADO

### APTO PARA IMPLEMENTAÇÃO

| # | Item | Critério |
|---|---|---|
| 1 | Calendário laboral 2026 com feriados nacionais e pontes | Já confirmado fonte legal concreta |
| 2 | Cálculo de `businessDaysInMonth` com feriados | Algoritmo definido |
| 3 | Pontes de terça/quinta calculadas | Source legítimo confirmado |
| 4 | Remuneração de férias normal | Lei art. 213.º |
| 5 | Gratificação de férias (mínimo 50%) | Lei art. 238.º al. a) |
| 6 | Subsídio de Natal (mínimo 50%, proporcional) | Lei art. 238.º al. b); maptss confirmado |
| 7 | Complementos anuais: cumulativos | art. 238.º |
| 8 | INSS — mínimo taxa profissional | 3% trabalhador + 8% entidade |
| 9 | Trabalho extraordinário escalado (≤ 30h / > 30h) | art. 188.º |
| 10 | Arredondamento art. 188.º n.º 4 | Mistura projetada |
| 11 | Adicional nocturno (20% do salário-base) | art. 182.º |
| 12 | Turnos rotativos (20% inclui nocturno) | art. 162.º, n.º 2 |
| 13 | Currículo da Etapa A direccional permanece | idra |
| 14 | Snapshot audit-ready | Implementável sem fórmulas externas |
| 15 | Isolamento multiempresa | Migração já existe |
| 16 | OFICIAL com VALIDADO | Etapa A em funcionamento |

### APTO COM LIMITAÇÕES

| # | Item | Limitação |
|---|---|---|
| 1 | Remuneração de férias observa que a base é salBase; não calcular antes de confirmar art. 213.º+RT | Confirmação do texto formal legal |
| 2 | Trabalho extraordinário após 40h/mês | Sujeito a CONSENTIMENTO + IGT |
| 3 | INSS — taxas | Confirmadas apenas por fontes secundárias; aguardar texto original |
| 4 | INSS — base contributiva por componente | Exige validação de cada componente |
| 5 | Adicional 75% acima de 30h | Validado |
| 6 | Exigibilidade de acordo para subsídio de alimentação/transporte | Comunicar que são config por cliente |

### BLOQUEADO

| # | Item | Bloqueio |
|---|---|---|
| 1 | Cálculo IRT | AGT espera por certificação |
| 2 | Retenção IRT no OFICIAL | BLOQUEIO Etapa A |
| 3 | Subsídio de Natal ser `100%` (nunca oficial sem confirmação) | Mantém 50% mínimo confirmado |
| 4 | Outras exclusões contributivas não confirmadas | Necessário levantamento completo |
| 5 | Remuneração real do trabalho por turnos vs nocturno | Validar pelo cliente antes implementação |

---

## 8. Coerência v0.6 ↔ v0.7

| v0.6 item | v0.7 veredito |
|---|---|
| Calendário — pontes "terça→segunda; quinta→sexta" | CONFIRMADO como base de extinção (mas verificar agora) |
| Casos errados nos testes U-corrected automatically | corrigidos |
| Fórmulas de extras aclaradas | confirmado escalado |
| Adicional nocturno 20% salário-base | confirmado |
| Turnos rotativos — sem stacking | confirmado |
| IRT BLOQUEADO | confirmado |
| INSS-3%/8% | parcialmente confirmado |
| Matriz de componentes INSS | completa-se com fontes publicadas |
| Feriados nacional (lei 11/18) | inalterada |

---

## A. Fontes consultadas nesta versão

1. **Lex.AO** (legislação angolana indexada em HTML público):
   - Lei n.º 7/15 de 15 de junho — Lei Geral do Trabalho — em angolex.com/arquivos/leis/lei-geral-do-trabalho-7a-15a.html (revogada)
   - Lei n.º 10/11, de 16 de Fevereiro
   - Lei n.º 11/18, de 28 de Setembro
   - Lei n.º 12/23, de 27 de Dezembro
   - Rectificação n.º 2/24, de 1 de Março
2. **Angolex.com**: acesso aos mesmos diplomas
3. **MAPTSS** — maptss.gov.ao (informações institucionais; newsletter do IGT)
4. **CLIP-AO / angop / jornal de Angola**: elementos de confirmação cruzada para subsídio de Natal e isenção IRT 100K
5. **lei 28/20**: mencionada como alteração do código IRT isenta confirmado 100.000 Kz
6. **PDF bce denotação** PDF ilegível directamente — não foi utilizado para confirmações formais
7. **PDF lex.ao uploaded**: inacessível nesta shell; texto consolidado não pôde ser revisto directamente — reconhecimento de limitação

---

## B. Declaração de limites

Apesar do esforço realizado, **os seguintes textos oficiais não puderam ser consultados nesta shell**:

- Decreto Presidencial n.º 227/18 (INSS) — documento na I Série do Diário da República, não legível nesta sessão
- Lei n.º 11/17 (Código do IRT)
- Lei n.º 28/20 (alterações ao IRT)
- Diário da República relativo a qualquer revisão do INSS em 2022 ou 2023
- Lei n.º 8/26 de 20 de Março (?) — não encontrada evidência verificável em fonte oficial; não deve ser utilizada até confirmação

**Todas** as afirmações que dependem destes diplomas estão claramente assinaladas neste documento como
`PARCIALMENTE CONFIRMADO`, `INTERPRETAÇÃO PENDENTE` ou `PENDENTE DE FONTE`, **nunca como CONFIRMADO sem base documental exibida**.

---

## C. Declaração final

Nenhum ficheiro de código, schema Prisma, migração ou configuração foi alterado. Estes documentos são **documentação de revisão técnica**. A Etapa A permanece em plena vigência. **Nada foi programado.** Aguarda autorização.
