# FASE 6.2.14.23 — DIAGNÓSTICO DA FALHA NA EMISSÃO DE FACTURAS

**Data:** 2026-12-03
**Projecto:** Machine Facturas
**Repositório:** Dzumbuca/facturacao-angola
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Deployment Preview:** `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`
**Supabase Preview:** `wzeidypqpcjicwndyvxi`
**Operação:** exclusivamente investigação (estática + logs). Sem alterar código, variáveis, Production, nem criar facturas. Sem commits.

## 1. Estado inicial do Git

| Item | Valor |
|---|---|
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Staged | vazio |
| Working tree | 468 ficheiros não rastreados (preservados) |

## 2. Ficheiros e funções envolvidos (fluxo de emissão)

| Passo | Ficheiro | Função / Linha | Papel |
|---|---|---|---|
| 1 | `src/app/(dashboard)/invoices/new/invoice-form.tsx` | `handleGeneratePDF` (L:161) | Handler cliente do botão «Emitir factura». Chama `POST /api/invoices/generate-pdf`. |
| 2 | `src/app/api/invoices/generate-pdf/route.ts` | `POST` (L:9) | Route server-side. Autentica, verifica quota, valida, emite. |
| 3 | `src/lib/tenant-api-access.ts` | `getTenantWriteAccess()` (L:11) | Autenticação/autorização do tenant. |
| 4 | `src/lib/invoice-quota.ts` | `getInvoiceQuota` / `quotaBlocked` (L:15-18) | Limite mensal (Grátis: 15/mês). |
| 5 | `src/lib/agent-service.ts` | `validateInvoiceWithAgent` (L:21) | → `validateInvoiceRequest` em `invoice-validation.ts`. |
| 6 | `src/lib/invoice-validation.ts` | `validateInvoiceRequest` (L:17) | Regras locais: nome, NIF, linhas, desconto, total. |
| 7 | `src/lib/nif.ts` | `isValidNif` (L:4) | Formato NIF: `^\d{10}$` OU `^\d{9}[A-Z]{2}\d{3}$`. |
| 8 | `src/lib/invoice-service.ts` | `issueInvoice` / `issueInvoiceOnce` (L:24/53) | Cria `Invoice` + PDF (só alcançado se a validação passar). |
| 9 | `src/lib/pdf-generator.ts` | `generateInvoicePDF` (L:29) | Geração do PDF (chamada dentro de `beforePersist`, ANTES de `invoice.create`). |

**Sequência de execução (route generate-pdf):**
1. `getTenantWriteAccess()` → autentica.
2. `getInvoiceQuota()` → quota (Grátis: 0/15, não bloqueada).
3. `req.json()` → lê payload.
4. `validateInvoiceWithAgent(data)` → **se inválido → retorna 400 «Fatura inválida» (retorno normal, sem `console.error`).**
5. `issueInvoice(...)` → cria `Invoice` (apenas se a validação passar).
6. Devolve buffer PDF com cabeçalhos `X-Invoice-Id` / `X-Invoice-Number`.

## 3. Evidências recolhidas no Preview

| Evidência | Valor |
|---|---|
| `POST /api/invoices/generate-pdf` chamado | Confirmado nos logs de runtime (10:49:30, 10:50:41) |
| Linhas de erro nível `error` nos logs | **NENHUMA** (nenhum `console.error` capturado) |
| Registo em `Invoice` (tenant E2E) | 0 |
| Registo em `InvoiceDraft` (tenant E2E) | 0 |
| Quota do tenant | 0/15 (não bloqueada) |
| Autenticação/sessão | Funcionando (login OK, sessão JWT, tenant correto) |
| NIF do cliente de teste usado | `004464071LA` (11 carateres) |

**Observação-chave:** A ausência de qualquer linha de erro nível `error` nos logs, combinada com a ausência de registos em `Invoice`/`InvoiceDraft`, indica que a falha **não é uma excepção lançada** (que geraria `console.error('Erro ao emitir fatura: …')` na L:50 da route). Trata-se de um **retorno normal (HTTP 400)** da validação, que não gera log de erro.

## 4. Erro exacto identificado

**Causa raiz:** Validação de formato do NIF do adquirente falha em `validateInvoiceRequest` (`src/lib/invoice-validation.ts`), impedindo que o pedido chegue a `issueInvoice`.

`isValidNif` (`src/lib/nif.ts`, L:4) aceita apenas:
- `^\d{10}$` (10 dígitos), OU
- `^\d{9}[A-Z]{2}\d{3}$` (9 dígitos + 2 letras maiúsculas + 3 dígitos = 14 carateres)

