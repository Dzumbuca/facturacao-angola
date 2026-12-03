# Especificação Técnica — Etapa B do Machine RH

## Processamento Salarial em Angola

| Campo | Valor |
|---|---|
| Versão | v0.6 |
| Data | 2026-11-15 |
| Autor | Revisão técnica dirigida pelo cliente |
| Estado | **Revisão documental. NÃO implementar sem autorização.** |
| Projecto | Machine RH — Machine Facturas |
| Repositório | `facturacao-angola` |
| Branch de referência | `main` |
| Commit de referência | `a0a836ea` (merge da Etapa A) |
| Working tree | Sem alterações salvo dois documentos pessoais (`carta-apresentacao.docx`, `carta-apresentacao.pdf`, mantidos como `M`) |
| Autorização para implementação | **INEXISTENTE** para qualquer modificação no âmbito da Etapa B |

---

## 1. Contexto e objectivo

### 1.1. Concluído até este ponto

- **Etapa A**, implementada, auditada e integrada na `main` através da PR #31 (`a0a836e`).
  - `legalStatus = VALIDADO` é exigido para processamento OFICIAL.
  - SIMULACAO não persiste, não amortiza descontos, não altera o número de registos.
  - O snapshot do processamento (`RhPayslip.lines` JSON) regista as regras efectivamente utilizadas, incluindo a versão do ruleset, taxas e estados legais.
- **PR #34** integrada (`46292df`) — CI Playwright + CI fix onde estavam 15 testes prévios e os 3 selectores das UI mobile.
- **PRs #32 e #33** fechadas (supersedidas pela #34).
- Auditoria pós-merge em staging: 36 verificações aprovadas, 4 bloqueadas (acesso à produção — limitações desta shell), 0 anomalias.

### 1.2. Etapa B — objacto

Este documento especifica a **Etapa B** do Machine RH: o motor de processamento salarial que produzirá o recibo de cada trabalhador, com todos os componentes previstos pela Lei n.º 12/23 e pela legislação tributária angolana aplicável.

Etapas subordinadas:

- Regra de cálculo de remunerações em regime normal.
- Horas extraordinárias.
- Trabalho nocturno.
- Turnos rotativos.
- Férias, complementos anuais, cessação de contrato.
- INSS por componente.
- IRT, **se e quando validado**.
- Emissão do recibo.

### 1.3. Limites desta especificação

**NÃO** implementa a Etapa B. **NÃO** mantém o código à frente da validação legal. **NÃO** autoriza commits, migrations, alterações de schema Prisma ou de configuração de `legalStatus`.

---

## 2. Sumário normativo

### 2.1. Legislação em vigor em 15 de Novembro de 2026

| Diploma | Referência |
|---|---|
| Lei n.º 12/23, de 27 de Dezembro | Lei Geral do Trabalho |
| Lei n.º 10/11, de 16 de Fevereiro | Lei dos Feriados Nacionais e Locais |
| Lei n.º 11/18, de 28 de Setembro | Alteração da Lei n.º 10/11 |
| Decreto Presidencial n.º 227/18, de 27 de Setembro | Protecção Social Obrigatória — INSS |
| Decreto Presidencial n.º 50/25, de 19 de Fevereiro | Contra-ordenações laborais (quadro sancionatório) |
| Lei n.º 11/17, de 22 de Agosto | Código do IRT |
| Lei n.º 28/20, de 22 de Julho | Alteração ao Código do IRT |
| Lei n.º 7/15, de 15 de Junho | **Revogada pela Lei n.º 12/23** |

### 2.2. Serviços institucionais referidos

- **MAPTSS** — Ministério da Administração Pública, Trabalho e Segurança Social; inspecção geral do trabalho (IGT) integrado.
- **AGT** — Administração Geral Tributária;
- **INSS** — Instituto Nacional de Segurança Social;
- **Diário da República** — publicação oficial obrigatória; portais acessíveis aos cidadãos:
  - https://angolex.com
  - https://lex.ao
  - https://www.maptss.gov.ao

