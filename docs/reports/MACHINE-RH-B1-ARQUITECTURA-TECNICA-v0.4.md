# Arquitectura Técnica — Etapa B1 v0.4
## Calendário Laboral — Machine RH

**Estado:** Documental. Não implementado.

---

## 1. Princípios

1. Determinismo
2. Versionamento imutável — `supersededBy`
3. Africa/Luanda como fuso horário oficial
4. Separação calendário nacional vs territorial vs operacional vs escala individual
5. Rastreabilidade por evento
6. Snapshot audit-ready — suficientemente detalhado para reconstruir por que razão um dia foi classificado como feriado / ponte / tolerância / dia normal
7. Multi-tenant com isolamento por `tenantId` apenas ao nível operacional — o Nacional é comum a todos; o Territorial depende do estabelecimento do trabalhador, não do tenant
8. Funções puras; não dependem de produção

---

## 2. Quatro camadas — separámos estrutura de dados

| Camada | Responsabilidade | Origem |
|---|---|---|
| L1 Calendário Nacional | Lista fixa + móveis + pontesLei-derived; comum a todo o país | Lei 10/11 art. 2.º (Lei 11/18) |
| L2 Datas Comemorativas | 8 datas; sem suspensão | Lei 11/18 art. 3.º |
| L3 Calendário Territorial | Feriados locais por **província/município/estabelecimento/local de prestação** | Lei 10/11 art. 4.º |
| L4 Calendário Operacional | Regras internas da empresa/estabelecimento — acordo, contrato colectivo | Empresa |
| L5 Escala Individual | Espirais/personalizados | Trabalhador |
| L6 Tolerância de Ponto | Decretada por Executivo ou Provincial | Decreto |
| L7 Vésperas 24/31 dez | Interrupção parcial | Lei 12/23 art. 199.º |
| L8 Ponte | Terça→Seg; Quinta→Sex | Lei 11/18 art. 6.º |

**Agr. Snapshot must specify the layers used, since a single calendar snapshot can mix national + territorial + operacional.**

---

## 3. Texto consolidado — artigo 6.º da Lei n.º 11/18

> «ARTIGO 6.º» (Ponte)
> 1. Quando o dia de feriado nacional coincidir com o dia de Terça ou Quinta-feira, há lugar à suspensão da actividade laboral no dia útil anterior ou no dia imediatamente a seguir, respectivamente, Segunda ou Sexta-feira.
> 2. A suspensão da actividade laboral nos dias referidos no número anterior dá lugar a denominada «Ponte».
> 3. Na semana que anteceder a ponte é acrescida uma hora e meia diária no período normal de trabalho.

**Interpretação da expressão «semana que anteceder a ponte» — PENDENTE DE VALIDAÇÃO JURÍDICA.**

A aplicação efectiva desta regra depende de interpretação:
- Se a semana é a primeira semana civil completa anterior;
- Se aplicável somente no período dos dias úteis;
- Como deve ser aplicada a trabalhadores em regime de turnos contínuos / funcionamento contínuo;
- Como se contabiliza a 1h30 diária em micro-períodos.

**Não implemente recurso algum a partir desta norma sem confirmação técnica do MAPTSS/AGT/MAPT Território e/ou advogado.**

---

## 4. Modelo conceptual (não implementado)

```
CalendarEntry
  id                   uuid
  scope                enum["NATIONAL_HOLIDAY","LOCAL_HOLIDAY","MEMORIAL_DAY","PONTE","TOLERANCIA_PONTO","VESPERA"]
  layer                enum["NATIONAL","TERRITORIAL","OPERATIONAL","INDIVIDUAL"]
  date                 date
  name                 string
  source               string            // ex: "Lei n.º 11/18, art. 2.º, al. e)"
  sourceDocumentUrl    string?
  territoryReference   string?           // "<província/município/estabelecimento>"
  isPublicHoliday      bool
  workingSectorScope   string?           // "all" | sectorId
  startsAt             timestamptz?
  endsAt               timestamptz?
  legalStatus          string            // status of legal validation (e.g., VALIDADO | PENDENTE)
  sourceVersion        int
  supersededBy         uuid?
  effectiveFrom        date
  effectiveTo          date?
  notes                text
```