O NIF usado nos testes (`004464071LA`) tem **11 carateres** (9 dígitos + 2 letras, falta os 3 dígitos finais) → **não corresponde a nenhum padrão** → `isValidNif` = `false`.

Consequência na route (`src/app/api/invoices/generate-pdf/route.ts`, L:21-24):
```ts
const compliance = await validateInvoiceWithAgent(data);
if (!compliance.isValid) {
  return NextResponse.json({ error: 'Fatura inválida', warnings: compliance.warnings }, { status: 400 });
}
```
→ Retorno HTTP 400 `{error: 'Fatura inválida', warnings: ['O NIF do adquirente tem formato inválido.']}`.
→ O cliente exibe (via `getInvoiceApiErrorMessage`, `invoice-api-error.ts`): «Fatura inválida O NIF do adquirente tem formato inválido.»
→ `issueInvoice` **nunca é invocado** → nenhum `Invoice`/`InvoiceDraft` criado.
→ Nenhum `console.error` (retorno normal, não excepção) → explica a ausência de logs de erro.

## 5. Ponto exacto onde a execução é interrompida

`src/app/api/invoices/generate-pdf/route.ts`, **L:22-24** — validação `validateInvoiceWithAgent` retorna `isValid: false` devido ao NIF inválido. A execução **não prossegue** para `issueInvoice` (L:28) nem para qualquer operação de escrita na base de dados.

A mensagem «A gerar PDF…» é apenas o estado cliente `isGenerating=true` (L:163), que passa para `false` no `finally` (L:204) quando a resposta HTTP 400 chega — por isso o utilizador vê o botão voltar ao normal sem que qualquer factura seja gerada.

## 6. Classificação do bloqueio

| Hipótese | Aplicável? | Fundamento |
|---|---|---|
| A. Bloqueio legítimo por regra de negócio | **SIM** | Validação de formato NIF (regras locais AGT) rejeita o NIF antes de qualquer escrita. |
| B. Erro técnico de execução | Não | Nenhuma excepção lançada; nenhum `console.error`; nenhum erro de BD/Prisma. |
| C. Falha de comunicação frontend↔backend | Não | O `POST /api/invoices/generate-pdf` chega ao servidor (log de `info`). |
| D. Falha na geração do PDF | Não | `generateInvoicePDF` nunca é alcançado (fica depois da validação). |
| E. Falha de persistência na BD | Não | `issueInvoice` (e portanto `invoice.create`) nunca é invocado. |
| F. Outro | Não | Causa demonstrada por análise estática + comportamento observado. |

## 7. Impacto para a emissão de facturas

A emissão não funciona quando o NIF do adquirente não segue um dos dois formatos válidos da AGT. Todos os outros passos (autenticação, sessão, tenant, quota, criação de cliente, selecção de cliente na fatura, cálculo de totais/IVA) funcionam correctamente. A falha está restrita à validação de entrada do NIF no momento de emitir.

## 8. Correcção recomendada (não implementada)

A validação de NIF em `src/lib/nif.ts` (L:4) está correta em relação às regras AGT (10 dígitos OU 9+2+3). O problema nos testes foi o uso de um NIF de teste inválido (`004464071LA`, 11 carateres). 

Recomendação: usar um NIF válido nos testes de emissão (ex.: 10 dígitos, ou `NNNNNNNNNAA###` com 14 carateres). Não é necessária alteração de código. Se se pretender aceitar outros formatos de NIF, aí sim haveria alteração de regra de negócio em `src/lib/nif.ts`, mas isso está fora do âmbito deste diagnóstico.

## 9. Confirmação de isolamento da Production

Production completamente intocada:
- Nenhum `--prod`, nenhum deploy para Production.
- Domínio `machinefaturas.shop` não alterado.
- Variáveis de ambiente Production não tocadas.
- Nenhuma migration, `db push`, `db reset` ou escrita destrutiva.
- Nenhum commit/push/merge.
- 468 ficheiros não rastreados preservados.

## 10. Conclusão do diagnóstico

**O ponto de falha foi identificado com evidência suficiente.**

A emissão de facturas falha porque o **NIF do adquirente não cumpre o formato exigido** (`10 dígitos` ou `9 dígitos + 2 letras + 3 dígitos`), fazendo com que `validateInvoiceWithAgent` retorne `isValid: false` e a route devolva HTTP 400 **antes** de `issueInvoice` ser invocado. Como resultado, nenhum registo é criado em `Invoice` ou `InvoiceDraft`, e não há excepção registada nos logs.

Não é um erro técnico de persistência, de base de dados, de geração de PDF ou de comunicação; é um bloqueio legítimo de validação de entrada (regra de negócio AGT).

**Não implementar nenhuma correcção nesta fase.** A próxima decisão sobre alterações de código será tomada após análise deste relatório.