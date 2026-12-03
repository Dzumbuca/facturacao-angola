# Matriz de Implementação — v0.6

> Estados:
> - **APTO PARA IMPLEMENTAÇÃO** — com base em elementos já validados
> - **APTO COM LIMITAÇÕES** — requer condições prévias
> - **AGUARDA VALIDAÇÃO JURÍDICA** — depende da certificação AGT ou parecer de advogado angolano
> - **BLOQUEADO** — não pode ser implementado

| # | Componente | Pode implementar? | Condições | Risco | Testes necessários |
|---|---|---|---|---|---|
| 1 | Esqueleto de cálculo (cálculo horas trabalhadas, INSS base, feriados, horas extra) | **APTO COM LIMITAÇÕES** | Com unidade de teste consolidada para feriados; sem IRT | Médio | U-C, I-P |
| 2 | Incidência INSS por componente | **MARCELA** | Necessária a confirmação componente a componente | Alto | U-I |
| 3 | Cálculo de férias proporcionais | **APTO** | §5.2 desta especificação | Médio | U-F |
| 4 | Cálculo de subsídio de férias | **APTO COM LIMITAÇÕES** | Confirmação documental de que é uma direito legal (art. 238.º) | Médio | U-F |
| 5 | Cálculo de subsídio de Natal | **APTO COM LIMITAÇÕES** | Necessita validação de Data da República/LGT | Médio | U-F |
| 6 | Verificação horários trabalho nocturno | **APTO** | Base legal disponível; implementação directa | Baixo | U-N |
| 7 | Cálculo adicional nocturno | **APTO COM LIMITAÇÕES** | Aplicação por cada trabalhador conforme art. 179.º/180.º/182.º | Baixo | U-N |
| 8 | Adicional extra extraordinário 50/75 | **APTO COM LIMITAÇÕES** | Necessária lista completa art.º 183–188 | Baixo | U-E |
| 9 | Limites 2h/dia, 40h/mês, 200h/ano | **APTO** | Listas de limite estabelecidos | Baixo | U-E |
| 10 | Registo e armazenamento de horas extra | **APTO** | Sistema existente; ajuste apenas | Baixo | — |
| 11 | Consulta de feriado, tolerância de ponto, pontes | **APTO** | Calendário Lei 10/11 + Lei 11/18 | Baixo | U-C |
| 12 | Calendário 2026 produtivo | **APTO** | — | Baixo | U-C |
| 13 | Efectuar pontes (transferem feriado-domingo) | **APTO** | Lei 10/11 art. 6.º | Baixo | U-C |
| 14 | Criação/definição de adicional nocturno em horários específicos | **APTO COM LIMITAÇÕES** | Aplicação por turno/rotina | Médio | U-N |
| 15 | Geração de recibo aquando processamento | **AGUARDA VALIDAÇÃO JURÍDICA** | Aguarda confirmação IRT antes de mostrar qualquer valor, para evitar falha administrativa grave | Crítico | — |
| 16 | Cálculo IRT barriga completa | **BLOQUEADO** | AGT inacessível; issio qualquer: não implemente | Crítico | — |
| 17 | Ajustamento da janela temporal Africa/Luanda | **APTO** | — | Baixo | — |
| 18 | Formatação do snapshot | **APTO** | — | Baixo | — |
| 19 | Snapshot para auditoria | **APTO** | — | Baixo | U-S |
| 20 | Validação de trabalhador por turnos | **AGUARDA VALIDAÇÃO JURÍDICA** | Requer confirmação AGT/MAPTSS sobre aplicação efectiva do adicional de 20% em todos os casos | Alto | U-N |
| 21 | Remoção dos additionalsduplicated (ex: art. 162.º + art. 182.º) | **APTO** | — | Baixo | U-N |
| 22 | Tratamento de faltas injustificadas em folha | **APTO** | Lei 12/23 | Baixo | U-F |
| 23 | Persistência de saldo de férias | **AGUARDA VALIDAÇÃO JURÍDICA** | Requer confirmação sobre a migração de saldos históricos | Médio | — |
| 24 | Integração com módulo de férias | **APTO COM LIMITAÇÕES** | Após validação jurídica dos complementos | Médio | I-F |
| 25 | E2E férias pleno ciclo | **AGUARDA VALIDAÇÃO JURÍDICA** | Dependência de items 15, 20 | Alto | E-F |
| 26 | Snapshot irreversível | **APTO** | — | Baixo | U-S |
| 27 | Persistência do processamento §47 §49 | **APTO** | — | Baixo | I-S |
| 28 | Conflito férias + doença | **AGUARDA VALIDAÇÃO JURÍDICA** | Requer confirmação quanto a cálculo da indemnização salarial em cruzamento | Alto | — |
| 29 | Relatórios comparativos | **APTO** | — | Baixo | I-R |
| 30 | Validação jurídica do recibo | **AGUARDA VALIDAÇÃO JURÍDICA** | Requer parecer de advogado angolano sobre layout e conteúdo | Crítico | — |
| 31 | Gratificação férias proporcional §238(3) | **APTO** | Cada mês completo partes: pagamento proporcional | Baixo | U-F |
| 32 | Conferência de enquadramento legal do Complemento Natal (CR 1 al. b) | **APTO** | Marcado na demonstração principal | Baixo | U-F |