### 2.3. Princípio orientador

**Nenhuma regra é considerada implementável sem fundamento documental legal directamente verificável.** Caracterização exacta do que cada regra exige e consequências jurídicas da sua falha.

---

## 3. Protecção da Etapa A (permanece)

A Etapa A permanece **integralmente em vigor e imutável** durante a Etapa B.

Toda a regra que se introduzir na Etapa B deve obedecer a:

1. Processamento OFICIAL **só** com `legalStatus == VALIDADO`.
2. SIMULACAO não grava nem amortiza descontos.
3. Histórico salarial (recibos e folhas) **não é alterado retroactivamente**.
4. Snapshot JSON em `RhPayslip.lines` fica imutável após o processamento.
5. `POST /api/rh/payroll/runs` retorna `403 REGRAS_SALARIAIS_NAO_VALIDADAS` nas condições do ponto 1.
6. `PATCH /api/rh/payroll/runs/{id}` com `status: 'APROVADO'` retorna `403` nas mesmas condições.
7. `POST /api/rh/payroll/legal-validate` continua a exigir `settings:write` e `documentUrl`+`validatedByName`.

**Nenhuma simplificação de gating legal ou Etapa B é autorizada sem nova autorização.**

---

## 4. Calendário laboral

### 4.1. Calendários distintos (nunca colapsar num só)

| Calendário | Conteúdo |
|---|---|
| Nacional | 12 feriados nacionais + Carnaval + Sexta-Feira Santa |
| Local | Feriados locais do município/cidade (1 por município, com aprovação) |
| Comemorativo | 8 datas de celebração nacional; NÃO suspendem actividade; NÃO contam como dias não úteis |
| Operacional da empresa | Definidos internamente pelo empregador caso a caso, eventualmente mediante IRG público |

### 4.2. Feriados nacionais

Lei n.º 10/11, art. 2.º, na redacção da Lei n.º 11/18 (art. 2.º):

1. 1 de Janeiro — Dia do Ano Novo
2. 4 de Fevereiro — Dia do Início da Luta Armada de Libertação Nacional
3. 8 de Março — Dia Internacional da Mulher
4. 23 de Março — Dia da Libertação da África Austral (Lei n.º 11/18)
5. Dia do Carnaval — (móvel)
6. 4 de Abril — Dia da Paz e da Reconciliação Nacional
7. Sexta-Feira Santa — (móvel)
8. 1 de Maio — Dia Internacional do Trabalhador
9. 17 de Setembro — Dia do Fundador da Nação e do Herói Nacional
10. 2 de Novembro — Dia dos Finados
11. 11 de Novembro — Dia da Independência Nacional
12. 25 de Dezembro — Dia de Natal e da Família

### 4.3. Datas de celebração nacional

Lei n.º 10/11, art. 3.º, na redacção da Lei n.º 11/18 (art. 3.º):

1. 4 de Janeiro — Dia dos Mártires da Repressão Colonial
2. 15 de Janeiro — Dia do Antigo Combatente e Veterano da Pátria (Lei n.º 11/18)
3. 2 de Março — Dia da Mulher Angolana
4. 15 de Março — Dia da Expansão da Luta Armada de Libertação Nacional
5. 14 de Abril — Dia da Juventude Angolana
6. 25 de Maio — Dia de África
7. 1 de Junho — Dia Internacional da Criança
8. 10 de Dezembro — Dia Internacional dos Direitos Humanos

**Sem suspensão de actividade laboral.** **Sem prejuízo salarial.** **Sem perda de dias úteis.**

### 4.4. Feriados locais

Lei n.º 10/11, art. 4.º:
- Proposta dos governos provinciais
- Parecer favorável do Ministério da Administração do Território
- Deliberação do Titular do Poder Executivo
- Suspende **apenas** a actividade dos serviços administrativos na respectiva cidade ou município
- **Não** suspende actividade industrial, comercial ou privada fora da administração

### 4.5. Pontes

**Lei n.º 11/18, art. 6.º (que altera a Lei n.º 10/11, art. 6.º):**

