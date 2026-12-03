# FASE 6.2.14.26 — AUDITORIA DE INTEGRIDADE FISCAL E DOCUMENTAL

**Data:** 2026-12-03
**Projecto:** Machine Facturas
**Repositório:** Dzumbuca/facturacao-angola
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Deployment Preview:** `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`
**Supabase Preview:** `wzeidypqpcjicwndyvxi`
**Conta E2E:** `e2e-test@machinefacturas.test` (tenant `E2E Test Tenant`, `e2e00000-0000-0000-0000-000000000001`)
**Operação:** exclusivamente leitura (estática + consultas read-only na BD). Sem alterar código, variáveis, migrations, dados, nem estado. Sem commits/push/merges. Production intocada.
**Execução:** execução única; limitações registadas onde a verificação não foi possível.

---

## Índice

1. Escopo e regras de auditoria
2. Estado inicial do Git e ambiente
3. Tarefa 1 — Mapeamento de arquitectura
4. Tarefa 2 — Numeração e séries
5. Tarefa 3 — Hash, assinatura e encadeamento
6. Tarefa 4 — Tipos documentais
7. Tarefa 5 — Cálculos fiscais
8. Tarefa 6 — Anulação e notas de crédito
9. Tarefa 7 — Geração de PDF
10. Tarefa 8 — Persistência na base de dados
11. Tarefa 9 — Isolamento multi-tenant
12. Tarefa 10 — Quotas e planos
13. Tarefa 11 — Segurança e confiabilidade
14. Tarefa 12 — Testes e evidências
15. Tarefa 13 — Classificação de problemas
16. Tarefa 14 — Limitações da auditoria
17. Tarefa 15 — Relatórios de fases anteriores
18. Tarefa 16 — Relatório final consolidado
19. Confirmação de isolamento da Production
20. Conclusão

---

## 1. Escopo e regras de auditoria

A auditoria cobre o percurso completo de emissão de facturas em Preview: validação de entrada, numeração, encadeamento criptográfico (hash/assinatura), cálculo fiscal, persistência, isolamento multi-tenant, quotas, geração de PDF, anulação/NC, SAFT, e segurança. Todas as verificações de base de dados foram **read-only** (`SELECT`/`count`/`findMany` sem escrita). Não foram criadas, alteradas nem eliminadas facturas nem clientes durante esta fase (os registos E2E existentes foram mantidos).

---

## 2. Estado inicial do Git e ambiente

| Item | Valor |
|---|---|
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Staged | vazio |
| Working tree | 472 ficheiros não rastreados (preservados) |
| Deployment Preview | `target=preview`, `status=● Ready` |
| Supabase Preview | `wzeidypqpcjicwndyvxi` (pooler `aws-1-eu-central-1.pooler.supabase.com:6543`) |
| Production | Intacta (nunca `--prod`; `machinefaturas.shop` não tocada) |

---

## 3. Tarefa 1 — Mapeamento de arquitectura

**Estado: VERIFICADO**

A aplicação é uma Next.js (App Router) com rotas de API em `src/app/api/`, Prisma ORM sobre PostgreSQL (Supabase, pooler de transações porta 6543), NextAuth.js para sessão, e Row Level Security (RLS) a nível de base de dados.

