# Testes de Aceitação — B1 (Calendário e Feriados)

> Estados: **CONFIRMADO** | **CONFIRMADO COM CONDIÇÕES** | **PENDENTE** | **BLOQUEADO** | **N/A**
>
> Identificador: `B1-T-xxx`

---

## Legenda

| Tipo | Significado |
|---|---|
| U | Unitário |
| I | Integração |
| E | E2E |

---

## 1. Dias úteis por mês (referenciação cruzada)

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-01 | Dias úteis Janeiro 2026 | y=2026 m=1, feriados [2026-01-01] | 21 | U | CONFIRMADO |
| B1-T-02 | Dias úteis Fevereiro 2026 | y=2026 m=2, feriados [2026-02-04] | 19 | U | CONFIRMADO |
| B1-T-03 | Dias úteis Março 2026 — 21 Mar inclui Domingo e feriado | y=2026 m=3, feriados [2026-03-08, 2026-03-23] | 21 (8 Mar=Domingo, não deduz; 23 Mar=feriado) | U | CONFIRMADO |
| B1-T-04 | Dias úteis Abril 2026 — 3 Abr (Sexta santa) feriado | y=2026 m=4, feriados [2026-04-03, 2026-04-04] | 21 (3 Abr=semana útil; 4 Abr=sábado, não deduz) | U | CONFIRMADO |
| B1-T-05 | Dias úteis Maio 2026 | y=2026 m=5, feriados [2026-05-01] | 20 | U | CONFIRMADO |
| B1-T-06 | Dias úteis Dezembro 2026 | y=2026 m=12, feriados [2026-12-25] | 22 | U | CONFIRMADO |

## 2. Feriados móveis 2026

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-07 | Carnaval 2026 | cálculo Páscoa | 17 Fev 2026 (terça) | U | CONFIRMADO (Páscoa 5 Abr) |
| B1-T-08 | Sexta-Feira Santa 2026 | derivada Páscoa | 3 Apr 2026 (sexta) | U | CONFIRMADO |
| B1-T-09 | Carnaval cai domingo? | data móvel | sem pendente | U | N/A |
| B1-T-10 | Pontto errático Páscoa | valida com pascha | Pascha 2026 = 05-Apr | U | CONFIRMADO |

## 3. Pontes

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-11 | Ponte quando feriado é terça-feira | data 2026-02-17 terça | 2ª 16 Fev = ponte | U | CONFIRMADO |
| B1-T-12 | Sem ponte quando feriado é domingo | 2026-03-08 | sem ponte | U | CONFIRMADO |
| B1-T-13 | Sem ponte quando feriado é quinta-feira (17 Set) | 2026-09-17 | 18 Set sexta = ponte | U | CONFIRMADO |
| B1-T-14 | Sem ponte quando feriado é segunda-feira | 2026-03-23 | sem ponte | U | CONFIRMADO |
| B1-T-15 | Sem ponte — Ano Novo (al. a)) | 2026-01-01 quinta | sem ponte na sexta | U | CONFIRMADO |
| B1-T-16 | Sem ponte — Paz (al. d)) | 2026-04-04 sábado | n/a | U | CONFIRMADO |
| B1-T-17 | Sem ponte — Finados (al. i)) | 2026-11-02 segunda | n/a | U | CONFIRMADO |
| B1-T-18 | Sem ponte — Natal (al. k)) | 2026-12-25 sexta | n/a | U | CONFIRMADO |

## 4. Datas comemorativas

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-19 | 4 Jan — dia de comemoração | 2026-01-04 | não é feriado; não é descanso | U | CONFIRMADO |
| B1-T-20 | 15 Jan — antigo combatente | 2026-01-15 | não é feriado; não é descanso | U | CONFIRMADO |
| B1-T-21 | 2 Mar — dia da mulher | 2026-03-02 | não é feriado | U | CONFIRMADO |
| B1-T-22 | 25 Mai — dia de África | 2026-05-25 | não é feriado | U | CONFIRMADO |
| B1-T-23 | 1 Jun — dia criança | 2026-06-01 | não é feriado | U | CONFIRMADO |
| B1-T-24 | 10 Dez — DD.HH. | 2026-12-10 | não é feriado | U | CONFIRMADO |