- Feriado à terça-feira → suspensão na segunda-feira imediatamente anterior;
- Feriado à quinta-feira → suspensão na sexta-feira imediatamente a seguir;
- Na semana anterior à ponte é acrescida 1h30 diária ao período normal de trabalho;
- Aplica-se exclusivamente em relações de trabalho cuja jornada seja a normal;
- **Regimes especiais** (turnos rotativos, contínuo e por escalas) têm tratamento próprio — regime é do empregador com ambiente de trabalho;
- **Excepções** (Lei n.º 11/18, art. 6.º, n.º 3): não há ponte quando se tratar de feriados locais, datas de celebração nacional ou dos festivos art. 2.º al. a) (1 Janeiro), d) (4 Abril), i) (11 Novembro), k) (25 Dezembro).

**Datas móveis**:
- Carnaval — última terça-feira antes da Quarta-Feira de Cinzas;
- Sexta-feira Santa — sexta-feira que antecede a Páscoa;
- O cálculo de datas móveis tem de prever essas regras de traço e depósito.

**Não há ponte** em feriados nacionais que caem à segunda-feira, terça-feira ou sábado, nem à quarta-feira ou domingo. **Não há ponte generalizada** por sistema.

### 4.6. Suspensão em feriados

Lei n.º 12/23, art. 197.º:
Não tem filho na sede do trabalho empresarial. Suspensa actividade laboral em:
- feriados nacionais;
- datas de celebração nacional? **Não.** (Suspensão de actividade não se aplica, art. 3.º, n.º 2)
- Dia de Natal (até ao meio-dia e daí seja pago pelo empregador como no feriado até a hora habitual).

### 4.7. Tolerância de ponto

Lei n.º 10/11, art. 5.º: em circunstâncias extraordinárias ou especiais, o Titular do Poder Executivo pode decretar tolerância de ponto total ou parcial, em parte ou em todo o território nacional. Os Governos Provinciais podem igualmente decretar tolerância de ponto parcial nos territórios respectivos.

Lei n.º 12/23, art. 198.º: "em circunstâncias ou por ocasião de acontecimentos de carácter extraordinário ou especial, pode o Titular do Poder Executivo decretar a suspensão da actividade laboral em regime de tolerância de ponto em parte ou em todo o período de um dia normal de trabalho".

### 4.8. Véspera de Natal (24 Dez) e véspera de Ano Novo (31 Dez)

Lei n.º 12/23, art. 199.º:
- Suspensão de actividade laboral a partir das 12h30;
- Não obriga ao pagamento adicional ao salário dos trabalhadores com suspensão relevante; mas é período de descanso para quem tenha actividade regular interrompida.

### 4.9. Categorias de trabalhadores

| Categoria | Caracterização | Efeito |
|---|---|---|
| Trabalhador por conta de outrem | Regime geral | Vinculo à LGT |
| Trabalhador reformado | Relação contínua após reforma | INSS trabalhador 8% |
| Trabalhador independente | Autónoma | Não é abrangido pela LGT para efeitos remuneratórios cross-cutting |
| Trabalhador por tempo indeterminado | Regime geral | 22 dias/12 meses |
| Trabalhador por tempo determinado | Excepção | Proporção de férias aplicada |
| Trabalhador em regime de turnos | Art. 162.º | 20% adicional pago quando em turnos rotativos |

### 4.10. Fuso horário e calendário

**O prazo salarial é definido pelo calendário de Luanda.**

- Adaptar o fuso horário `Africa/Luanda` é obrigatório.
- `occurredAt` em `RhTimeEntry` é `DateTime` UTC armazenado no Prisma.
- Limites mensais: `2026-06-01 00:00 Africa/Luanda` = `2026-05-31T23:00:00Z` em UTC.
- Não usar offset mágico `−3_600_000`.
- **Toda** a janela de cálculo deve ser derivada das datas locais a partir de `localToUTC('2026-06-01 00:00', 'Africa/Luanda')`.

---