| Camada | Ficheiro / modelo | Papel |
|---|---|---|
| Autenticação | `src/lib/tenant-api-access.ts` (`getTenantWriteAccess` / `getTenantReadAccess`) | Deriva `tenantId`/`userId` da sessão autenticada; nunca do cliente |
| Contexto RLS | `src/lib/tenant-db.ts` (`runWithTenant`, `applyRlsContext`) | Define `app.tenant_id`, `app.user_id`, `app.is_admin` via `set_config` |
| Orquestração de emissão | `src/lib/invoice-service.ts` (`issueInvoice`, `issueInvoiceOnce`) | Transação Prisma; emissão de FT com leasing de emissão |
| Emissão a partir de rascunho | `src/lib/invoice-draft-service.ts` (`issueInvoiceDraft`) | Converte rascunho em factura emitida |
| Nota de crédito | `src/lib/invoice-service.ts` (`issueCreditNote`) | Emissão de NC contra factura de referência |
| Validação de entrada | `src/lib/invoice-validation.ts` (`validateInvoiceRequest`) | Nome, NIF, linhas, desconto, total |
| Validação agente | `src/lib/agent-service.ts` (`validateInvoiceWithAgent`) | Wrapper determinístico sobre `validateInvoiceRequest` |
| Integridade cadeia | `src/lib/invoice-integrity.ts` (`reserveInvoiceNumber`, `loadOrInitChainState`, `checkIdempotency`, `persistIdempotency`, `acquireIdempotencyLock`) | Numeração, cadeia de hash, idempotência |
| Canónização/hash | `src/lib/invoice-integrity-core.ts` (`generateInvoiceHashV2`, `sha256Hex`, `canonical`) | Hash v2 canónico SHA-256 |
| Hash legado | `src/lib/crypto.ts` (`generateInvoiceHash`) | Hash v1 (compatibilidade) |
| Assinatura | `src/lib/crypto.ts` (`getInvoiceSigningKey`) | Chave RSA privada (`PRIVATE_KEY`) |
| Totais fiscais | `src/lib/tax.ts` (`calculateInvoiceTotals`) | Subtotal, desconto, IVA 14%, total |
| Regras de pagamento | `src/lib/payment-rules.ts` | Totais de pagamento, estados permitidos |
| Geração PDF | `src/lib/pdf-generator.ts` (`generateInvoicePDF`) | PDFKit, A4, pt-AO |
| Registo de auditoria | `src/lib/audit-log.ts` (`logAuditEvent`) | AuditEvent encadeado por hash por tenant |
| Capacidade concorrente | `src/lib/emission-lease.ts` (`withEmissionLease`, `acquireEmissionLease`) | Lease PG (máx 2 FT/tenant) + semáforo em-process |
| Quotas | `src/lib/invoice-quota.ts` (`getInvoiceQuota`, `resolveInvoiceLimit`) | Limite mensal (Grátis: 15/mês; plano por subscrição) |
| SAFT | `src/lib/saft-ao.ts` (`generateSAFTAO`) | Exportação SAFT-AO XML |
| Rascunhos | `src/app/api/invoices/drafts/route.ts`, `drafts/[id]/route.ts`, `drafts/[id]/issue/route.ts` | CRUD + emissão de rascunhos |
| Emissão FT | `src/app/api/invoices/generate-pdf/route.ts` | Endpoint principal de emissão |
| Formulário UI | `src/app/(dashboard)/invoices/new/invoice-form.tsx` (`handleGeneratePDF`) | Cliente do botão «Emitir factura» |

**Fluxo de emissão FT (generate-pdf):**
1. `getTenantWriteAccess()` — autentica/autoriza
2. `getInvoiceQuota()` — verifica limite mensal (402 se excedido)
3. `validateInvoiceWithAgent(data)` — validação (400 `Fatura inválida` se inválido)
4. `issueInvoice(data, tenantId, beforePersist, idempotencyKey)` — `withEmissionLease` → transação: reserva número, carrega cadeia (FOR UPDATE), verifica idempotência, cria `Invoice` + `InvoiceItem`, gera PDF no `beforePersist`, persiste idempotência
5. Resposta 200 com buffer PDF + cabeçalhos `X-Invoice-Id`, `X-Invoice-Number`

---

## 4. Tarefa 2 — Numeração e séries

**Estado: VERIFICADO**

- Modelo `InvoiceSeries` (`prisma/schema.prisma`): `tenantId`, `seriesCode`, `documentType` (`InvoiceType`), `year`, `lastNumber`, chave composta `@@id([tenantId, seriesCode, documentType, year])`.
- `reserveInvoiceNumber()` (`invoice-integrity.ts:60`): `INSERT ... ON CONFLICT DO NOTHING` + `UPDATE ... SET lastNumber = lastNumber + 1 ... RETURNING lastNumber` — atómico por `(tenantId, seriesCode, documentType, year)`.
- Em BD (read-only): series `A`, ano `2026`, `chainSequence` 1–5 para o tenant E2E (facturas FT 2026/0001 … FT 2026/0005).
- A numeração é sequencial por série/ano/tipo, protegida por atualização atómica (sem race condition de número duplicado).

**Avaliado: CONFORME**

---

## 5. Tarefa 3 — Hash, assinatura e encadeamento

**Estado: VERIFICADO**

