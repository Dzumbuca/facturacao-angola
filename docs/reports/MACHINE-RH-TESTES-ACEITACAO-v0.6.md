# Testes de Aceitação — v0.6

> Estados:
> - **BLOQUEADO** — impossível validar até que condições prévias sejam satisfeitas
> - **PENDENTE DE VALIDAÇÃO** — aguarda confirmação legal ou documentação técnica
> - **PRONTO** — com a informação disponível é possível preparar e executar
> - **BLOQUEADO (operacional)** — depende de segurança ou autorização

## Legenda

- `Estado legal`: CONFIRMADO / CONFIRMADO COM CONDIÇÕES / INTERPRETAÇÃO PENDENTE / PENDENTE DE FONTE / BLOQUEADO
- `Prioridade`: Crítica / Alta / Média / Baixa
- `Tipo`: U = Unitário, I = Integração, E = E2E

---

## 1. Calendário

### T-C-001 — Dias úteis sem feriados em Fevereiro de 2026

| Campo | Valor |
|---|---|
| Identificador | T-C-001 |
| Cenário | Dias úteis em Fevereiro de 2026 |
| Input | m=2, y=2026, feriados nacionais [data 2026-02-04] |
| Resultado esperado | 19 (quarta-feira, 04/02 = feriado útil) |
| Regra legal | Lei n.º 10/11 art. 2.º, Lei n.º 11/18 art. 2.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-002 — Dias úteis sem feriados em Janeiro de 2026

| Campo | Valor |
|---|---|
| Identificador | T-C-002 |
| Cenário | Dias úteis em Janeiro de 2026 |
| Input | m=1, y=2026, feriados nacionais [2026-01-01] |
| Resultado esperado | 21 (01/01/2026 = feriado) |
| Regra legal | Lei n.º 10/11 art. 2.º, Lei n.º 11/18 art. 2.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-003 — Dias úteis em Março de 2026

| Campo | Valor |
|---|---|
| Identificador | T-C-003 |
| Cenário | Dias úteis em Março de 2026 |
| Input | m=3, y=2026, feriados nacionais [2026-03-08 domingo, 2026-03-23 segunda] |
| Resultado esperado | 21 (8 Mar domingo não conta; deducted 23 Mar apenas) |
| Regra legal | Lei n.º 10/11 art. 2.º, Lei n.º 11/18 art. 2.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-004 — Dias úteis em Dezembro de 2026

| Campo | Valor |
|---|---|
| Identificador | T-C-004 |
| Cenário | Dias úteis em Dezembro de 2026 com Natal |
| Input | m=12, y=2026, feriados [2026-12-25] |
| Resultado esperado | 22 |
| Regra legal | Lei n.º 10/11 art. 2.º, Lei n.º 11/18 art. 2.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-005 — Sem feriados em Dezembro de 2026

| Campo | Valor |
|---|---|
| Identificador | T-C-005 |
| Cenário | Dias úteis sem nenhum feriado em Dezembro de 2026 |
| Input | m=12, y=2026, feriados [] |
| Resultado esperado | 23 |
| Regra legal | Lei n.º 10/11 art. 2.º, Lei n.º 11/18 art. 2.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Média |

### T-C-006 — Ponte feriado terça-feira 2026

| Campo | Valor |
|---|---|
| Identificador | T-C-006 |
| Cenário | Ponte em segundo de da semana de 15 a 21 Fevereiro de 2026 |
| Input | Feriado data do 17 de Fevereiro de 2026 (terça-feira); ponte = 16 Fevereiro |
| Resultado esperado | Segunda-feira, 16 de Fevereiro de 2026 é dia de suspensão laboral |
| Regra legal | Lei n.º 11/18 art. 6.º, com abertura da Lei n.º 10/11 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-007 — Ponte feriado quinta-feira 2026

