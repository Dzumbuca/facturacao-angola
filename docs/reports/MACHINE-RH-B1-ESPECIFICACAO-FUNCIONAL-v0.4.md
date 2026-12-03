# Especificação Funcional — Etapa B1 v0.4
## Calendário Laboral e Feriados — Machine RH

| Campo | Valor |
|---|---|
| Versão | v0.4 |
| Data | 2026-11-15 |
| Projecto | Machine RH |
| Estado | Documental exclusivamente — NÃO implementar |
| Base | v0.6 (especificação Etapa B); v0.7 (auditoria complementar); v0.3 (próxima revisão) |

---

## 1. Sumário normativo

| Diploma | Aplica-se | Artigo-chave |
|---|---|---|
| Lei n.º 12/23 de 27 de Dezembro | Lei Geral do Trabalho | `art. 179.º–182.º`; `art. 199.º` (interrupção 24/31 dez) |
| Lei n.º 10/11 de 16 de Fevereiro | Lei dos Feriados | `art. 2.º, 3.º, 4.º, 5.º, 6.º, 7.º, 8.º` |
| Lei n.º 11/18 de 28 de Setembro | Alteração da Lei n.º 10/11 | `art. 2.º, 3.º, 6.º` (redacção de substituição) |
| Decreto Presidencial n.º 50/25 de 19 de Fevereiro | Contra-ordenações laborais | — |
| Rectificação n.º 2/24 de 1 de Março | Rectifica LGT | `art. 16.º, 34.º, 55.º, 151.º, 303.º, 304.º` |

---

## 2. Terminologia

- **Interrupção parcial da actividade laboral** — expressão correcta para referir a interrupção da actividade laboral a partir das 12h30 nos dias 24 e 31 de Dezembro.
- **Feriado nacional** — dia que coincide com as categorias do art. 2.º da Lei n.º 10/11 (na redacção da Lei n.º 11/18).
- **Data de celebração nacional** — dia que coincide com as categorias do art. 3.º; não é feriado; não suspende actividade laboral.
- **Feriado local** — dia que coincide com as categorias do art. 4.º; suspende apenas a actividade dos serviços administrativos.
- **Tolerância de ponto** — suspensão decretada em circunstâncias extraordinárias; não é feriado.
- **Ponte** — suspensão decretada pela sobreposição de feriado nacional e segunda/terça (Lei n.º 11/18, art. 6.º).
- **Véspera** — interrupção parcial da actividade laboral a partir das 12h30.

---

## 3. Texto consolidado — artigo 6.º da Lei n.º 11/18

> «ARTIGO 6.º» (Ponte)
>
> 1. Quando o dia de feriado nacional coincidir com o dia de Terça ou Quinta-feira, há lugar à suspensão da actividade laboral no dia útil anterior ou no dia imediatamente a seguir, respectivamente, Segunda ou Sexta-feira.
>
> 2. A suspensão da actividade laboral nos dias referidos no número anterior dá lugar a denominada «Ponte».
>
> 3. Na semana que anteceder a ponte é acrescida uma hora e meia diária no período normal de trabalho.

**Lei n.º 11/18 — artigo 6.º**: Terça → Segunda; Quinta → Sexta; 1h30/dia na semana anterior. **Nenhuma excepção** diferenciando feriados específicos. **Não aplicável automaticamente a trabalhadores por turnos ou funcionamento contínuo**: a aplicação do adicional de 1h30 e da suspensão temporal a esses trabalhadores **é matéria pendente de validação jurídica**, não deve ser presumida.

> **Interpretação da expressão «semana que anteceder a ponte»** — **PENDENTE DE VALIDAÇÃO JURÍDICA**. Não há consenso técnico sobre se a semana é a primeira semana civil anterior, a primeira semana completa anterior, ou se a regra se aplica somente ao período da semana imediatamente anterior de dias úteis. Necessária confirmação formal pela AGT/MAPTSS antes da implementação da B1.1.