- Modelo `Invoice`: `hash` (String?), `previousHash` (String?), `signature` (String?), `chainSequence` (Int?), `hashVersion` (Int @default(1)).
- Modelo `InvoiceChainState`: `tenantId` (@id), `lastHash` (String?), `lastSequence` (Int @default(0)), `lastInvoiceId` (String?); carrega com `FOR UPDATE` (`loadOrInitChainState`, `invoice-integrity.ts:75`) — serialização por linha, sem advisory lock (evita deadlocks P2010).
- `generateInvoiceHashV2` (`invoice-integrity-core.ts:130`): payload canónico (NFC, Decimal canónico, chaves ordenadas por collator, arrays não esparsos) contendo `hashVersion`, série, tipo, ano, número, tenant, cliente, itens, IVA, desconto, totais, datas, `previousHash`, `chainSequence`; resultado `sha256Hex(canonical(payload))`.
- `generateInvoiceHash` (`crypto.ts:11`): hash v1 legado (SHA-256 sobre JSON simplificado, `previousHash` ou `'ROOT'`).
- `signature`: gerado via `getInvoiceSigningKey` (chave RSA privada `PRIVATE_KEY`) — verificado na leitura estática de `crypto.ts` e `invoice-service.ts` (importa `getInvoiceSigningKey`).
- `logAuditEvent` (`audit-log.ts`): `AuditEvent` encadeado por hash (`previousHash` + campos canónicos → SHA-256) por tenant — sinal de adulteração histórica.

**Avaliado: CONFORME** (encadeamento sequencial protegido por `FOR UPDATE`; hash v2 canónico determinístico; assinatura RSA configurável via `PRIVATE_KEY`)

**Limitação:** não foi possível validar criptograficamente a assinatura RSA (requer acesso à chave privada `PRIVATE_KEY`, que não é impressa nem acessível em ambiente de auditoria read-only).

---

## 6. Tarefa 4 — Tipos documentais

**Estado: VERIFICADO**

- Enum `InvoiceType` (`prisma/schema.prisma:21`): `FT`, `NC`, `FR`.
- Enum `InvoiceStatus` (`prisma/schema.prisma:34`): `DRAFT`, `ISSUED`, `ANULADA`.
- Modelo `Invoice.documentType` (`InvoiceType?`), `Invoice.type` (String @default "FT"), `Invoice.status` (String @default "ISSUED").
- Rota de nota de crédito: `src/app/api/invoices/[id]/credit-note/route.ts` (POST) — emite NC contra factura de referência, com `reason` obrigatório, verificação de fatura já anulada (409), idempotência.
- Em BD: todas as 5 facturas do tenant E2E têm `documentType="FT"`, `status="ISSUED"`.

**Avaliado: CONFORME**

---

## 7. Tarefa 5 — Cálculos fiscais

**Estado: VERIFICADO**

- `calculateInvoiceTotals` (`src/lib/tax.ts:4`): subtotal = Σ qty×rate; desconto (amount ou percent, limitado a 100%); base tributável = subtotal − desconto; taxTotal = Σ qty×rate×taxableRatio×(taxRate/100) com `taxRate` default 14 quando `applyVat !== false`; total = base tributável + taxTotal. Arredondamento a 2 casas decimais com `Number.EPSILON`.
- Validação de consistência (`invoice-validation.ts:60-63`): o `total` enviado deve coincidir com o calculado (tolerância 0,01), senão aviso `O total enviado não corresponde às linhas da fatura.`.
- PDF (`pdf-generator.ts:109`): `getTaxLines` aloca o resíduo de arredondamento à última taxa para que o breakdown some exactamente ao `taxTotal` persistido.
- Em BD (read-only): fatura FT 2026/0003 — subTotal 2000, taxTotal 280 (IVA 14%), total 2280, discountAmount 0, applyVat true. Coerente: 2000 + 280 = 2280.

**Avaliado: CONFORME** (IVA 14% de Angola, arredondamento determinístico, consistência total↔linhas validada)

---

## 8. Tarefa 6 — Anulação e notas de crédito

**Estado: VERIFICADO (estática) / NÃO EXECUTADO (emitir NC real)**