## 5. Componentes remuneratórios e matriz de incidência

### 5.1. Salário-base

Componente fixo de remuneração.

### 5.2. Adicional nocturno

Lei n.º 12/23, art. 182.º (adicional nocturno de trabalho) e art. 3.º (noção de trabalhador nocturno);

Lei n.º 12/23, art. 179.º (noção de período nocturno das 20h00 às 06h00);

Lei n.º 12/23, art. 180.º (classificação do trabalhador nocturno — indivíduo que presta serviço no período nocturno com pelo menos 3 horas);

Lei n.º 12/23, art. 162.º (turnos rotativos; 20% adicional de turnos rotativos — inclui adicional nocturno; não somar os dois).

**Regra:** adicional nocturno consiste em 20% do salário-base para cada **turno nocturno regularmente trabalhado**.

**Não se deve aplicar o adicional nocturno a trabalhadores cujo horário não inclua, pelo menos, 3 horas no período nocturno.**

Não se deve somar art. 162.º e art. 182.º — eles não são cumulativos.

### 5.3. Trabalho extraordinário

LGT, art. 183.º a 188.º.

#### 5.3.1. Noção (art. 183.º)

Trabalho executado fora do período normal de trabalho.

#### 5.3.2. Limites (art. 185.º)

| Limite | Valor |
|---|---|
| Por dia (em dia útil normal) | 2 horas |
| Por semana? | (não explícito) |
| Por mês | **40 horas** |
| Por ano | **200 horas** |

Excepções — trabalho extraordinário que exija trabalhador presente fora do horário normal:

- Reparação urgente de avarias;
- Emergência que comprometa património ou segurança;
- Actividade agrícola em época de colheita;
- Trabalhos essenciais à continuidade da actividade (art. 185.º, n.º 2).

Limites diários podem ser ultrapassados em caso de força maior; limites mensais e anuais por consentimento e, nalguns casos, autorização prévia da Inspecção Geral do Trabalho.

#### 5.3.3. A rega do arredondamento (art. 188.º, n.º 4)

| Parte | Tratamento |
|---|---|
| < 15 minutos | Não contabilizada |
| 15 a 44 minutos | Meia hora |
| 45 a 60 minutos | Uma hora |

#### 5.3.4. Adicionais remuneratórios (art. 188.º)

| Escalão | Adicional |
|---|---:|
| Até 30 horas mensais (do limite) | 50% |
| Acima de 30 horas mensais | 75% |

Cálculo:

```
horasExt50 = min(totalHorasExtraMenorValido, 30)
horasExt75 = max(0, totalHorasExtra - 30)

payExtra =
  horasExt50 * hourlyRate * 1.50 +
  horasExt75 * hourlyRate * 1.75
```

**Não se aplica o mesmo adicional a todo, incluindo horas extra, incluindo turnos rotativos.** Adicional de trabalho extraordinário é autónomo e deve ser acumulável com outros adicionais legalmente devidos (art. 188.º, n.º 3).

**Nunca ultrapassar 40 horas mensais autorizadas.**

#### 5.3.5. Registo (art. 187.º)

Registo obrigatório das horas extraordinárias.

### 5.4. Férias

#### 5.4.1. Direito geral (art. 201.º)
- Tirados após ano civil completo de trabalho;
- Férias proporcionais no ano de admissão, após 6 meses de trabalho efectivo;
- Gozo anual em épocas de serviço, normalmente no Verão ou em períodos de baixa actividade (art. 206.º, 207.º, 208.º, 209.º, 210.º, 211.º, 212.º).

#### 5.4.2. Duração (art. 204.º)
- 22 dias úteis por ano completo;
- 2 dias úteis por cada mês completo no ano de admissão;
- Mínimo de 6 dias por ano de admissão;

#### 5.4.3. Remuneração (art. 213.º)
- Salário-base durante o período de gozo, acrescido dos complementos técnicos e de disponibilidade que habitualmente constituem parte integrante da remuneração do trabalhador.

