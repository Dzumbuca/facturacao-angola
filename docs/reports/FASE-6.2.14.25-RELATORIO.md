# FASE 6.2.14.25 — VALIDAÇÃO REAL DA EMISSÃO PELA INTERFACE

**Data:** 2026-12-03
**Projecto:** Machine Facturas
**Repositório:** Dzumbuca/facturacao-angola
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Deployment Preview:** `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`
**Supabase Preview:** `wzeidypqpcjicwndyvxi`
**Conta E2E:** `e2e-test@machinefacturas.test` (tenant `E2E Test Tenant`, `e2e00000-0000-0000-0000-000000000001`)
**Operação:** validação real de emissão pela interface React (Playwright), uma única submissão. Sem alterar código, variáveis, Production. Sem commits.

## 1. Estado inicial do Git

| Item | Valor |
|---|---|
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Staged | vazio |
| Working tree | 471 ficheiros não rastreados (preservados) |

## 2. Preparação e ambiente

| Confirmação | Estado |
|---|---|
| Deployment Preview | `target=preview`, `status=● Ready` (confirmado via `vercel inspect`) |
| Projecto Vercel | `facturacao-angola` (org `team_LITGObtclPkwH7QM8WESHZve`) |
| Supabase Preview | `wzeidypqpcjicwndyvxi` (DATABASE_URL corrigido na fase anterior) |
| Sessão E2E | Funcional (login com `e2e-test@machinefacturas.test`) |
| Fatura `FT 2026/0003` existente | Confirmada (ISSUED, total 2280) |
| Cliente E2E disponível | `Cliente Teste Emissao E2E 1796292186213` (NIF `0044640712`, 10 dígitos) |
| Production | Intacta (nunca `--prod`; `machinefaturas.shop` não tocada) |

**Faturas existentes antes do teste (tenant E2E):** FT 2026/0001, FT 2026/0002, FT 2026/0003 (todas ISSUED, total 2280). Adicionalmente existia FT 2026/0004 (total 250800), registo de teste de uma execução anterior de automação com valores incorretos (qty=11, rate=20000) — não eliminado, conforme regras.

## 3. Sequência real de interacções (interface)

Todas as interacções foram efectuadas via browser real (Playwright), sem `fetch` direto, sem execução de JavaScript para alterar estados, sem manipulação artificial do formulário.

| Passo | Interacção | Resultado |
|---|---|---|
| 1 | Aceder a `/login` | Carregou a página de login |
| 2 | Digitar email `e2e-test@machinefacturas.test` | Campo preenchido |
| 3 | Digitar password | Campo preenchido (não revelado) |
| 4 | Clicar botão submeter | Redirect 302 para `/inicio` |
| 5 | Aceder a `/invoices/new` | Página de emissão carregada (quota 0/15) |
| 6 | Clicar campo Adquirente (Nome) | Foco no campo |
| 7 | Digitar `Cliente Teste Emissao E2E 1796292186213` | Texto preenchido, autocomplete apresentou opção |
| 8 | Clicar opção do cliente no dropdown | Cliente seleccionado; NIF auto-preenchido `0044640712` |
| 9 | Digitar descrição `Serviço de teste E2E` | Campo preenchido |
| 10 | Digitar quantidade `1` | Campo preenchido |
| 11 | Digitar preço unitário `2000` | Campo preenchido |
| 12 | Confirmar totais | Subtotal 2.000,00; IVA 14% 280,00; Total 2.280,00 Kz |
| 13 | Clicar **uma única vez** em «Emitir factura» | Submissão efectuada |
| 14 | Acompanhar resposta | Download do PDF iniciado; banner de sucesso apresentado |

## 4. Pedido HTTP originado pela interface

O botão «Emitir factura» disparou `POST /api/invoices/generate-pdf` com o payload do formulário (customerName, customerNif, items, total, applyVat, etc.) e o cookie de sessão da conta E2E.

**Resposta do servidor:**
- HTTP status: **200 OK**
- `Content-Type: application/pdf`
- `X-Invoice-Id: 6802b827-0ee1-41f9-aa4b-a7b5911e3542`
- `X-Invoice-Number: FT 2026/0005`
- `Content-Disposition: attachment; filename="fatura_selada_e36df49f.pdf"`
- Corpo: PDF válido (12114 bytes, `%PDF-1.3` … `%%EOF`)
- Erros no browser (console): **nenhum**
- Estado do botão: activado durante a geração, reabilitado após conclusão (fluxo `isGenerating` normal)
- Banner de sucesso: apresentado («Factura … emitida e assinada digitalmente!»)