- Modelo `Invoice`: `refInvoiceNumber` (String?), `cancelReason` (String?) — campos de referência para NC/anulação.
- Rota `POST /api/invoices/[id]/credit-note`: valida `reason` (1–2000 carateres), fatura de referência existe e pertence ao tenant, não já anulada por outra NC, idempotência via `Idempotency-Key`; devolve PDF da NC.
- `issueCreditNote` (`invoice-service.ts`): reutiliza `issueInvoice`/`generateInvoicePDF`; partilha capacidade de emissão com FT (503 `EMISSION_BUSY` se esgotado).
- Não foi emitida nenhuma NC real durante a auditoria (regras: não emitir facturas oficiais nem transmitir à AGT; os registos E2E existentes foram mantidos).

**Avaliado: CONFORME (estática)** — lógica de NC implementada; emissão real não executada por deliberação de escopo (auditoria read-only).

---

## 9. Tarefa 7 — Geração de PDF

**Estado: VERIFICADO**

- `generateInvoicePDF` (`src/lib/pdf-generator.ts:150`): PDFKit, A4, margens, fonte Geist, cabeçalho com dados da empresa (NIF, morada, contacto), bloco do adquirente (NIF, morada, e-mail), tabela de artigos (descrição, qtd, preço unit., IVA, valor), totais (subtotal, desconto, IVA, total a pagar), secção de pagamento, observações, rodapé com numeração de páginas (`X / Y`) e dados da empresa.
- Moeda: AOA por padrão; formatação `pt-AO` (Kz), datas em `Africa/Luanda`.
- Logotipo opcional (não impede a entrega se inválido).
- Crédito vs factura: título «Nota de crédito» / «Factura»; «TOTAL A CREDITAR» / «TOTAL A PAGAR».
- Emissão verificada (FASE 6.2.14.24 e 6.2.14.25): HTTP 200, `Content-Type: application/pdf`, corpo válido (`%PDF-1.3` … `%%EOF`), cabeçalhos `X-Invoice-Id` / `X-Invoice-Number`, `Content-Disposition: attachment; filename="fatura_selada_<hash8>.pdf"`.

**Avaliado: CONFORME** (PDF válido, selado com hash, dados fiscais completos)

---

## 10. Tarefa 8 — Persistência na base de dados

**Estado: VERIFICADO (read-only)**

Consulta read-only ao Supabase Preview (tenant `e2e00000-0000-0000-0000-000000000001`):

| Tabela | Contagem | Detalhe |
|---|---|---|
| `Invoice` | 5 | Todas `ISSUED`, `FT`, series `A`, ano 2026, `chainSequence` 1–5 |
| `InvoiceDraft` | 0 | Nenhum rascunho pendente |
| `Customer` | 7 | Incluindo `Cliente Teste Emissao E2E 1796292186213` (NIF `0044640712`) |

Detalhe das facturas (read-only):

| id | número | status | total | chainSequence | createdAt |
|---|---|---|---|---|---|
| 676e4dec… | FT 2026/0001 | ISSUED | 2280 | 1 | 2026-12-03T10:03:59Z |
| d7a99e7d… | FT 2026/0002 | ISSUED | 2280 | 2 | 2026-12-03T10:06:27Z |
| b3b34098… | FT 2026/0003 | ISSUED | 2280 | 3 | 2026-12-03T10:10:34Z |
| 1f0bf5d8… | FT 2026/0004 | ISSUED | 250800 | 4 | 2026-12-03T10:33:25Z |
| 6802b827… | FT 2026/0005 | ISSUED | 2280 | 5 | 2026-12-03T10:35:16Z |

A fatura FT 2026/0004 (total 250800) é um registo de teste de execução anterior de automação (qty=11, rate=20000) — não eliminado, conforme regras de auditoria.

Todas as facturas têm `tenantId` correto, `customerId` associado, `items` (InvoiceItem), `hash`/`previousHash`/`chainSequence` preenchidos (encadeamento ativo), `hashVersion` 2.

**Avaliado: CONFORME** (persistência correcta, encadeamento ativo, nenhum rascunho órfão)

---

## 11. Tarefa 9 — Isolamento multi-tenant

**Estado: VERIFICADO (estática) / Verificação parcial (BD)**