| Campo | Valor |
|---|---|
| Identificador | T-C-007 |
| Cenário | Ponte quando feriado é quinta-feira |
| Input | Feriado data de 17 de Setembro de 2026 (quinta-feira); ponte = Sexta-feira 18 de Setembro |
| Resultado esperado | Ponte em 18 de Setembro |
| Regra legal | Lei n.º 11/18 art. 6.º, com os efeitos da Lei n.º 10/11 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-008 — Sem ponte quando feriado na quarta-feira

| Campo | Valor |
|---|---|
| Identificador | T-C-008 |
| Cenário | Sem ponte para feriado na quarta-feira (4 de Fevereiro 2026) |
| Input | Feriado data 2026-02-04 (quarta-feira) |
| Resultado esperado | Sem ponte em 2026-02-03 ou 2026-02-05 |
| Regra legal | Lei n.º 11/18 art. 6.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-009 — Sem ponte quando feriado é Ano Novo

| Campo | Valor |
|---|---|
| Identificador | T-C-009 |
| Cenário | Ponte aplicabilidade——Sem ponte Ano Novo (art. 6.º, n.º 3, al. a)) |
| Input | Feriado data 2026-01-01 |
| Resultado esperado | Sem ponte em 2026-12-31 ou 2026-01-04 |
| Regra legal | Lei n.º 10/11 art. 6.º, n.º 3, al. a) |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-010 — Ponte fim-de-semana de feriado domingo

| Campo | Valor |
|---|---|
| Identificador | T-C-010 |
| Cenário | Sem ponte quando feriado cai no domingo |
| Input | Feriado data 2026-03-08 (domingo) |
| Resultado esperado | Sem ponte na segunda-feira 2026-03-09 |
| Regra legal | Lei n.º 10/11 art. 6.º, redacção actualizada pela Lei n.º 11/18 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-C-011 — Comemorativas não suspendem actividade

| Campo | Valor |
|---|---|
| Identificador | T-C-011 |
| Cenário | Datas de celebração nacional não são dias de suspensão |
| Input | 2026-04-14 (Juventude) — dia de trabalho efectivo |
| Resultado esperado | Dia de trabalho normal; não é feriado |
| Regra legal | Lei n.º 10/11 art. 3.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Baixa |

### T-C-012 — Feriado local

| Campo | Valor |
|---|---|
| Identificador | T-C-012 |
| Cenário | Feriado municipal em Luanda com suspensão apenas de serviços administrativos |
| Input | Feriado local configurado pelo tenant |
| Resultado esperado | Empregador com natureza administrativa suspende; privado pode trabalhar |
| Regra legal | Lei n.º 10/11 art. 4.º |
| Estado legal | CONFIRMADO COM CONDIÇÕES |
| Tipo | U |
| Prioridade | Média |

### T-C-013 — Ponte "hora e meia" — 1h30 extra em semana pré-ponte

| Campo | Valor |
|---|---|
| Identificador | T-C-013 |
| Cenário | Ponte terça-feira – semana anterior acrescem 1h30 por dia
| Input | Semana anterior à ponte com feriado terça-feira |
| Resultado esperado | +1.5 horas/dia útil extra na semana que procede a ponte |
| Regra legal | Lei n.º 11/18 art. 6.º, n.º 4 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Média |

---

## 2. Horas extraordinárias

### T-E-001 — Limite diário

| Campo | Valor |
|---|---|
| Identificador | T-E-001 |
| Cenário | Limite de 2h de trabalho extraordinário por dia normal |
| Input | Funcionário trabalha 10h num dia útil |
| Resultado esperado | 2h extraordinárias + 8h normais + 2h excluídas pelo limite legal |
| Regra legal | Lei n.º 12/23 art. 185.º, n.º 1 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-E-002 — Limite mensal 40h

| Campo | Valor |
|---|---|
| Identificador | T-E-002 |
| Cenário | Limite de 40h/mês de trabalho extraordinário |
| Input | Funcionário trabalha 50h extra num mês |
| Resultado esperado | 40h contabilizadas + 10h não contabilizadas sem consentimento |
| Regra legal | Lei n.º 12/23 art. 185.º, n.º 1 al. d) |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-E-003 — Limite anual 200h