---

## 4. Calendário 2026 — valores base revisados

| Data 2026 | Dia semana | Feriado nacional | Ponte |
|---|---|---|---|
| **2026-01-01** | Qui | Ano Novo | **2026-01-02 (Sex)** |
| 2026-02-04 | Qua | Luta Armada | não |
| **2026-02-17** | Ter (Carnaval) | Carnaval | **2026-02-16 (Seg)** |
| 2026-03-08 | Dom | Mulher | não |
| 2026-03-23 | Seg | AF Austral | não |
| 2026-04-03 | Sex | Sexta-Feira Santa | não |
| 2026-04-04 | Sáb | Paz e Reconciliação | não |
| 2026-05-01 | Sex | Trabalhador | não |
| **2026-09-17** | Qui | Herói Nacional | **2026-09-18 (Sex)** |
| 2026-11-02 | Seg | Finados | não |
| 2026-11-11 | Qua | Independência | não |
| 2026-12-25 | Sex | Natal | não |

**Pontes 2026 efectivamente aplicáveis:** 2026-01-02 (Sex), 2026-02-16 (Seg), 2026-09-18 (Sex).

**Interpretação da 1h30/dia na semana anterior**: pendente (ver §3).

### Cálculo — valores por mês (base legal sem 1h30 de acréscimo)

| Mês | Weekdays | Feriados+pontes | Dias úteis |
|---|---|---|---|
| Janeiro | 22 | 2 (1 Jan + 2 Jan ponte) | **20** |
| Fevereiro | 20 | 3 (4 Fev + 17 Fev + 16 Fev ponte) | **17** |
| Março | 22 | 1 (23 Mar) | **21** |
| Abril | 22 | 1 (3 Abr) | **21** |
| Maio | 21 | 1 (1 Mai) | **20** |
| Junho–Julho–Agosto | — | — | 21–23–21 |
| Setembro | 22 | 2 (17 Set + 18 Set ponte) | **20** |
| Outubro | 22 | 0 | 22 |
| Novembro | 21 | 2 | **19** |
| Dezembro | 23 | 1 (25 Dez) | **22** |

---

## 5. Datas de celebração nacional (Lei n.º 10/11 art. 3.º, na redacção da Lei n.º 11/18 art. 3.º)

| # | Data | Nome | Efeito |
|---|---|---|---|
| 1 | 4 Janeiro | Dia dos Mártires da Repressão Colonial | Celebração; sem suspensão |
| 2 | 15 Janeiro | Dia do Antigo Combatente e Veterano da Pátria (Lei n.º 11/18) | Celebração; sem suspensão |
| 3 | 2 Março | Dia da Mulher Angolana | Celebração; sem suspensão |
| 4 | 15 Março | Dia da Expansão da Luta Armada de Libertação Nacional | Celebração; sem suspensão |
| 5 | 14 Abril | Dia da Juventude Angolana | Celebração; sem suspensão |
| 6 | 25 Maio | Dia de África | Celebração; sem suspensão |
| 7 | 1 Junho | Dia Internacional da Criança | Celebração; sem suspensão |
| 8 | 10 Dezembro | Dia Internacional dos Direitos Humanos | Celebração; sem suspensão |

**NÃO suspendem actividade laboral; NÃO contam como feriados; NÃO suspendem categoria de dias úteis.**

---

## 6. Feriados locais — arquitectura territorial (não tenant)

**Não são exclusivamente associados ao tenant.**

Eixos territoriais:
- **Província** — Estado territorial
- **Município/cidade** — onde está localizado o estabelecimento/empresa onde o trabalhador presta actividade laboral
- **Estabelecimento** — pode haver mais de um por empresa
- **Local de prestação de trabalho** — prevalece sobre o tenant para efeitos de feriados locais

Suspensão apenas de serviços administrativos municipais; sempre com efeitos limitados. Não suspendem actividade privada ou industrial/comercial.