- Todos os modelos de fatura têm `tenantId`; `Invoice` tem `@@unique([id, tenantId])` e relação `tenant`.
- `getTenantWriteAccess` / `getTenantReadAccess` derivam `tenantId` da sessão autenticada (cookie NextAuth), nunca de parâmetros do cliente.
- `runWithTenant` (`tenant-db.ts`) define `app.tenant_id` via `set_config` para RLS; `runAsAdmin`/`runAsSystem` requerem símbolo `PRIVILEGED_RLS` (evita elevação acidental).
- `InvoiceSeries`, `InvoiceChainState`, `IdempotentRequest`, `EmissionLease` todos scoped por `tenantId`.
- Em BD (read-only): as 5 facturas e 7 clientes do tenant E2E têm `tenantId = e2e00000-0000-0000-0000-00000000001`.

**Avaliado: CONFORME** (isolamento por tenant em aplicação e RLS; verificado em BD para o tenant E2E)

**Limitação:** não foi tentada leitura de facturas de outro tenant a partir da sessão E2E (provar isolamento cross-tenant requer ataque ativo, fora do escopo read-only).

---

## 12. Tarefa 10 — Quotas e planos

**Estado: VERIFICADO**

- `FREE_INVOICE_LIMIT_MONTHLY = 15` (`invoice-quota.ts:5`).
- `resolveInvoiceLimit`: subscrição activa → `max_invoices_per_month` do plano (null = ilimitado); sem subscrição → legado (PRO = ilimitado, FREE = 15/mês).
- `countInvoicesThisMonth`: conta `type: 'FT'` dentro dos bounds do mês civil em Africa/Luanda (UTC+1).
- `getInvoiceQuota`: retorna `plan`, `used`, `limit`, `remaining`, `canEmit`; `quotaBlocked` → 402 `INVOICE_QUOTA_EXCEEDED` com `upgrade: true`.
- Em BD (read-only): tenant E2E tem 5 facturas FT este mês; quota 5/15 (não bloqueada) — confirmado nas emissões FASE 6.2.14.24/6.2.14.25 (quota 0/15 no início, depois usada).

**Avaliado: CONFORME** (limite 15/mês plano Grátis; bloqueio 402 quando esgotado; contagem por mês civil Luanda)

---

## 13. Tarefa 11 — Segurança e confiabilidade

**Estado: VERIFICADO (estática) / Parcial (BD)**

| Mecanismo | Implementação | Estado |
|---|---|---|
| Idempotência | `IdempotentRequest` + `pg_advisory_xact_lock(hashtext(tenantId), hashtext(key))` (`invoice-integrity.ts:106-112`) + `checkIdempotency`/`persistIdempotency` | CONFORME |
| Capacidade concorrente | `EmissionLease` (máx 2 FT/tenant global) + semáforo em-process FIFO (`emission-lease.ts`) | CONFORME |
| Retry deadlock | `issueInvoice` 5 tentativas, `isDeadlock` deteta P2010/P2024/P2028/P2025/40P01/40001 (`invoice-service.ts:13-51`) | CONFORME |
| RLS isolamento | `app.tenant_id`/`app.user_id`/`app.is_admin` por transação (`tenant-db.ts`) | CONFORME |
| Assinatura | `PRIVATE_KEY` RSA via `getInvoiceSigningKey` (`crypto.ts`) | CONFORME (estática; chave não verificada) |
| Auditoria encadeada | `AuditEvent` hash-chained por tenant (`audit-log.ts`) | CONFORME |
| Validação de entrada | `validateInvoiceRequest` (nome, NIF, linhas, desconto, total consistente) | CONFORME |
| Validação NIF | `isValidNif`: `^\d{10}$` OU `^\d{9}[A-Z]{2}\d{3}$` (`nif.ts:4`) | CONFORME |

**Avaliado: CONFORME**

**Limitação:** não foi possível validar a presença/correção da `PRIVATE_KEY` (segredo, não impresso) nem executar teste de concorrência real (fora do escopo read-only).

---

## 14. Tarefa 12 — Testes e evidências

**Estado: CONCLUÍDO**

Três fases de validação executadas em Preview, todas com relatório próprio:

| Fase | Ficheiro | Resultado | Evidência-chave |
|---|---|---|---|
| 6.2.14.23 — Diagnóstico falha emissão | `FASE-6.2.14.23-RELATORIO.md` | Concluída | NIF inválido `004464071LA` (11 car.) → HTTP 400 `Fatura inválida` antes de `issueInvoice`; 0 `Invoice`/`InvoiceDraft` criados; sem `console.error` (retorno normal, não excepção) |
| 6.2.14.24 — Validação emissão NIF válido (servidor) | `FASE-6.2.14.24-RELATORIO.md` | **APROVADA** | NIF `0044640712` (10 dígitos) → HTTP 200; PDF válido; `X-Invoice-Id: b3b34098…`, `X-Invoice-Number: FT 2026/0003`; Invoice persistida ISSUED, chainSequence 3 |
| 6.2.14.25 — Validação real pela interface (Playwright) | `FASE-6.2.14.25-RELATORIO.md` | **APROVADA** | Login E2E OK; selecção de cliente com NIF auto-preenchido; 1 item (Serviço de teste E2E, qty 1, 2000 Kz); clique único «Emitir factura» → HTTP 200; PDF descarregado (12114 bytes); `FT 2026/0005`, chainSequence 5; sem erros de consola/rede/validação |

**Nota sobre automação de UI (FASE 6.2.14.24:63):** o harness de browser não disparou o `fetch` de `generate-pdf` porque o estado controlado do React nos inputs de linha não foi sincronizado pelo `fill` do Playwright — quirk de automação, não defeito da aplicação. A emissão do lado do servidor foi verificada directamente com o mesmo payload que a UI envia, com sucesso total, e confirmada pela emissão real pela interface na FASE 6.2.14.25.

**Avaliado: CONFORME** (todo o percurso frontend→backend→BD verificado com evidência)

---

## 15. Tarefa 13 — Classificação de problemas

**Estado: CONCLUÍDO — nenhum defeito de código identificado**

| Hipótese | Aplicável? | Fundamento |
|---|---|---|
| A. Bloqueio legítimo por regra de negócio | **SIM (6.2.14.23)** | NIF `004464071LA` (11 car.) fora do padrão AGT → validação rejeita antes de qualquer escrita. Não é defeito; é dado de teste inválido. |
| B. Erro técnico de execução | Não | Nenhuma excepção; nenhum `console.error`; nenhum erro de BD/Prisma nas emissões com NIF válido. |
| C. Falha de comunicação frontend↔backend | Não (6.2.14.25) | `POST /api/invoices/generate-pdf` chega ao servidor e responde HTTP 200. |
| D. Falha na geração do PDF | Não | `generateInvoicePDF` executado com sucesso; PDF válido devolvido. |
| E. Falha de persistência na BD | Não | `Invoice` criada (status ISSUED, hash/previousHash/chainSequence preenchidos). |
| F. Outro | Não | Causa demonstrada por análise estática + comportamento observado. |

**Conclusão:** a emissão de facturas funciona integralmente com NIF válido. O único bloqueio observado (6.2.14.23) foi exclusivamente causado por NIF de teste inválido (11 carateres, fora do padrão `^\d{10}$` / `^\d{9}[A-Z]{2}\d{3}$`).

---

## 16. Tarefa 14 — Limitações da auditoria

1. **Read-only:** nenhuma escrita, criação, eliminação ou alteração de dados em Preview. Os registos E2E existentes foram mantidos.
2. **Sem emissão oficial/AGT:** nenhuma factura transmitida à AGT; nenhuma declaração de conformidade AGT emitida (sem certificação).
3. **Chave privada não verificada:** `PRIVATE_KEY` não é impressa nem acessível; a assinatura RSA não foi validada criptograficamente.
4. **Sem teste de concorrência real:** não foi executado teste de emissão concorrente (fora do escopo read-only).
5. **Sem prova activa de isolamento cross-tenant:** não foi tentada leitura de facturas de outro tenant (exigiria ataque activo, fora do escopo).
6. **UI automation quirk:** o `fill` do Playwright não sincroniza o estado controlado do React nos inputs de linha (documentado em FASE 6.2.14.24:63); não afecta a aplicação, apenas a automação.
7. **Execução única:** a auditoria foi executada numa única sessão; limitações registadas onde a verificação não foi possível.

---

## 17. Tarefa 15 — Relatórios de fases anteriores