#### 5.4.4. Gratificação de férias (art. 238.º, n.º 1 al. a))
- **Mínimo de 50% do salário-base** por gozo de férias;
- Pode ser aumentada por acordo entre as partes;
- Aplica-se proporcionalmente quando entrar em funções ou cessar contrato (art. 238.º, n.º 3).

#### 5.4.5. Férias na admissão
- Art. 201.º, n.º 3: direito a gozar férias proporcionais no ano de admissão depois de 6 meses de serviço efectivo;
- Art. 204.º, n.º 2: 2 dias úteis por cada mês completo, com limite mínimo de 6 dias.

#### 5.4.6. Férias nas cessação (art. 212.º)
- Férias vencidas e não gozadas relativas ao ano anterior;
- Férias proporcionais ao ano corrente, desde 1 de Janeiro;
- Cessação antes de vencido o período inicial aplica regra específica do n.º 3.

#### 5.4.7. Interrupção e suspensão
- Férias são interrompidas por motivo de doença, gravidez, etc.;
- Prazo de carência entre gozo de férias e retoma é obrigatório;
- Remuneração equivalente ao que receberia se estivesse em serviço.

### 5.5. Complementos remuneratórios anuais — art. 238.º

**Gratificação de férias** (art. 238.º, n.º 1 al. a))
- Mínimo 50% do salário-base;
- Proporção aos meses completos de trabalho efectivo no ano em referência.

**Subsídio de Natal** (art. 238.º, n.º 1 al. b))
- Mínimo 50% do salário-base;
- Proporção aos meses completos de trabalho efectivo.

Os acórdãos do IGT da época de 2025 dizem a mesma coisa; a obrigação aplica-se também às pequenas e médias empresas.

### 5.6. Remuneração em feriado — art. 200.º

- Trabalho em feriado nacional por razões ponderosas oficialmente reconhecidas: +1 dia de salário normal;
- 1 dia de descanso compensatório;
- Excepções aplicáveis ao trabalho em regime de turnos.

### 5.7. Subsídio de alimentação

**NÃO CONFIRMADO** — fonte de texto legal sobre o subsídio de alimentação: não encontrada na legislação primária consultada. Pode ser parte de convenção colectiva ou acordo de empresa; configuração obrigatória vs casos-lei pendência.

**Efeito sobre a folha:** montante determinado por acordo entre empregador e trabalhador; inserção na config da `RhPayrollRuleSet` como parâmetro `foodAllowance`, tratado como rementência de subsídio de alimentação.

### 5.8. Subsídio de transporte

**NÃO CONFIRMADO** — mesma situação que subsídio de alimentação.

### 5.9. Subsídio de Natal — descrição IGT

O subsídio de Natal é obrigatório para todos os trabalhadores, independentemente da dimensão da empresa. Incumbe-se a todas as empresas. IGT verificou em 2025; deverá verificar em 2026.

### 5.10. INSS — componentes

**Base contributiva** conforme Decreto Presidencial n.º 227/18, art. 12.º e 13.º:

| Componente | Base INSS? |
|---|---|
| Salário-base | Sim |
| Adicional nocturno | A confirmar |
| Hora extraordinária | A confirmar |
| Gratificação de férias | A confirmar |
| Subsídio de férias | **Excluído** (art. 13.º, n.º 3, al. b)) |
| Subsídio de Natal | A confirmar |
| Adicional extraordinário | A confirmar |
| Adicional de trabalho nocturno | A confirmar |

**Todas as confirmações estão pendentes de fonte oficial — o sistema deve marcar cada componente como PENDENTE.**

### 5.11. IRT — A4 disponível em consulta

**IRT: BLOQUEADO.**

**NÃO IMPLEMENTADO.** Não se pode estimar, calcular, simular ou mostrar "0 Kz" como se fosse válido.

Tudo o que a aplicação pode dizer: "Calcular IRT — aguarda certificação do AGT para 2026."

**Nunca implementar com fórmula presumida.**

---

## 6. Calendário — implementação

### 6.1. Dados que o calendário deve conter