Arquitetura preliminar: o calendário territorial deve ser determinado a partir do estabelecimento/local de prestação. Um mesmo tenant pode ter estabelecimentos em municípios diferentes; cada um terá o seu calendário territorial próprio.

Resolver esta inter-relação é uma questão técnica distinta do calendário nacional e deve permanecer **separada** da geração deste último.

---

## 7. Tolerâncias de ponto (Lei n.º 10/11 art. 5.º)

- Decretadas por **Autoridade competente em circunstâncias extraordinárias**, podendo ser:
  1. **Titular do Poder Executivo** (Decreto);
  2. **Governos Provinciais**, dentro da competência legal que lhes é conferida.
- **Não é feriado; não é data comemorativa; não é ponte.**
- Suspende a actividade em parte ou toda a parte do território; em horário total ou parcial; em sectores específicos ou em todos.
- Efeitos: mesmos os do feriado, excepto que não é feriado por natureza legislativa.
- Não é configurável livremente pelo tenant; aplicável apenas quando formalmente decretada.

## 8. Vésperas de 24 e 31 de Dezembro — Interrupção parcial da actividade laboral (Lei n.º 12/23 art. 199.º)

**Termo correcto: interrupção parcial da actividade laboral, a partir das 12h30.**

| Expressão | Substituição |
|---|---|
| «parasitar parcial» (anteriormente) | **«interrupção parcial da actividade laboral»** |

**Lei n.º 12/23 art. 199.º** — a Lei prevê a interrupção laboral a partir das 12h30 em 24 e 31 de Dezembro, com exclusão para actividades e empregadores em regime de funcionamento contínuo,**n.º 2**.

Interpretação correcta:

| Regime | Aplicação de interrupção 24/31 dez |
|---|---|
| Regime normal de trabalho | Interrupção a partir das 12h30, manhã trabalhada |
| Trabalho por turnos | **PENDENTE DE VALIDAÇÃO JURÍDICA** — a aplicação prevê normalmente o funcionamento contínuo |
| Actividades em funcionamento contínuo | Excluídas das interrupções |
| Regimes especiais / outras interpretações | **PENDENTE DE VALIDAÇÃO JURÍDICA** |

**Não** assumir que todos trabalhadores — incluindo trabalhadores por turnos — terminam obrigatoriamente às 12h30.

---

## 9. Quatro camadas do calendário — precedência

1. **Nacional** (i.e. Lei nacional institui feriados nacionais) — não pode ser desactivada por esta empresa.
2. **Territorial** — município/provincia/estabelecimento onde o trabalhador presta serviço.
3. **Operacional** — regras da empresa/estabelecimento/acordo/planos colectivos.
4. **Individual** — horário/escala do trabalhador.

**Sem invenção de regra de prevalência legal** entre essas camadas quando depende de interpretação caso-a-caso; essas situações são **PENDENTE DE VALIDAÇÃO JURÍDICA**.

Pista técnica (não legal): se existir conflito de regras, o calendário zero (nacional) vence nos fins essenciais (suspensão de actividade) e as camadas inferiores podem especificar,/now.

---

## 10. Histórico de alterações

| Versão | Data | Descrição |
|---|---|---|
| v0.3 | 2026-11-15 | Primeira versão consolidada com a redacção correcta da Lei 11/18 art. 6.º |
| v0.4 | 2026-11-15 | **A**: 12h30 distinto por regime (pendente validação turnos/funcionamento contínuo); **B**: interpretação de "semana que antecede a ponte" mantida como pendência; **C**: calendário local articulada aProvíncia/Município/Estabelecimento/LocalTerritorial (não tenant); **D**: tolerância de ponto (Executivo OU Governo Provincial, não só Presidente); **E**: terminologia "interrupção parcial da actividade laboral" (não "parasitar"); **F**: 4 camadas claras com **pendente validação** onde houver conflito; **G**: snapshot mais específico (ver arquitectura, § 10) |