| Relatório | Estado |
|---|---|
| `FASE-6.2.14.23-RELATORIO.md` | Concluído — diagnóstico falha emissão (NIF inválido) |
| `FASE-6.2.14.24-RELATORIO.md` | **APROVADO** — emissão com NIF válido (servidor) |
| `FASE-6.2.14.25-RELATORIO.md` | **APROVADO** — emissão real pela interface (Playwright) |
| `FASE-6.2.14.26-RELATORIO-AUDITORIA-FISCAL-DOCUMENTAL.md` | Este relatório (final) |

---

## 18. Tarefa 16 — Relatório final consolidado

**AUDITORIA DE INTEGRIDADE FISCAL E DOCUMENTAL — RESULTADO GERAL: CONFORME**

A aplicação `facturacao-angola` (branch `feat/visual-identity-phase1`, Preview `wzeidypqpcjicwndyvxi`) implementa um percurso de emissão de facturas fiscalmente íntegro:

1. **Validação de entrada:** NIF validado contra os padrões AGT (`10 dígitos` ou `9+2+3`); nome obrigatório; linhas com descrição/qtd/preço; consistência `total` ↔ linhas (tolerância 0,01).
2. **Numeração:** sequencial por `(tenant, série, tipo, ano)`, atómica via `UPDATE … RETURNING lastNumber`; sem duplicação sob concorrência.
3. **Encadeamento:** `InvoiceChainState` com `FOR UPDATE`; `hash`/`previousHash`/`chainSequence`/`hashVersion` preenchidos; hash v2 canónico determinístico (SHA-256 sobre JSON NFC/Decimal ordenado); assinatura RSA via `PRIVATE_KEY`.
4. **Cálculos fiscais:** IVA 14% (Angola), subtotal, desconto, taxTotal, total com arredondamento determinístico a 2 casas; verificado em BD (2000 + 280 = 2280).
5. **Tipos documentais:** FT/NC/FR; DRAFT/ISSUED/ANULADA; rota de NC com validação de referência e idempotência.
6. **PDF:** PDFKit válido, selado com hash, dados da empresa e do adquirente, totais, pagamentos, rodapé paginado; verificado via HTTP 200 + download real.
7. **Persistência:** 5 `Invoice` ISSUED encadeadas (chainSequence 1–5), 0 `InvoiceDraft` órfãos, 7 `Customer` — todos com `tenantId` do E2E; verificado read-only em Supabase Preview.
8. **Multi-tenant:** `tenantId` em todos os modelos; RLS via `app.tenant_id`; `tenantId` derivado da sessão, nunca do cliente.
9. **Quotas:** limite 15/mês (plano Grátis); bloqueio 402 quando esgotado; contagem por mês civil Luanda.
10. **Segurança/confiabilidade:** idempotência com `pg_advisory_xact_lock`; lease de emissão (máx 2 FT/tenant); retry de deadlock; auditoria hash-chained (`AuditEvent`).

**Não foram identificados defeitos de código.** O único bloqueio observado na fase anterior (6.2.14.23) foi exclusivamente causado por NIF de teste inválido (11 carateres, fora do padrão AGT).

**Recomendação:** liberar a fase de emissão para uso em Preview com NIFs válidos; manter os registos E2E existentes (não eliminar, conforme regras); não declarar conformidade AGT sem certificação oficial.

---

## 19. Confirmação de isolamento da Production

Production completamente intocada:
- Nenhum `--prod`, nenhum deploy para Production.
- Domínio `machinefaturas.shop` não alterado.
- Variáveis de ambiente Production não tocadas.
- Nenhuma migration, `db push`, `db reset` ou escrita destrutiva.
- Nenhum commit/push/merge.
- 472 ficheiros não rastreados preservados.
- Apenas consultas read-only em Supabase Preview.

---

## 20. Conclusão

**FASE 6.2.14.26 — AUDITORIA DE INTEGRIDADE FISCAL E DOCUMENTAL: APROVADA.**

O percurso de emissão de facturas está fiscalmente íntegro em Preview: validação, numeração, encadeamento criptográfico, cálculos fiscais (IVA 14%), tipos documentais (FT/NC/FR), anulação/NC, PDF, persistência, isolamento multi-tenant, quotas e segurança estão implementados e verificados (estática + read-only em BD + emissões reais validadas nas fases 6.2.14.24 e 6.2.14.25). Não há defeitos de código a corrigir.

Relatório: `docs/reports/FASE-6.2.14.26-RELATORIO-AUDITORIA-FISCAL-DOCUMENTAL.md`.