| Campo | Valor |
|---|---|
| Identificador | T-E-003 |
| Cenário | Limite de 200h/ano de trabalho extraordinário |
| Input | Funcionário atinge 200h acumuladas em Setembro |
| Resultado esperado | 200h contabilizadas; 0h após limite legal |
| Regra legal | Lei n.º 12/23 art. 185.º, n.º 1 al. e) |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-E-004 — Arredondamento hora 45 min

| Campo | Valor |
|---|---|
| Identificador | T-E-004 |
| Cenário | Horas extra 45 minutos — converter em 1 hora |
| Input | Horas efetivas 20:45 – de arredondamento legal |
| Resultado esperado | 1 hora |
| Regra legal | Lei n.º 12/23 art. 188.º, n.º 4 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Média |

### T-E-005 — Arredondamento 15-44 minutos

| Campo | Valor |
|---|---|
| Identificador | T-E-005 |
| Cenário | Horas extra de 15 a 45 minutos — converter em meia hora |
| Input | Horas efetivas 20:25 – devem ser contadas como 0:30 |
| Resultado esperado | 0.5 hora |
| Regra legal | Lei n.º 12/23 art. 188.º, n.º 4 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-E-006 — Arredondamento abaixo de 15 minutos

| Campo | Valor |
|---|---|
| Identificador | T-E-006 |
| Cenário | Horas extra inferiores a 15 minutos — não contabilizadas |
| Input | Horas efetivas 0:07 |
| Resultado esperado | 0h |
| Regra legal | Lei n.º 12/23 art. 188.º, n.º 4 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Média |

### T-E-007 — Adicional 50% abaixo de 30h

| Campo | Valor |
|---|---|
| Identificador | T-E-007 |
| Cenário | Adicional 50% para até 30h extra/mês |
| Input | 20h extra no mês |
| Resultado esperado | 20h × 1.50 × hourlyRate |
| Regra legal | Lei n.º 12/23 art. 188.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-E-008 — Adicional 75% acima de 30h

| Campo | Valor |
|---|---|
| Identificador | T-E-008 |
| Cenário | Adicional 75% acima de 30h extra/mês |
| Input | 35h extra no mês |
| Resultado esperado | 30h × 1.50 + 5h × 1.75 |
| Regra legal | Lei n.º 12/23 art. 188.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-E-009 — Acumulação de adicionais

| Campo | Valor |
|---|---|
| Identificador | T-E-009 |
| Cenário | Acumulação de adicional extra com outros adicionais |
| Input | Funcionário nocturno + extraordinário |
| Resultado esperado | Adicional de extraordinário + adicional nocturno |
| Regra legal | Lei n.º 12/23 art. 188.º n.º 3 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Média |

---

## 3. Trabalho nocturno

### T-N-001 — 20h–06h período nocturno

| Campo | Valor |
|---|---|
| Identificador | T-N-001 |
| Cenário | Classificação de período nocturno |
| Input | Turno 20:00–05:00 |
| Resultado esperado | Período nocturno |
| Regra legal | Lei n.º 12/23 art. 179.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-N-002 — Trabalho nocturno bonus 20%

| Campo | Valor |
|---|---|
| Identificador | T-N-002 |
| Cenário | Adicional nocturno de 20% do salário-base |
| Input | 10 pessoas regulares em turno nocturno |
| Resultado esperado | 10 × 20% do salário base |
| Regra legal | Lei n.º 12/23 art. 182.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-N-003 — Trabalhador nocturno (3h+ no período)

| Campo | Valor |
|---|---|
| Identificador | T-N-003 |
| Cenário | Classificação como trabalhador nocturno |
| Input | Trabalhador com 4h no período nocturno por dia |
| Resultado esperado | Classificado como trabalhador nocturno |
| Regra legal | Lei n.º 12/23 art. 180.º, art. 3.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Média |

### T-N-004 — Turnos rotativos: adicional único não cumulativo