```
CalendarEntry {
  id: uuid
  tenantId: "global" | "<tenant>" | "<province>"
  date: ISODate
  name: string
  type: NATIONAL_HOLIDAY | LOCAL_MUNICIPAL_HOLIDAY | MEMORIAL_DAY | COMPANY_DAY | PONTE | TOLERANCIA
  source: string  // Lei 10/11, art. 2.º; Decreto/Circ...
  isPublicHoliday: boolean
  isWorkingDay: boolean
  isPonte: boolean
  ponteExtraHours?: number  // 1.5 horas por dia na semana anterior à ponte
  sourceOfTruth: "lei" | "decreto" | "acordo_colectivo" | "contrato"
}
```

### 6.2. Auxílios obrigatórios

- Calendário nacional hard-coded para 12 + 2 móvel + 8 memorial + tolerâncias previstas
- Calendário local configurável por município/provincia
- Calendário da empresa configurável por empresa
- Pontes calculadas automaticamente a partir de nacional fixos + móveis
- Tolerâncias de ponto registadas a partir de decretos ou comunicações IGT
- Datas de celebração nacional não suspendem actividade (não calculadas como dias não úteis)

### 6.3. Exemplo de calendário para 2026

| Data | Tipo | Nome | Efeito |
|---|---|---|---|
| 2026-01-01 | NATIONAL_HOLIDAY | Ano Novo | não trabalha; não funciona |
| 2026-01-04 | MEMORIAL_DAY | Mártires da Repressão Colonial | não é holiday |
| 2026-02-04 | NATIONAL_HOLIDAY | Luta Armada | não trabalha |
| 2026-03-08 | NATIONAL_HOLIDAY | Mulher | não trabalha |
| 2026-03-23 | NATIONAL_HOLIDAY | Libertação da África Austral | não trabalha (Lei n.º 11/18) |
| 2026-02-17 | NATIONAL_HOLIDAY | Carnaval | não trabalha (móvel) |
| 2026-04-03 | NATIONAL_HOLIDAY | Sexta-Feira Santa | não trabalha (móvel) |
| 2026-05-01 | NATIONAL_HOLIDAY | Dia Internacional do Trabalhador | não trabalha |
| 2026-06-01 | MEMORIAL_DAY | Dia Internacional da Criança | não é holiday |
| 2027-01-01 | NATIONAL_HOLIDAY | Dia do Ano Novo | não trabalha |
| 2027-02-04 | NATIONAL_HOLIDAY | Luta Armada | não trabalha |

### 6.4. Transformar calendário Luanda vs UTC para Prisma

```ts
// Luanda é UTC+01:00 sem DST
const periodStart = new Date('2026-01-01T00:00:00+01:00'); // 2026-01-01T01:00:00Z UTC
const periodEnd   = new Date('2026-02-01T00:00:00+01:00'); // 2026-02-01T01:00:00Z UTC
```

**Todos os cálculos de "totalizador" devem usar limites em UTC.**

### 6.5. Tolerância de ponto

Quando decretada, aplica-se a toda a folha do período; dias com suspensão de actividade não contam como dias normais.

---

## 7. IRT — processo para obtenção da certificação

O IRT é o motivo da pendência actual e da Etapa A.

Passos necessários para desbloqueio:

1. **Obter do AGT**:
   - Texto consolidado do Código do IRT;
   - Alterações trazidas pela Lei n.º 28/20;
   - Tabela vigente para 2026;
   - Cotas de isenção;
   - Método de cálculo do Grupo A — rendimentos do trabalho por conta de outrem.

2. **Obter INSS**:
   - Texto consolidado do Decreto Presidencial n.º 227/18;
   - Revisão posterior publicada no Diário da República;
   - Incidência de todos os componentes.

3. **Obter MAPTSS**:
   - Circulares do IGT;
   - Diplomas sobre feriados 2O26, tolerância de ponto, natal.

4. **Documentar tudo** como Anexo A nesta especificação.

5. **Só então** a Etapa B pode ser autorizada.
