# Auditoria do Código Existente — B1 v0.3
## Calendário Laboral — Machine RH

## 1. Escopo

Leitura de `src/lib/rh-payroll.ts`, `src/app/api/rh/payroll/runs/route.ts`, `prisma/schema.prisma`. Sem alterações.

## 2. Diferenças relativamente à v0.2

| # | Item | v0.2 | v0.3 |
|---|---|---|---|
| 1 | Excepções à ponte | al. a), d), i), l) | **eliminadas pela Lei 11/18** |
| 2 | Pontes 2026 | 16 Fev apenas; 17 Set excepção | **2 Jan, 16 Fev, 18 Set** |
| 3 | Excepção "1 Jan não gera ponte" | sim | **1 Jan gera ponte Sexta-feira** |
| 4 | "17 Set não gera ponte" | sim | **17 Set gera ponte Sexta-feira** |
| 5 | "Dia de suspensão automática em feriado à quinta" | sujeito a excepção | **Suspensão sempre nas terça/quinta** |
| 6 | Acréscimo na semana anterior à ponte | 1h30 diária | **1h30 diária confirmada no texto de Lei n.º 11/18, art. 6.º n.º 3** |
| 7 | Dias úteis Janeiro 2026 | 21 | **20** |
| 8 | Dias úteis Setembro 2026 | 21 | **20** |
| 9 | Excepções no "Ano Novo qui → sem ponte sexta" | sim | **Não**, feriado à quinta gera ponte em 2 Jan Sexta |

## 3. Análise das funções existentes

### 3.1. `businessDaysInMonth` (`src/lib/rh-payroll.ts:120-130`)

```ts
export function businessDaysInMonth(period: string): number {
  const [year, month] = period.split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return 0;
  const days = new Date(year, month, 0).getDate();
  let businessDays = 0;
  for (let day = 1; day <= days; day += 1) {
    const weekday = new Date(year, month - 1, day).getDay();
    if (weekday !== 0 && weekday !== 6) businessDays += 1;
  }
  return businessDays;
}
```

**Problemas remanescentes (inutilidade para pontes):**
- Não considera feriados nacionais.
- Não considera datas de celebração nacional.
- Não considera pontes.
- Não considera vésperas de 24/31 dez.
- Não considera feriados locais.

**Estado:** função inaplicável para o calendário legal de Angola.

### 3.2. `expectedHoursPerDay` (linhas 108–117)

**Problema:** Não considera feriados ou pontes.

### 3.3. `workedHoursPerDay` (linhas 91–105)

- Pares ENTRADA → SAIDA; não consome tabela de calendário.
- Não entende feriados nem pontes.

### 3.4. `rangeStart`/`rangeEnd` (`runs/route.ts:59-60`)

```ts
const rangeStart = new Date(Date.UTC(year, monthNumber - 1, 1, 0) - 3_600_000);
const rangeEnd   = new Date(Date.UTC(year, monthNumber,   1, 0) - 3_600_000);
```

**Problema:** offset mágico `3_600_000`; não declarativo; não seguro fora de UTC.

### 3.5. `RhShift` / `RhLeaveRequest` / `RhEmployee` / `RhPayslip`

- `RhShift.isNight`, `nightPremiumPercent` — utilizado em processamento legado; deve ser revisado contra a Lei 12/23 art. 182.º e 162.º n.º 2 antes de qualquer alteração.
- `RhLeaveRequest` aceita `FERIAS, LICENCA, DISPENSA, DOENCA, OUTRA` — não tem aspecto de dia trabalhado nem suporta férias na cessação; também não implementa tolerância de ponto.
- `RhPayrollRuleSet` lêis apenas `name`, `description`, `config` — falta `legalStatus` na essencial e `version`.
- `RhPayslip.lines` — não persiste componentes B1 (vacation, férias, gratifica, etc.) directamente.

## 4. Código existente que deverá ser corrigido na implementação (com autorização)

| Ficheiro | Mudança | Razão |
|---|---|---|
| `src/lib/rh-payroll.ts` | Substituir/adaptar `businessDaysInMonth` | Integrar feriados nacionais |
| `src/lib/rh-payroll.ts` | Adicional função `getCalendarForYear(year, tenant)` | Gerar todos os feriados + pontes do ano |
| `src/lib/rh-payroll.ts` | Adicional `isBusinessDayLuanda(date)` | Aceitarponte, feriado, tolerância |
| `src/lib/rh-payroll.ts` | `computeTimeAdjustments` aceita `calendar` | Sensitivity a feriados |
| `src/app/api/rh/payroll/runs/route.ts` | Janela `rangeStart..rangeEnd` via `Africa/Luanda` | Eliminar constant mágica |
| `src/components/rh/payroll-manager.tsx` | Preview exibindo feriados aplicáveis | Visibilidade para responsável |

**Etapa A: completamente preservada.**

## 5. Riscos remanescentes

1. **Inadequação do cálculo de dias úteis**
2. **Tolerância de ponto não implementada** em nenhuma camada
3. **Mascaramento de 1h30 na semana anterior à ponte** — não considerado no cálculo de férias reparto
4. **Confusão entre período nocturno e adicional nocturno** — art. 162.º (turnos) vs art. 182.º (regime geral nocturno)
5. **Snapshot de `lines` não inclui estado de calendário** — pode comprometer a auditabilidade

## 6. Recomendações

| Evidência | Acção |
|---|---|
| `businessDaysInMonth` incompleta | Documentário; não alterar agora |
| Raw `+1h` magic constantes | Eliminar na fase B1.1, mediante autorização |
| Não simpático a Africa/Luanda | Substituir accordingly to B1.1 spec |
| Snapshot incompletude | É detalhe importante para fases posteriores |

## 7. Confirmações de Estado (status)

- Nenhum ficheiro de código foi alterado
- Nenhum schema.prisma foi alterado
- Nenhuma migration foi criada
- Nenhum commit/merge criado
- Produção intacta