| Campo | Valor |
|---|---|
| Identificador | T-N-004 |
| Cenário | Turnos rotativos — adicional 20% (art. 162.º) não acumula com art. 182.º |
| Input | Trabalhador regular com dois turnos: diurno e nocturno rotativo |
| Resultado esperado | 20% uma única vez (art. 162.º, n.º 2) |
| Regra legal | Lei n.º 12/23 art. 162.º, n.º 2 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

---

## 4. Férias e complementos anuais

### T-F-001 — 22 dias por ano civil

| Campo | Valor |
|---|---|
| Identificador | T-F-001 |
| Cenário | Direito a férias por ano civil completo |
| Input | Funcionário completou 12 meses de trabalho |
| Resultado esperado | 22 dias úteis de férias |
| Regra legal | Lei n.º 12/23 art. 204.º, n.º 1 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-F-002 — Admissão — 2 dias/mês após 6 meses

| Campo | Valor |
|---|---|
| Identificador | T-F-002 |
| Cenário | Proporção de férias no ano de admissão após 6 meses |
| Input | Funcionário admitido em Abril, completou 6 meses em Outubro |
| Resultado esperado | 2 dias por mês completo nos meses de admissão |
| Regra legal | Lei n.º 12/23 art. 204.º, n.º 2 |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-F-003 — Remuneração de férias ≠ gratificação

| Campo | Valor |
|---|---|
| Identificador | T-F-003 |
| Cenário | Remuneração de férias sem gratificação de férias |
| Input | Funcionário com 10 meses de serviço, goza férias |
| Resultado esperado | Salário-base para os dias de férias + gratificação conforme art. 238.º |
| Regra legal | Lei n.º 12/23 art. 213.º, art. 238.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-F-004 — Gratificação de férias 50% base

| Campo | Valor |
|---|---|
| Identificador | T-F-004 |
| Cenário | Gratificação de férias mínimo 50% salário-base |
| Input | Funcionário com 350,000 Kz salário-base |
| Resultado esperado | 175,000 Kz gratificação mínima |
| Regra legal | Lei n.º 12/23 art. 238.º, n.º 1, al. a) |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-F-005 — Subsídio de Natal 50% base

| Campo | Valor |
|---|---|
| Identificador | T-F-005 |
| Cenário | Subsídio de Natal mínimo 50% do salário-base |
| Input | Funcionário 12 meses completos |
| Resultado esperado | 50% salário-base |
| Regra legal | Lei n.º 12/23 art. 238.º, n.º 1, al. b) |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-F-006 — Cumulação gratificação + subsídio de Natal

| Campo | Valor |
|---|---|
| Identificador | T-F-006 |
| Cenário | Ambos gratificação de férias e subsídio de Natal pagos no mesmo ano |
| Input | Funcionário gozou férias em Maio e recebeu pagamento em Dezembro |
| Resultado esperado | Gratificação de férias (Maio) + Subsídio de Natal (Dezembro) |
| Regra legal | Lei n.º 12/23 art. 238.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Média |

### T-F-007 — Cessação — férias vencidas e não gozadas

| Campo | Valor |
|---|---|
| Identificador | T-F-007 |
| Cenário | Cessação contratual — pagamento de férias vencidas e não gozadas |
| Input | Funcionário com 15 meses; 10 meses de serviço completados no ano anterior; gozo parcial |
| Resultado esperado | Pagamento proporcional 2 dias por mês completo desde 1 de Janeiro; sem duplicação |
| Regra legal | Lei n.º 12/23 art. 212.º |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-F-008 — Amortização em OFICIAL (igual à Etapa A)

| Campo | Valor |
|---|---|
| Identificador | T-F-008 |
| Cenário | Amortização de descontos apenas em processamento OFICIAL (Etapa A preservada) |
| Input | Desconto com remainingInstallments = 1; modo OFICIAL |
| Resultado esperado | remainingInstallments = 0; active = false |
| Regra legal | Etapa A (não é legislação, é regra de negócio interna preservada) |
| Estado legal | CONFIRMADO |
| Tipo | I |
| Prioridade | Crítica |

---