---

## 5. Fuso horário Africa/Luanda — regra fundamental

```
rangeStart = new Date(`${period}-01T00:00:00+01:00`)
rangeEnd   = new Date(`${nextMonth}-01T00:00:00+01:00`)
```

| Exemplo | Local | UTC |
|---|---|---|
| 2026-03-01T00:00:00+01:00 | 2026-03-01T00:00:00 | 2026-02-28T23:00:00Z |
| 2026-04-01T00:00:00+01:00 | 2026-04-01T00:00:00 | 2026-03-31T23:00:00Z |

**Não usar offset mágico `3_600_000`.**
**Não usar `new Date.UTC()` com subtracção manual de dias.**

---

## 6. Determinismo

```ts
computeWorkdayContext(date, employee, establishmentContext, tenantContext): WorkdayContext
```

- Returns every relevant rule.
- Does not depend on servidor timezone, process, or data load.
- Snapshot reflete aspecto temporal de todos os eventos de `CalendarEntry` used.

## 7. Anti-patterns

- `businessDaysInMonth` ignorar feriados
- `timeZone` do dispositivo/servidor em vez de Africa/Luanda
- `new Date()` no tempo de execução do cálculo
- Pontes condicionadas a excepções não legisladas
- Misturar feriado local com feriado nacional (são categorias juridicamente distintas — só o primeiro pode ser local)
- Atribuir poder regulador a entidades não previstas na lei
- Presumir interrupção 12h30 para todos trabalhadores (turnos/funcionamento contínuo exigem pendência)

## 8. Snapshot auditable— structure

**Snapshot should include at minimum:**

```
{
  "syntheticVersion": 1,
  "generatedAt": "2026-11-15T13:30:00Z",
  "yearOfReference": 2026,
  "calendarEngineVersion": "b1-0.4",
  "appliedRules": [
    { "ruleId": "2026-04-03", "type": "NATIONAL_HOLIDAY", "source": "Lei n.º 11/18 art. 2.º g)", "validatedBy": "VALIDADO" },
    { "ruleId": "2026-05-01", "type": "NATIONAL_HOLIDAY", "source": "Lei n.º 11/18 art. 2.º f)", "validatedBy": "VALIDADO" }
  ],
  "territory": ["Luanda", "Município da Maianga"],
  "status": "VALIDADO"
}
```

A semantic snapshot must let reviewer reconstruct exactly what triggered each classification.

## 9. Generational separation of national engine vs data-driven layers

- **National engine (B1 core)**: pure, stateless.
- **Territorial layer (B1-L2)**: depends on establishment; determined by tenant app.
- **Tolerância**: only when valid decreto is issued.
- **Vésperas**: interruption 12h30, except continuous operation.

## 10. Histórico de alterações

| Versão | Data | Descrição |
|---|---|---|
| v0.3 | 2026-11-15 | Primeira consolidação com redacção Lei 11/18 |
| v0.4 | 2026-11-15 | **A.** 4 camadas obrigatoriamente separadas (Nacional/Territorial/Operacional/Individual); **B.** "Semana que antecede a ponte" registada como pendente — não determinística sem validação; **C.** L3 territorial é por província/município/estabelecimento/local de prestação; **D.** Tolerância atribuível ao Executivo OU Governos Provinciais; **E.** Terminologia "interrupção parcial da actividade laboral"; **F.** Precedência explicita com indicação de pendências; **G.** Snapshot com reconstrução possível (ano referência, versão motor, data geração, regra, diploma/artigo, âmbito territorial, estado de validação); |
