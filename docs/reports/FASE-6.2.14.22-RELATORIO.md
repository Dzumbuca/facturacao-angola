# FASE 6.2.14.22 — VALIDAÇÃO INTEGRADA DO FLUXO COMERCIAL EM PREVIEW

**Data:** 2026-12-03
**Projecto:** Machine Facturas
**Repositório:** Dzumbuca/facturacao-angola
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Deployment Preview:** `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`
**Supabase Preview:** `wzeidypqpcjicwndyvxi`
**Conta E2E:** `e2e-test@machinefacturas.test` (tenant `E2E Test Tenant`, `e2e00000-0000-0000-0000-000000000001`)
**Operação:** validação read-only via browser (Playwright) + leitura BD. Sem alterar código/variáveis/Production. Sem commits.

## 1. Preparação e segurança

| Confirmação | Estado |
|---|---|
| Branch e HEAD | `feat/visual-identity-phase1` @ `9de42ac` (confirmados) |
| Deployment Preview | `target=preview`, `status=● Ready` (confirmado) |
| Projecto Vercel | `facturacao-angola` (org `team_LITGObtclPkwH7QM8WESHZve`) |
| Ambiente Supabase | Preview `wzeidypqpcjicwndyvxi` (DATABASE_URL remoto corrigido nesta fase anterior) |
| Production | Intacta (nunca `--prod`; `machinefaturas.shop` não tocada) |
| Ficheiros não rastreados | 468 preservados (não alterados) |
| Senhas/tokens | Não impressos nem guardados em ficheiros |

## 2. Testes executados e resultados

### A. Autenticação e sessão

| Operação | Endpoint/Página | Resultado |
|---|---|---|
| Login via UI | `/login` → `/inicio` | **APROVADO** (302 redirect, sessão JWT criada) |
| Sessão válida | Página carregada com utilizador | **APROVADO** (`E2E Test User`, email verificado) |
| Tenant associado | UI + BD | **CONFIRMADO** (`tenantId=e2e00000-...0001`, COMPANY_ADMIN) |
| Acesso páginas comerciais | `/customers`, `/invoices/new` | **APROVADO** (200, menus carregados) |

### B. Gestão de clientes

| Operação | Endpoint/Página | Resultado HTTP/Funcional | Persistência |
|---|---|---|---|
| Abrir listagem | `/customers` | 200, carrega ("1 cliente registado" → depois N) | — |
| Criar cliente via UI | `/customers` (modal Novo Cliente) | Submete com sucesso | **CONFIRMADA** (BD: `Customer` com nome/NIF criados) |
| Cliente aparece na listagem | `/customers` | **APROVADO** (aparece após recarregar) | — |
| Detalhes/tenant do cliente | BD `Customer` | **CONFIRMADO** (`tenantId=e2e00000-...0001`) | — |

Cliente fictício criado via UI: `Cliente UI <ts>` (NIF `004…LA`), persistido na tabela `Customer` do Supabase Preview com tenant correcto.

### C. Criação de fatura

| Operação | Endpoint/Página | Resultado |
|---|---|---|
| Abrir criação de fatura | `/invoices/new` | **APROVADO** (carrega: "Emitir factura", quota 0/15) |
| Seleccionar cliente | campo Adquirente (Nome) autocomplete | **APROVADO** (cliente E2E localizado e seleccionado, autofill) |
| Preencher linha | Descrição / Quantidade / Preço unit. | **APROVADO** |
| Calcular totais | Resumo da fatura | **APROVADO** (Subtotal 2.000,00 Kz; IVA 14% 280,00 Kz; Total 2.280,00 Kz) |
| Emitir fatura | botão "Emitir factura" | **BLOQUEADO/NÃO CONFIRMADO** (ver secção 4) |

### D. Persistência e integridade

| Registo | Tabela BD (Preview) | Estado | Tenant |
|---|---|---|---|
| Cliente UI criado | `Customer` | **Persistido** (id + nome + NIF) | `e2e00000-...0001` (correcto) |
| Fatura emitida | `Invoice` | **Não criada** (0 registos) | — |
| Rascunho de fatura | `InvoiceDraft` | **Não criado** (0 registos) | — |

### E. Isolamento

Todos os registos criados (Clientes via UI e via API anterior) têm `tenantId=e2e00000-0000-0000-0000-000000000001`. Consultas não apresentam dados de outros tenants. Nenhum teste destrutivo ou acesso indevido a dados reais.

## 3. Bloqueio encontrado — emissão de fatura

O clique em **"Emitir factura"** iniciou um fluxo ("A gerar PDF…" apresentado) e a página permaneceu em `/invoices/new`, mas:

- Nenhum registo em `Invoice` (count = 0).
- Nenhum registo em `InvoiceDraft` (count = 0).
- Não houve redirecção para fatura emitida nem número de fatura gerado.

**Não forcei** a emissão nem alterei estados legais/configurações para ultrapassá-lo (conforme regras). A causa exata (ex.: validação de campo, fluxo que exige rascunho prévio, ou falha silenciosa da ação de servidor) não foi aprofundada pois isso implicaria alterar código ou contornar regras de negócio, o que está fora do escopo desta fase de validação.

## 4. Conclusão

| Critério de aceitação | Estado |
|---|---|
| Login e sessão funcionam | **APROVADO** |
| Listagem de clientes carrega | **APROVADO** |
| Criação de clientes pela interface funciona | **APROVADO** |
| Cliente criado aparece na listagem | **APROVADO** |
| Cliente localizável e seleccionável na fatura | **APROVADO** |
| Cálculos e validações (IVA 14%, totais) funcionam | **APROVADO** |
| Emissão de fatura persiste correctamente | **NÃO CONFIRMADA** (bloqueio registado) |
| Isolamento por tenant confirmado | **APROVADO** |
| Production intacta | **APROVADO** |

**Conclusão: APROVADA COM BLOQUEIOS.**

O fluxo comercial funciona até à etapa de emissão: autenticação, sessão, tenant, criação de clientes (UI + persistência), listagem, selecção de cliente na fatura e cálculos (IVA/totais) estão validados. A emissão da fatura não resultou num registo persistido (`Invoice`/`InvoiceDraft` vazios); foi registado como bloqueio e não foi forçado, cumprindo as regras de não contornar regras de negócio.

Relatório: `FASE-6.2.14.22-RELATORIO.md`.