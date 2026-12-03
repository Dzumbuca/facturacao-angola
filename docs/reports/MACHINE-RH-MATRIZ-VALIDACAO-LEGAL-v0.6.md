# Matriz de Validação Legal — v0.6

> Estados possíveis:
> - **CONFIRMADO** — fundamento legal suficiente
> - **CONFIRMADO COM CONDIÇÕES** — fundamento existe mas exige condições
> - **INTERPRETAÇÃO PENDENTE** — texto exige interpretação
> - **PENDENTE DE FONTE** — fonte não encontrada
> - **BLOQUEADO** — não pode ser implementado

| # | Componente | Regra | Diploma | Artigo | Estado | Fonte | Dependência |
|---|---|---|---|---|---|---|---|
| 1 | Salário-base | Remuneração mínima contratual | Lei n.º 12/23 | art. 236.º-237.º | **CONFIRMADO** | Lex.AO | Contrato |
| 2 | Direito a férias | 22 dias por ano civil completo | Lei n.º 12/23 | art. 204.º | **CONFIRMADO** | Lex.AO | art. 212.º cessation |
| 3 | Férias na admissão | 2 dias/mês após 6 meses | Lei n.º 12/23 | art. 201.º n.º 3, art. 204.º n.º 2 | **CONFIRMADO COM CONDIÇÕES** | Lex.AO | art. 212.º fim de contrato |
| 4 | Remuneração durante férias | Salário-base | Lei n.º 12/23 | art. 213.º | **CONFIRMADO** | Lex.AO | — |
| 5 | Gratificação de férias | Mínimo 50% salário-base | Lei n.º 12/23 | art. 238.º n.º 1 al. a) | **CONFIRMADO** | Lex.AO + MAPTSS | art. 238.º n.º 3 |
| 6 | Subsídio de Natal | Mínimo 50%, proporcional | Lei n.º 12/23 | art. 238.º n.º 1 al. b) e n.º 3 | **CONFIRMADO** | Lex.AO + MAPTSS | art. 412.º cessação |
| 7 | Complementos anuais cumulativos | Gratificação + Natal ambos devidos | Lei n.º 12/23 | art. 238.º | **CONFIRMADO** | Lex.AO | — |
| 8 | Remuneração em feriado | +1 dia salário + descanso compensatório | Lei n.º 12/23 | art. 200.º n.º 2 | **CONFIRMADO COM CONDIÇÕES** | Lex.AO | art. 200.º n.º 3 turnos |
| 9 | Excepção regime de turnos | Turnos regulares não contam para acréscimo feriado | Lei n.º 12/23 | art. 200.º n.º 3 | **CONFIRMADO** | Lex.AO | art. 162.º |
| 10 | Trabalho extraordinário — limites | 2h/dia, 40h/mês, 200h/ano | Lei n.º 12/23 | art. 185.º | **CONFIRMADO** | Lex.AO | art. 185.º n.º 2-3 |
| 11 | Adicionais extraordinarios | 50% até 30h, 75% acima | Lei n.º 12/23 | art. 188.º | **CONFIRMADO** | Lex.AO | art. 183.º, 187.º |
| 12 | Arredondamento hora extra | fracções < 15 min / 15–44 min / 45–60 min | Lei n.º 12/23 | art. 188.º n.º 4 | **CONFIRMADO** | Lex.AO | — |
| 13 | Acumulação de adicionais | Adicional extra + nocturno acumulam | Lei n.º 12/23 | art. 188.º n.º 3 | **CONFIRMADO** | Lex.AO | art. 162.º, 182.º |
| 14 | Registo horas extraordinárias | obrigatório | Lei n.º 12/23 | art. 187.º | **CONFIRMADO** | Lex.AO | — |
| 15 | Trabalho nocturno — noção | 20h–06h | Lei n.º 12/23 | art. 179.º | **CONFIRMADO** | Lex.AO | art. 180.º |
| 16 | Trabalhador nocturno | 3h+ nocturnas por dia | Lei n.º 12/23 | art. 180.º | **CONFIRMADO** | Lex.AO | — |
| 17 | Adicional nocturno | 20% salário-base | Lei n.º 12/23 | art. 182.º | **CONFIRMADO** | Lex.AO | art. 162.º incompatibilidade |
| 18 | Turnos rotativos | 20% salário-base incl. adicional nocturno | Lei n.º 12/23 | art. 162.º | **CONFIRMADO** | Lex.AO | sem acumulação c/ art. 182.º |
| 19 | Férias 22 dias | /ano civil | Lei n.º 12/23 | art. 204.º | **CONFIRMADO** | Lex.AO | — |
| 20 | Feriados nacionais | 12 fixos + Carnaval + Sexta-Feira Santa | Lei n.º 11/18 | art. 2.º | **CONFIRMADO** | Lex.AO / Angolex | — |
| 21 | Datas celebração nacional | 8 datas; não suspendem | Lei n.º 11/18 | art. 3.º | **CONFIRMADO** | Lex.AO / Angolex | — |
| 22 | Ponte em feriado à Terça | suspensão na Segunda anterior | Lei n.º 11/18 | art. 6.º n.º 1 | **CONFIRMADO** | Lex.AO / Angolex | art. 6.º n.º 4 |
| 23 | Ponte em feriado à Quinta | suspensão na Sexta seguinte | Lei n.º 11/18 | art. 6.º n.º 2 | **CONFIRMADO** | Lex.AO / Angolex | art. 6.º n.º 4 |
| 24 | Acréscimo 1h30 dias úteis semana anterior à ponte | 1h30 diária | Lei n.º 11/18 | art. 6.º n.º 4 | **CONFIRMADO** | Lex.AO / Angolex | — |
| 25 | Excepção ponte feriado Terça/Quinta mas a), d), i), k) | Excluídos: 1 Jan, 4 Abril, 2 Nov, 25 Dez | Lei n.º 10/11 | art. 6.º n.º 3 | **CONFIRMADO** | Lex.AO / Angolex | art. 2.º al. a), d), i), k) |
| 26 | Equatorial: feriado à Domingo | sem ponte na segunda | Lei n.º 11/18 | art. 6.º n.º 1, 3 | **CONFIRMADO** | Lex.AO / Angolex | — |
| 27 | Feriados locais | suspendem serviços administrativos | Lei n.º 10/11 | art. 4.º, art. 7.º n.º 4 | **CONFIRMADO** | Lex.AO / Angolex | — |
| 28 | Suspensão véspera Natal/Ano Novo | a partir das 12h30 | Lei n.º 12/23 | art. 199.º | **CONFIRMADO** | Lex.AO | art. 197.º+ |
| 29 | Feriado 1 Jan — não ponte | ? | Lei n.º 10/11 | art. 6.º n.º 3 al. a) | **CONFIRMADO** | Lex.AO | art. 2.º al. a) |
| 30 | Descanso compensatório feriado | 1 dia após feriado | Lei n.º 10/11 | art. 8.º | **CONFIRMADO** | Lex.AO | art. 200.º LGT |
| 31 | Descanso semanal remunerado | Domingo | Lei n.º 12/23 | art. 193.º-194.º | **CONFIRMADO** | Lex.AO | — |
| 32 | INSS trabalhador | 3% | DP 227/18 | art. 12.º | **CONFIRMADO** | Lex.AO (Lei 16/18) | art. 13.º exclusões |
| 33 | INSS entidade | 8% | DP 227/18 | art. 12.º | **CONFIRMADO** | Lex.AO (Lei 16/18) | art. 13.º exclusões |
| 34 | INSS trabalhador reformado | 8% | DP 227/18 | art. 12.º | **CONFIRMADO** | Lex.AO (Lei 16/18) | — |
| 35 | INSS base contributiva | Remuneração ilíquida em espécie + prestações pecuniárias | DP 227/18 | art. 13.º | **PARCIALMENTE CONFIRMADO** | Lex.AO | exclusões, taxas 2026 |
| 36 | Exclusão subsídio de férias INSS | Excluído | DP 227/18 | art. 13.º n.º 3, al. b) | **CONFIRMADO** | Lex.AO | — |
| 37 | Outros complementos INSS | Alimentação, transporte, 13.º, férias | DP 227/18 | art. 13.º | **PENDENTE DE FONTE** | — | §2.4.2 |
| 38 | IRT — esquema geral | Tabela 12 escalões; isenção ≤100K; 13–25% | OGE 2024 / Lei 28/20 | — | **PARCIALMENTE CONFIRMADO** | SCM (comunicados) | Lei 28/20 e Lei 11/17 |
| 39 | IRT 2026 — aplicabilidade total | Tabela | Lei 28/20 | — | **BLOQUEADO** | — | AGT (não acessível nesta shell) |
| 40 | IRT fómula exacta | Marginal progressiva vs escalão superior | Lei 11/17 | — | **BLOQUEADO** | — | AGT (não acessível) |
| 41 | IRT arredondamento fiscal | Método oficial | Lei 11/17 | — | **BLOQUEADO** | — | AGT (não acessível) |
| 42 | IRT — tratamento subsídios | Aliment., transp., férias, Natal, horas extra | Lei 11/17 | — | **BLOQUEADO** | — | AGT |
| 43 | IRT retenção sem certificação | 2026 — N/Confirmado | OGE 2026 | — | **BLOQUEADO** | — | AGT |
| 44 | Faltas justificadas | pagas | Lei n.º 12/23 | art. 219.º-230.º | **CONFIRMADO** | Lex.AO | — |
| 45 | Subsídio de alimentação | Compensatória por lei? | Lei n.º 12/23 | art. ? | **PENDENTE DE FONTE** — espécie de subsídio não encontrada no texto legal |
| 46 | Subsídio de transporte | idem | Lei n.º 12/23 | — | **PENDENTE DE FONTE** | — |
| 47 | Continuidade histórica | Recibos anteriores não editáveis | MVP | — | **CONFIRMADO** | Política interna | — |