## 5. Feriados locais e particularidades

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-25 | feriado local não suspende actividade privada geral | município-local com feriado local | apenas serviços administrativos suspensos | U | PENDENTE DE CONFIG |
| B1-T-26 | dois feriados locais caem no mesmo dia (provável) | data coincide | apenas um prevalece | U | PENDENTE DE REGRA |

## 6. Tolerâncias de ponto

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-27 | tolerância de ponto suspensa | data declarada por decreto | suspensa a actividade | U | PENDENTE DE DECRETO |
| B1-T-28 | tolerância não é feriado | data declarada | não conta como feriado | U | PENDENTE DE DECRETO |
| B1-T-29 | tolerância de ponto com âmbito parcial | sector sobre efeito | apenas sector abrangido | U | PENDENTE DE DECRETO |

## 7. Vésperas 24 e 31 dez

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-30 | 24 dez — suspenso a partir 12h30 | 2026-12-24 12:30 | actividade suspensa a partir das 12:30 | U | CONFIRMADO |
| B1-T-31 | 31 dez — suspenso a partir 12h30 | 2026-12-31 12:30 | actividade suspensa a partir das 12:30 | U | CONFIRMADO |
| B1-T-32 | 24 dez — manhã trabalhada | 2026-12-24 morning | trabalha-se normalmente até 12:30 | U | CONFIRMADO |

## 8. Regimes de trabalho

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-33 | turno nocturno regular — 3h+ na janela nocturno | turno com > 3 horas entre 20:00 e 06:00 diariamente | trabalhador nocturno | U | CONFIRMADO |
| B1-T-34 | turno rotativo — 20% adicional | dois turnos (dia e noite) alternados | adicional 20% único | U | CONFIRMADO |
| B1-T-35 | descanso semanal fixo — domingo | trabalhador com domingo como descanso | respeita sua escala | I | CONFIRMADO |
| B1-T-36 | descanso semanal variável | trabalhador de jornada variável | respeita a sua escala | I | CONFIRMADO |
| B1-T-37 | meia jornada — 20h/semana | trabalhador numa semana | 20h / semana | I | CONFIRMADO |
| B1-T-38 | horário flexível — início variável | flex trabalhador | flex aplicável | I | CONFIRMADO |

## 9. Tenant isolation

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-39 | Tenant A não vê feriados do Tenant B | tenant B configurado | erro/não visível | I | CONFIRMADO |
| B1-T-40 | Tenant B configura feriado local próprio | tenant-local only | Visível só no B | I | CONFIRMADO |
| B1-T-41 | Feriado nacional é imutável | tenta desactivar | bloqueio | I | CONFIRMADO |

## 10. Historicidade e snapshot

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-42 | Snapshot de biblioteca captura dados disponíveis | pré-2026 mark in cloud | before/after consistente | I | CONFIRMADO |
| B1-T-43 | Encerramento de período histórico | Jun 2026 | mudança não afecta snapshot | I | CONFIRMADO |
| B1-T-44 | Ver campo `CalendarEntry.version` incrementa | alteração legal | nova versão + supersededBy | I | CONFIRMADO |

## 11. Auditoria

| ID | Cenário | Entrada | Resultado | Tipo | Estado |
|---|---|---|---|---|---|
| B1-T-45 | Cada uso do calendário gera audit line | processamento salarial | RN-AH-Rn | I | CONFIRMADO |
| B1-T-46 | Audit exibe a fonte legal do cálculo | — | Regra publicada como pista | I | CONFIRMADO |

## 12. Dependências jurídicas para implementação

| ID | Pendência | Fonte |
|---|---|---|
| B1-T-47 | Edição e consolidado Lei 10/11 com Lei 11/18 — confirmar que não houve outra alteração
| B1-T-48 | Configuração de feriados locais por município em 2026 | município + governo |
| B1-T-49 | Texto de Leis de compensação e segurança — possibilidade de alterações nas quotas |