## 5. Resultado da emissão

| Item | Valor |
|---|---|
| Emissão aceite | **SIM** (HTTP 200) |
| PDF gerado | **SIM** (download iniciado, `fatura.pdf`) |
| Número documental | `FT 2026/0005` |
| Identificador | `6802b827-0ee1-41f9-aa4b-a7b5911e3542` |
| Banner de sucesso UI | **APRESENTADO** |
| Erros de browser | **Nenhum** |

## 6. Verificação de persistência (Supabase Preview, read-only)

| Campo | Valor |
|---|---|
| `Invoice` encontrada | **SIM** |
| id | `6802b827-0ee1-41f9-aa4b-a7b5911e3542` |
| number | `FT 2026/0005` |
| type | `FT` |
| status | `ISSUED` |
| total | `2280` |
| subTotal | `2000` |
| taxTotal | `280` (IVA 14%) |
| discountAmount | `0` |
| applyVat | `true` |
| currency | `AOA` |
| issuedAt | `2026-12-03T11:35:14` (hora de Luanda) |
| seriesCode / documentType / year / chainSequence | `A` / `FT` / `2026` / `5` |
| customerId | `a30189d8-4abd-43d4-a79e-26e0080ba421` |
| customer | `Cliente Teste Emissao E2E 1796292186213` (NIF `0044640712`) |
| tenantId | `e2e00000-0000-0000-0000-000000000001` |
| tenant | `E2E Test Tenant` (ACTIVE) |
| items | 1 linha: `Serviço de teste E2E`, qty 1, unitPrice 2000, taxRate 14, total 2000, position 0 |

A fatura é consultável na interface e aparece na listagem de faturas do tenant E2E.

## 7. Resultado da apresentação/download do PDF

O download do PDF foi iniciado automaticamente pelo navegador (`download` evento do Playwright) com nome sugerido `fatura.pdf`. O conteúdo é um PDF válido gerado por PDFKit. O banner de sucesso na interface confirma a emissão e oferece opções de partilha/abertura da fatura.

## 8. Eventuais erros

Nenhum erro encontrado:
- Sem erros de consola (console errors = [])
- Sem erro de validação (banner de alerta vazio)
- Sem erro de rede
- Sem erro de permissão ou quota (0/15, não bloqueada)
- Sem erro de Prisma/BD

## 9. Confirmação de isolamento da Production

- Production completamente intocada (sem `--prod`, sem alterar `machinefaturas.shop`, sem variáveis Production).
- `.env.local` não alterado; código não modificado; sem migrations; sem escrita destrutiva.
- Nenhum dado de pessoa/empresa real; cliente e fatura são fictícios (E2E).
- Nenhuma transmissão à AGT; emissão de teste apenas em Preview.
- Nenhum password/token/cookie/URI completa impresso.
- 471 ficheiros não rastreados preservados; sem commits/pushes/merges.
- Apenas **uma** submissão efectuada (FT 2026/0005); nenhuma repetição.

## 10. Conclusão

**FASE APROVADA.**

A validação real pela interface confirmou todo o percurso de emissão:
- Autenticação e sessão E2E funcionam.
- Criação de cliente pela UI (persistido, tenant correcto).
- Selecção do cliente na fatura com preenchimento automático de NIF.
- Linha de item, cálculos correctos (subtotal 2000, IVA 14% = 280, total 2280).
- Clique único em «Emitir factura» → `POST /api/invoices/generate-pdf` → HTTP 200 → PDF gerado e descarregado.
- Factura persistida em `Invoice` (status `ISSUED`, número `FT 2026/0005`) com cliente e tenant E2E correctamente associados.
- Sem erros de consola, rede, validação ou persistência.

A falha anterior (FASE 6.2.14.23) foi exclusivamente causada por um **NIF inválido** (11 carateres, fora do padrão AGT). Com NIF válido (10 dígitos), a emissão pela interface funciona integralmente, do frontend à persistência na base de dados.

Relatório: `FASE-6.2.14.25-RELATORIO.md`.