## 5. INSS e IRT

### T-I-001 — INSS trabalhador 3%

| Campo | Valor |
|---|---|
| Identificador | T-I-001 |
| Cenário | Retenção INSS trabalhador sobre base contributiva |
| Input | Funcionário com base 350,000 Kz |
| Resultado esperado | 10,500 Kz (3% sobre base contributiva; valores hipotéticos) |
| Regra legal | DP 227/18 art. 12.º |
| Estado legal | PARCIALMENTE CONFIRMADO |
| Tipo | U |
| Prioridade | Média |

### IRT-1 — Cálculo IRT

| Campo | Valor |
|---|---|
| Identificador | IRT-1 |
| Cenário | Cálculo IRT com rendimentos do trabalho |
| Input | — |
| Resultado esperado | — |
| Regra legal | Lei n.º 11/17 + Lei n.º 28/20 + tabela actual |
| Estado legal | **BLOQUEADO** — aguarda confirmação AGT |
| Tipo | — |
| Prioridade | Crítica |

---

## 6. Isolamento multiempresa

### T-I-M-001 — Isolamento empresa A e B

| Campo | Valor |
|---|---|
| Identificador | T-I-M-001 |
| Cenário | Tenant A não consegue ver tenant B |
| Input | SESSÃO A tentar ler dados de tenant B |
| Resultado esperado | HTTP 404 / vazio |
| Regra legal | — |
| Estado legal | CONFIRMADO |
| Tipo | I |
| Prioridade | Crítica |

### T-I-M-002 — Cross-tenant — tentar processamento com ruleset de outro tenant

| Campo | Valor |
|---|---|
| Identificador | T-I-M-002 |
| Cenário | Tenant A tentar invocar ruleset do tenant B |
| Input | SESSÃO A POST /api/rh/payroll/runs com rulesetId do tenant B |
| Resultado esperado | 404 ou 403 |
| Regra legal | — |
| Estado legal | CONFIRMADO |
| Tipo | I |
| Prioridade | Alta |

---

## 7. Snapshot e imutabilidade

### T-S-001 — Snapshot contém campos exigidos

| Campo | Valor |
|---|---|
| Identificador | T-S-001 |
| Cenário | Snapshot JSON contém todos os campos obrigatórios após processamento |
| Input | Processamento após OFICIAL |
| Resultado esperado | JSON com rulesetId, rulesetName, legalStatusAtProcessing, inssEmployeeRate, inssEmployerRate, overtimeRates, nightPremium, effectiveDate, irtStatus, etc. |
| Regra legal | Etapa A (preservada) |
| Estado legal | CONFIRMADO |
| Tipo | U |
| Prioridade | Alta |

### T-S-002 — Snapshot sem adulteração

| Campo | Valor |
|---|---|
| Identificador | T-S-002 |
| Cenário | Snapshot imutável — alteração manual não possível via API |
| Input | Tentar PATCH manual no snapshot via endpoint público |
| Resultado esperado | Bloqueio ou alteração não persistível |
| Regra legal | Etapa A (preservada) |
| Estado legal | CONFIRMADO |
| Tipo | I |
| Prioridade | Alta |

### T-S-003 — Coluna `lines` preserva geração no momento

| Campo | Valor |
|---|---|
| Identificador | T-S-003 |
| Cenário | Coluna `lines` JSON preserva todas as componentes no momento do processamento |
| Input | Processamento com 2 funcionários; alteração posterior de config não afeta snapshot |
| Resultado esperado | Snapshot reflecte valores à data da criação, independentemente de alterações futuras |
| Regra legal | Etapa A (preservada); praxe documental |
| Estado legal | CONFIRMADO |
| Tipo | I |
| Prioridade | Alta |

---

## 8. IRT (BLOQUEADO)

| ID | Estado | Motivo |
|---|---|---|
| Todos os testes IRT | **BLOQUEADO** | Ausência de tabela AGT; nenhuma fórmula deve ser implementada, estimada ou exibida como libertada/// justificada sem certificação oficial. |
