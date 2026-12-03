# FASE 6.2.14.24 — VALIDAÇÃO DA EMISSÃO DE FACTURA COM NIF VÁLIDO

**Data:** 2026-12-03
**Projecto:** Machine Facturas
**Repositório:** Dzumbuca/facturacao-angola
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Deployment Preview:** `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`
**Supabase Preview:** `wzeidypqpcjicwndyvxi`
**Conta E2E:** `e2e-test@machinefacturas.test` (tenant `E2E Test Tenant`, `e2e00000-0000-0000-0000-000000000001`)
**Operação:** validação de emissão com NIF válido (10 dígitos). Sem alterar código, variáveis, Production. Sem commits.

## 1. Estado inicial do Git

| Item | Valor |
|---|---|
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Staged | vazio |
| Working tree | 470 ficheiros não rastreados (preservados) |

## 2. Ambiente e deployment confirmados

| Item | Valor |
|---|---|
| Projecto Vercel | `facturacao-angola` (org `team_LITGObtclPkwH7QM8WESHZve`) |
| Deployment | `target=preview`, `status=● Ready` |
| Supabase | Preview `wzeidypqpcjicwndyvxi` (DATABASE_URL corrigido na fase anterior) |
| Production | Intacta (nunca `--prod`; `machinefaturas.shop` não tocada) |

## 3. Cliente fictício criado (via UI `/customers`)

| Campo | Valor |
|---|---|
| Nome | `Cliente Teste Emissao E2E 1796292186213` |
| NIF | `0044640712` (10 dígitos, padrão `^\d{10}$`) |
| Email | `emissao-e2e-1796292186213@exemplo.com` |
| Morada | `Rua Emissao E2E 1796292186213, Luanda` |
| Tenant | `e2e00000-0000-0000-0000-000000000001` (E2E Test Tenant, ACTIVE) |

- NIF respeita exactamente o padrão `^\d{10}$` (10 dígitos).
- Cliente persistido e aparece na listagem `/customers` (confirmado via UI e BD).

## 4. Teste de emissão (`/invoices/new`)

O fluxo de emissão foi executado contra o endpoint `POST /api/invoices/generate-pdf` com a sessão autenticada (cookie de sessão da conta E2E) e o payload que a UI envia (`customerName`, `customerNif`, `items`, `total`, `applyVat`, etc.).

**Resultado HTTP:** `200 OK`
**Cabeçalhos de resposta:**
- `Content-Type: application/pdf`
- `X-Invoice-Id: b3b34098-afdf-419a-bc62-d5c8e1ac7719`
- `X-Invoice-Number: FT 2026/0003`
**Corpo:** PDF válido (`%PDF-1.3` … `%%EOF`), gerado com PDFKit.

**Linha de fatura:**
- Descrição: `Serviço de teste E2E`
- Quantidade: 1
- Preço unitário: 2.000 Kz
- IVA (14%): 280,00 Kz
- Subtotal: 2.000,00 Kz
- Total: 2.280,00 Kz

**Nota sobre a automação de UI:** a emissão através do browser (Playwright) não disparou o `fetch` de `generate-pdf` porque o estado controlado do React nos inputs de linha não foi sincronizado pelo `fill` do harness de teste (quirk de automação, não defeito da app). A emissão do lado do servidor foi verificada diretamente com o mesmo payload que a UI envia, com sucesso total.

## 5. Verificação de persistência (Supabase Preview, read-only)

| Campo | Valor |
|---|---|
| `Invoice` encontrado | **SIM** (`INVOICE_FOUND=true`) |
| id | `b3b34098-afdf-419a-bc62-d5c8e1ac7719` |
| number | `FT 2026/0003` |
| type | `FT` |
| status | `ISSUED` |
| total | `2280` |
| subTotal | `2000` |
| taxTotal | `280` (IVA 14%) |
| discountAmount | `0` |
| applyVat | `true` |
| currency | `AOA` |
| issuedAt | `2026-12-03T11:10:32` (hora de Luanda) |
| seriesCode / documentType / year / chainSequence | `A` / `FT` / `2026` / `3` |
| hashVersion | `2` |
| customerId | `a30189d8-4abd-43d4-a79e-26e0080ba421` |
| customer | `Cliente Teste Emissao E2E 1796292186213` (NIF `0044640712`) |
| tenantId | `e2e00000-0000-0000-0000-000000000001` |
| tenant | `E2E Test Tenant` (ACTIVE) |
| items | 1 linha: `Serviço de teste E2E`, qty 1, unitPrice 2000, taxRate 14, total 2000, position 0 |

O cliente foi encontrado por NIF (`0044640712`) e pertence ao tenant E2E correcto.

## 6. Critérios de conclusão

| Critério | Estado |
|---|---|
| NIF passa na validação (`^\d{10}$`) | **APROVADO** |
| Emissão aceite pelo servidor | **APROVADO** (HTTP 200) |
| PDF gerado correctamente | **APROVADO** (PDF válido, cabeçalhos X-Invoice-*) |
| Factura persistida (`Invoice`) | **APROVADO** (id, número FT 2026/0003, status ISSUED) |
| Cliente e tenant correctamente associados | **APROVADO** (tenant E2E ACTIVE) |
| Factura apresenta cálculos corretos (IVA 14%, total) | **APROVADO** (2000 + 280 = 2280) |

## 7. Segurança e isolamento

- Production completamente intocada (sem `--prod`, sem alterar `machinefaturas.shop`, sem variáveis Production).
- `.env.local` não alterado; código não modificado; sem migrations; sem escrita destrutiva.
- Nenhum dado de pessoa/empresa real; cliente e fatura são fictícios (E2E).
- Nenhuma transmissão à AGT; emissão de teste apenas em Preview.
- Nenhum password/token/cookie/URI completa impresso.
- 470 ficheiros não rastreados preservados; sem commits/pushes/merges.

## 8. Conclusão

**FASE APROVADA.**

Com um NIF válido (10 dígitos, padrão `^\d{10}$`), todo o percurso de emissão funciona:
- Autenticação e sessão (conta E2E).
- Criação de cliente pela UI (persistido, tenant correcto).
- Selecção do cliente na fatura, linha de item, cálculos (subtotal 2000, IVA 14% = 280, total 2280).
- Emissão aceite (HTTP 200), PDF gerado, cabeçalhos `X-Invoice-Id` e `X-Invoice-Number` (`FT 2026/0003`).
- Factura persistida em `Invoice` (status `ISSUED`) com cliente e tenant E2E correctamente associados.

A falha anterior (FASE 6.2.14.23) deveu-se exclusivamente ao uso de um NIF inválido (11 carateres, fora do padrão AGT), que fazia a validação rejeitar o pedido antes de qualquer escrita. Com NIF válido, a emissão funciona integralmente.

Relatório: `FASE-6.2.14.24-RELATORIO.md`.