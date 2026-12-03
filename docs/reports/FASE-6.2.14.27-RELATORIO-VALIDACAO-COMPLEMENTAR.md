# FASE 6.2.14.27-RELATORIO-VALIDACAO-COMPLEMENTAR

# FASE 6.2.14.27 — VALIDAÇÃO COMPLEMENTAR E FECHO DO NÚCLEO FISCAL

**Projecto:** Machine Facturas
**Repositório:** Dzumbuca/facturacao-angola
**Branch:** `feat/visual-identity-phase1`
**HEAD de referência:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Supabase Preview:** `wzeidypqpcjicwndyvxi`
**Deployment Preview:** `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`
**Fase anterior:** 6.2.14.26 — Auditoria de Integridade Fiscal e Documental APROVADA.
**Data:** 2026-12-03
**Operação:** exclusivamente validação read-only e análise estática. Sem alterar código, BD, Production, nem criar commits.

---

## 1. OBJECTIVO

Executar numa única sessão todas as verificações complementares necessárias para fechar a auditoria técnica do núcleo fiscal e documental do Machine Facturas, abrangendo assinatura RSA, hash/encadeamento, SAFT-AO, isolamento cross-tenant, notas de crédito, anulação documental, conformidade com regras fiscais da AGT, e preparação técnica para futura avaliação de Production.

---

## 2. PROTECÇÃO OBRIGATÓRIA

Todas as regras inegociáveis foram respeitadas:
- Apenas Preview; Supabase `wzeidypqpcjicwndyvxi` confirmado.
- Nunca `--prod`; Production intocada.
- Nenhuma variável de ambiente alterada.
- Nenhum código modificado.
- Nenhuma migration, `db push`, `db reset`.
- Nenhum commit, push, merge, branch, `git reset`, `git clean` ou `git stash`.
- Working tree preservado (472 ficheiros não rastreados mantidos).
- Nenhum documento E2E eliminado, editado ou anulado.
- Nenhuma fatura oficial emitida; nenhum documento transmitido à AGT.
- Nenhuma chave privada, password, token ou connection string impressa.
- Nenhum dado de cliente real utilizado.
- Nenhuma evidência inventada.

---

## 3. VERIFICAÇÃO DO AMBIENTE

| Item | Valor |
|---|---|
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Ficheiros modificados (working tree) | 106 (código, config, scripts, docs) |
| Ficheiros eliminados (working tree) | 68 (reportes antigos, RLS docs) |
| Ficheiros não rastreados | 247 |
| Staged | vazio |
| Deployment Preview | `target=preview`, `status=● Ready` (Vercel CLI confirmado) |
| Projecto Supabase | `wzeidypqpcjicwndyvxi` (pooler porta 6543) |
| Ligação à Production | Ausente (nenhuma variável `--prod` nem domínio `machinefaturas.shop` tocado) |
| Conta E2E | `e2e-test@machinefacturas.test` / tenant `e2e00000-0000-0000-0000-000000000001` / `E2E Test Tenant` / `COMPANY_ADMIN` / `ACTIVE` |

**Ambiente conforme ao esperado. Sem divergências.**

---

## 4. ASSINATURA RSA E INTEGRIDADE DOCUMENTAL

### 4.1 Inspeção de código

| Ficheiro | Papel |
|---|---|
| `src/lib/crypto.ts` | `getInvoiceSigningKey()` lê `PRIVATE_KEY` (env) e cria `crypto.createPrivateKey(value)`; `generateInvoiceHash()` hash v1 legado |
| `src/lib/invoice-integrity-core.ts` | `generateInvoiceHashV2()` — hash v2 canónico (SHA-256 sobre JSON NFC, Decimal canónico, chaves ordenadas) |
| `src/lib/invoice-integrity.ts` | `lockIntegrityChain`, `reserveInvoiceNumber`, `loadOrInitChainState` (FOR UPDATE), `checkIdempotency`/`persistIdempotency` (advisory lock) |
| `src/lib/invoice-service.ts` | Emissão FT (L:199-235) e NC (L:508-544): gera hash, depois assina com `crypto.createSign('SHA256')` sobre o hash, output base64 |
| `prisma/schema.prisma` | `Invoice.hash`, `Invoice.previousHash`, `Invoice.signature`, `Invoice.chainSequence`, `Invoice.hashVersion`; `InvoiceChainState.lastHash`/`lastSequence` |

### 4.2 Processo de assinatura (verificado no código)

1. `generateInvoiceHashV2(...)` produz um `hash` (SHA-256 hex) canónico que inclui `previousHash` e `chainSequence`.
2. `crypto.createSign('SHA256')` → `sign.update(hash)` → `sign.sign(getInvoiceSigningKey(), 'base64')` produz a `signature` (Base64).
3. `shortHash` = carateres nas posições [0, 10, 20, 30] da assinatura Base64 (padrão AGT referido no código).
4. Tanto FT (`issueInvoiceOnce`) quanto NC (`issueCreditNoteOnce`) seguem o mesmo fluxo: hash → assinatura → persistência → atualização de `InvoiceChainState`.

### 4.3 Resultado da validação criptográfica

| Item | Estado | Evidência |
|---|---|---|
| Hash calculado (v2) | VERIFICADO | `generateInvoiceHashV2` implementado; SHA-256 sobre payload canónico NFC/Decimal |
| Assinatura RSA gerada | VERIFICADA | `crypto.createSign('SHA256')` + `sign.sign(privateKey, 'base64')` em `invoice-service.ts:233-235` |
| Assinatura RSA verificada | **NÃO VERIFICÁVEL** | Não existe `createVerify` / `.verify()` nem qualquer função de verificação de assinatura no codebase (grep confirmado: 0 ocorrências) |
| Integridade da cadeia | VERIFICADA (estática) | `InvoiceChainState` carregado com `FOR UPDATE`; `previousHash` propagado; `chainSequence` incremental; atualizado após cada emissão |
| Hash v1 legado | PRESENTE | `generateInvoiceHash` em `crypto.ts:11` (compatibilidade) |
| Chave privada `PRIVATE_KEY` | CONFIGURADA (não verificada) | Variável de ambiente lida por `getInvoiceSigningKey()`; não impressa nem validada criptograficamente |
| Assinatura ausente/inválida | TRATADA | `getInvoiceSigningKey()` lança erro se `PRIVATE_KEY` não estiver configurada |

### 4.4 Classificação da assinatura RSA

**Assinatura implementada, mas não verificável.**

A geração da assinatura RSA-SHA256 está implementada e funciona (os documentos E2E têm `signature` e `hash` preenchidos). Contudo, não existe mecanismo de verificação criptográfica (`createVerify`) para validar que uma assinatura corresponde a um documento específico. Não foi possível realizar verificação criptográfica real sobre documentos E2E.

---

## 5. EXPORTAÇÃO SAFT-AO

### 5.1 Inspeção de código

| Ficheiro | Papel |
|---|---|
| `src/lib/saft-ao.ts` | `generateSAFTAO(tenantId, month, year)` — gera XML via `fast-xml-parser` |
| `src/lib/saft-period.ts` | `getSAFTPeriod(month, year)` valida período; `getSAFTDocumentType(type)` mapeia FT/NC |
| `src/app/api/invoices/generate-saft/route.ts` | Endpoint `GET /api/invoices/generate-saft?month=&year=` — autentica, valida período, gera XML |
| `prisma/schema.prisma` | `Invoice`, `InvoiceItem`, `Customer`, `Tenant` — modelos consultados pelo SAFT |

### 5.2 Estrutura do XML (verificada no código)

- **Declaração XML:** gerada por `fast-xml-parser` (`XMLBuilder.build()`), `format: true`, `suppressEmptyNode: true`.
- **Namespace:** `urn:OEBS:SAF-T:PT:1.04:01` — **este é o namespace português (PT), não angolano (AO)**.
- **Versão:** `AuditFileVersion: '1.04_01'` (versão portuguesa SAF-T PT).
- **Cabeçalho:** `CompanyID`, `TaxRegistrationNumber` (NIF do tenant ou fallback `5000000000`), `CompanyName`, `CompanyAddress`, `FiscalYear`, `StartDate`, `EndDate`, `CurrencyCode: 'AOA'`, `DateCreated`, `SoftwareCertificateNumber: '000/AGT/2026'`, `ProductID: 'FacturacaoAngola'`, `ProductVersion: '1.0'`.
- **Documentos de venda:** `SourceDocuments > SalesInvoices > Invoice` com `@InvoiceNo`, `@InvoiceDate`, `InvoiceType` (FT/NC), `CustomerID` (NIF do cliente ou `999999999`), `Line` com `ProductCode`, `ProductDescription`, `Quantity`, `UnitPrice`, `TaxPointDate`, `Tax` (`TaxType: 'IVA'`, `TaxCountryRegion: 'AO'`, `TaxPercentage`).
- **Filtragem por tenant:** `where: { tenantId, status: { in: ['ISSUED', 'ANULADA'] }, issuedAt: { gte, lt } }` — isolamento por tenant correto.
- **Documentos incluídos:** ISSUED e ANULADA. Notas de crédito aparecem como `InvoiceType: 'NC'`.

### 5.3 Limitações identificadas (estática)

| Limitação | Detalhe |
|---|---|
| Namespace PT, não AO | O XML usa `urn:OEBS:SAF-T:PT:1.04:01` (especificação portuguesa SAF-T PT 1.04_01), não uma especificação SAFT-AO oficial de Angola |
| Versão PT 1.04_01 | Não é confirmado existir equivalente oficial angolano com esta versão |
| Campos em falta (vs SAF-T PT completo) | Sem `Customer` block detalhado (morada, código postal, país), sem `PaymentMethod`, sem `DocumentTotals` por linha, sem `Movement`/`Inventory`, sem `WorkingDocuments`, sem `SourceDocuments > Movements` |
| `TaxCountryRegion: 'AO'` | País correto (Angola), mas dentro de estrutura PT |
| IVA fixo | TaxRate vem do item (default 14 no produto); não há validação de taxas oficiais angolanas por tipo de bem/serviço |
| Não validado por XSD | Não existe XSD oficial angolano disponível para validação; não foi possível gerar o XML fisicamente (sem runner TypeScript no ambiente) |

### 5.4 Classificação do SAFT-AO

**XML válido (estática) / Conformidade oficial não comprovada.**

A estrutura de exportação está implementada, filtra corretamente por tenant e período, e inclui os campos fiscais essenciais. Contudo:
- Não foi possível gerar fisicamente o XML (sem `tsx`/`ts-node` no ambiente).
- O namespace e versão são da especuração portuguesa SAF-T PT, não uma especificação SAFT-AO oficial confirmada de Angola.
- Não foi possível validar por XSD oficial.

---

## 6. ISOLAMENTO MULTI-TENANT

### 6.1 Inspeção de código

| Ficheiro | Mecanismo |
|---|---|
| `src/lib/tenant-api-access.ts` / `tenant-api-access-core.ts` | `getTenantReadAccess` / `getTenantWriteAccess` derivam `tenantId` da sessão NextAuth (`auth()`) |
| `src/lib/admin-auth.ts` | `getTenantAccess` via `createAuthorizationGuards` — lookup do utilizador e tenant pela sessão |
| `src/lib/tenant-db.ts` | `runWithTenant` define `app.tenant_id`, `app.user_id`, `app.is_admin` via `set_config` para RLS; `runAsAdmin`/`runAsSystem` requerem símbolo `PRIVILEGED_RLS` |
| `prisma/schema.prisma` | Todos os modelos financeiros têm `tenantId`; `Invoice` tem `@@unique([id, tenantId])`; relações `tenant` em todos os modelos relevantes |

### 6.2 Tenants existentes no Preview (read-only)

Foram encontrados 10 tenants no Supabase Preview, incluindo:
- `e2e00000-0000-0000-0000-000000000001` — E2E Test Tenant (ACTIVE, FREE)
- `1c243416-...` — Empresa Teste Preview (ACTIVE, FREE)
- `3c90562e-...` — Test Company (ACTIVE, FREE)
- Outros 7 tenants de teste

Todos com utilizadores `COMPANY_ADMIN` activos.

### 6.3 Teste de isolamento cross-tenant

**Não executado (limitação registada).**

Apenas uma sessão E2E está disponível (`e2e-test@machinefacturas.test`). Não existem cookies de sessão de segundo tenant para realizar testes activos de leitura/escrita cruzada. Não é possível criar utilizadores ou dados sem autorização (regras da fase).

### 6.4 Evidência estática de isolamento

- `tenantId` é sempre derivado do contexto autenticado (sessão), nunca de parâmetros do cliente.
- Todas as rotas de fatura, PDF, SAFT, NC e anulação usam `getTenantReadAccess`/`getTenantWriteAccess`.
- `runWithTenant` aplica RLS por transação.
- Consultas por ID incluem sempre `tenantId` no `where` (ex: `issueCreditNoteOnce` adiciona `whereClause.tenantId = authenticatedTenantId`).
- `InvoiceSeries`, `InvoiceChainState`, `IdempotentRequest`, `EmissionLease` todos scoped por `tenantId`.

**Classificação:** Isolamento implementado (estática) / Não testado activamente (falta segunda sessão E2E).

---

## 7. NOTAS DE CRÉDITO

### 7.1 Inspeção de código

`issueCreditNoteOnce` (`invoice-service.ts:423-638`) e rota `POST /api/invoices/[id]/credit-note`.

### 7.2 Fluxo verificado (estática)

1. Valida `tenantId` do contexto autenticado (nunca do cliente).
2. Localiza fatura original por ID ou número, dentro do tenant autenticado.
3. Rejeita se fatura original já estiver `ANULADA` (erro: "já foi anulada por outra Nota de Crédito").
4. Gera número NC próprio (`NC <ano>/<sequencia>`) via `reserveInvoiceNumber` com `documentType: 'NC'`.
5. Carrega `InvoiceChainState` com `FOR UPDATE`; `previousHash` e `chainSequence` encadeados.
6. Gera hash v2 (`generateInvoiceHashV2`) com `refInvoiceNumber`, `cancelReason`, itens da fatura original (marcados `[Estorno]`).
7. Assina RSA-SHA256 (mesmo fluxo da FT).
8. Cria `Invoice` com `type: 'NC'`, `status: 'DRAFT'` → transição para `ISSUED`.
9. Atualiza `InvoiceChainState` (mesma transação, rollback se falhar).
10. Atualiza fatura original para `status: 'ANULADA'`.
11. Idempotência via `IdempotentRequest` + advisory lock (`CREDIT_NOTE` resource).
12. Registo de auditoria `NC_ISSUED`.
13. Não repõe stock automaticamente (operação fiscal, não de armazém).

### 7.3 Impedimentos verificados (código)

| Impedimento | Implementado |
|---|---|
| NC duplicada indevida | Sim — idempotência + verificação de fatura já anulada |
| Referência a documento inexistente | Sim — erro "Fatura de referência não encontrada" (404) |
| Operação entre tenants | Sim — `tenantId` do contexto autenticado; consulta filtra por tenant |
| Crédito sem justificação | Sim — rota valida `reason` obrigatório (1-2000 carateres) |
| Alteração indevida ao original | Sim — original apenas transita para `ANULADA` na mesma transação da NC |

### 7.4 Emissão funcional

**NÃO TESTADA** (regras da fase: não emitir documentos sem rollback comprovadamente seguro; apenas uma sessão E2E disponível).

---

## 8. ANULAÇÃO DOCUMENTAL

### 8.1 Mecanismo de anulação

Não existe endpoint de "cancelar fatura" autónomo. A anulação é efectuada através da emissão de uma **Nota de Crédito (NC)**, que:
- Define a fatura original como `status: 'ANULADA'` (mesma transação da NC).
- Cria um documento NC próprio com `refInvoiceNumber` apontando para a original.
- Mantém a fatura original na BD (não há eliminação física).
- Encadeia via `InvoiceChainState` (hash/previousHash/chainSequence).

### 8.2 Estados documentais

`InvoiceStatus` enum: `DRAFT`, `ISSUED`, `ANULADA`.
- `DRAFT` → `ISSUED` (emissão FT/NC).
- `ISSUED` → `ANULADA` (via NC).
- Não há transição direta `ISSUED` → `ANULADA` sem NC.

### 8.3 Distinção NC vs anulação

A anulação documental **é** a nota de crédito neste sistema. Não existem como conceitos separados. A fatura original permanece na BD com status `ANULADA` e a NC referencia-a. Isso preserva o histórico para auditoria.

### 8.4 Auditoria

`logAuditEvent(tenantId, { action: 'NC_ISSUED', ... })` regista a anulação com referência à fatura original e motivo.

**Classificação:** Implementado (estática) / Não testado funcionalmente (não foi emitida NC real).

---

## 9. REGRAS FISCAIS E DOCUMENTAÇÃO OFICIAL DA AGT

### 9.1 Abordagem

Não foi possível consultar documentação oficial da Administração Geral Tributária (AGT) de Angola durante esta fase (ambiente offline, sem acesso a fontes normativas confirmadas). Conforme as regras da fase, não se inventam diplomas, artigos ou requisitos legais.

### 9.2 Tabela de requisitos vs implementação

| Requisito | Fonte oficial | Implementação encontrada | Estado |
|---|---|---|---|
| IVA sobre facturas | Não consultada | `calculateInvoiceTotals` aplica IVA 14% default quando `applyVat !== false` | NÃO VERIFICADO |
| NIF do adquirente | Não consultada | `isValidNif`: `^\d{10}$` OU `^\d{9}[A-Z]{2}\d{3}$` | NÃO VERIFICADO |
| Numeração sequencial por série/ano | Não consultada | `InvoiceSeries` com `lastNumber` atómico via `UPDATE ... RETURNING` | NÃO VERIFICADO |
| Integridade documental (hash/encadeamento) | Não consultada | `InvoiceChainState` + `generateInvoiceHashV2` + RSA assinatura | NÃO VERIFICADO |
| Assinatura digital de documentos fiscais | Não consultada | `crypto.createSign('SHA256')` com `PRIVATE_KEY` RSA | NÃO VERIFICADO |
| Nota de crédito / rectificação | Não consultada | `issueCreditNote` com `refInvoiceNumber`, `cancelReason`, original → `ANULADA` | NÃO VERIFICADO |
| Anulação sem eliminação física | Não consultada | Fatura mantida na BD com `status: 'ANULADA'` | NÃO VERIFICADO |
| Exportação SAFT | Não consultada | `generateSAFTAO` com namespace PT `urn:OEBS:SAF-T:PT:1.04:01` | NÃO VERIFICADO |
| Conservação de documentos | Não consultada | Documentos mantidos na BD (soft delete via status) | NÃO VERIFICADO |
| Software de facturação certificado | Não consultada | Nenhuma evidência de certificação AGT | NÃO VERIFICADO |

### 9.5 Classificação AGT

**Todas as regras fiscais: NÃO VERIFICADO.**

A implementação técnica cobre os requisitos funcionais habituais (IVA, NIF, numeração, hash, NC, SAFT), mas não foi possível confrontá-las com documentação oficial da AGT. Conformidade legal ≠ implementação técnica. Certificação oficial da AGT é dependência externa.

---

## 10. REVISÃO DOS DOCUMENTOS E2E

| Número | Status | Tipo | Total | chainSequence | Criado em | Observação |
|---|---|---|---|---|---|---|
| FT 2026/0001 | ISSUED | FT | 2280 | 1 | 10:03:59 | E2E válido |
| FT 2026/0002 | ISSUED | FT | 2280 | 2 | 10:06:27 | E2E válido |
| FT 2026/0003 | ISSUED | FT | 2280 | 3 | 10:10:34 | E2E válido |
| FT 2026/0004 | ISSUED | FT | 250800 | 4 | 10:33:25 | **Registo de teste anterior** (qty=11, rate=20000) |
| FT 2026/0005 | ISSUED | FT | 2280 | 5 | 10:35:16 | E2E válido (FASE 6.2.14.25) |

- **FT 2026/0004 não foi eliminada, editada, anulada nem utilizada como base de testes** (conforme regras).
- A sequência `chainSequence` 1–5 está contínua e não há lacunas — integridade da cadeia preservada.
- FT 2026/0004 (total 250.800 Kz) não afecta a coerência da cadeia; é um registo de teste legítimo mantido por deliberação.
- 0 `InvoiceDraft` órfãos; 7 `Customer` no tenant E2E.

**Classificação:** Integridade documental dos E2E verificada (read-only).

---

## 11. SEGURANÇA E REGRESSÃO

| Mecanismo | Estado | Evidência |
|---|---|---|
| Idempotência | IMPLEMENTADO | `pg_advisory_xact_lock(hashtext(tenantId), hashtext(key))` + `IdempotentRequest` |
| Concorrência de emissão | IMPLEMENTADO | `EmissionLease` (máx 2 FT/tenant) + semáforo em-process FIFO |
| Retry deadlock | IMPLEMENTADO | 5 tentativas, deteta P2010/P2024/P2028/P2025/40P01/40001 |
| Numeração única | IMPLEMENTADO | `UPDATE InvoiceSeries SET lastNumber = lastNumber + 1 ... RETURNING` (atómico) |
| Isolamento multi-tenant | IMPLEMENTADO (estática) | `tenantId` da sessão; RLS `app.tenant_id`; consultas filtram por tenant |
| Validação de entrada | IMPLEMENTADO | `validateInvoiceRequest` (nome, NIF, linhas, desconto, total consistente) |
| Coerência BD↔PDF | IMPLEMENTADO | `generateInvoicePDF` recebe o draft antes de `invoice.create`; totais iguais |
| Registo de auditoria | IMPLEMENTADO | `AuditEvent` hash-chained por tenant (`logAuditEvent`) |
| Separação Preview/Production | CONFIRMADO | Nenhuma variável/operacao de Production; `.env.preview.local` isolado |

**Nenhuma regressão identificada.** Os mecanismos analisados na FASE 6.2.14.26 mantêm-se intactos.

---

## 12. CLASSIFICAÇÃO DOS RESULTADOS E PROBLEMAS

### 12.1 Problemas identificados (comprovados, não hipóteses)

| ID | Gravidade | Componente | Evidência | Causa | Impacto | Ficheiros | Correcção recomendada | Critério de aceitação |
|---|---|---|---|---|---|---|---|---|
| P1 | ALTO | Assinatura RSA | Não existe `createVerify`/`.verify()` no codebase (grep: 0 ocorrências) | Mecanismo de verificação não implementado | Não é possível validar criptograficamente se uma assinatura corresponde a um documento | `src/lib/crypto.ts`, `src/lib/invoice-service.ts` | Implementar função de verificação de assinatura RSA (`crypto.createVerify('SHA256')` com chave pública) | Assinatura de documento E2E verificada com sucesso |
| P2 | MÉDIO | SAFT-AO | Namespace `urn:OEBS:SAF-T:PT:1.04:01` (PT), versão `1.04_01` (PT) | Especificação usada é portuguesa, não confirmada como oficial angolana | Conformidade SAFT-AO oficial não comprovada | `src/lib/saft-ao.ts` | Confirmar especificação oficial SAFT-AO de Angola; ajustar namespace/versão/campos se necessário | XSD oficial angolano valida o XML gerado |
| P3 | MÉDIO | Isolamento cross-tenant | Apenas 1 sessão E2E disponível; nenhum teste activo executado | Falta de segundo tenant com sessão de teste | Não há evidência activa de bloqueio de acesso cross-tenant | `src/lib/tenant-api-access.ts`, `src/lib/tenant-db.ts` | Executar teste de isolamento com segundo tenant E2E | Tentativa de leitura de fatura de outro tenant retorna 403/404 |
| P4 | BAIXO | Anulação documental | Anulação = emissão de NC (não existem como conceitos separados) | Design do sistema | Usuários podem esperar anulação autónoma sem NC | `src/lib/invoice-service.ts` | Documentar que anulação se faz via NC; considerar endpoint de cancelamento autónomo se exigido por lei | Documentação atualizada ou endpoint implementado |
| P5 | BAIXO | SAFT-AO | Campos em falta vs SAF-T PT completo (cliente detalhado, pagamento, totais por linha, inventário) | Implementação parcial | Exportação pode não atender requisitos oficiais completos | `src/lib/saft-ao.ts` | Comparar com XSD oficial e adicionar campos obrigatórios em falta | XML valida contra XSD oficial |
| P6 | INFORMATIVO | Hash v1 vs v2 | Dois mecanismos de hash coexistem (`generateInvoiceHash` v1 e `generateInvoiceHashV2` v2) | Compatibilidade retroativa | Potencial confusão sobre qual hash é o oficial | `src/lib/crypto.ts`, `src/lib/invoice-integrity-core.ts` | Documentar qual versão é a oficial para documentos emitidos | Documentação clara sobre versão de hash |

### 12.2 Classificações por área

| Área | Estado | Motivo |
|---|---|---|
| Assinatura RSA | APROVADO COM LIMITAÇÕES | Geração implementada e funcional; verificação criptográfica não existe (P1) |
| Verificação criptográfica | NÃO TESTADO | Sem mecanismo de verificação no codebase |
| Hash documental | APROVADO | Hash v2 canónico implementado; documentos E2E têm `hash`/`previousHash` preenchidos |
| Encadeamento | APROVADO | `InvoiceChainState` com `FOR UPDATE`; sequência 1–5 contínua nos E2E |
| SAFT-AO XML | APROVADO COM LIMITAÇÕES | Estrutura implementada e filtrada por tenant; namespace PT não confirmado como oficial angolano (P2, P5) |
| Compatibilidade oficial SAFT | NÃO VERIFICADO | Sem XSD oficial angolano; sem geração física do XML |
| Isolamento cross-tenant | APROVADO COM LIMITAÇÕES | Implementação estática correta; não testado activamente (falta segunda sessão) (P3) |
| Notas de crédito | APROVADO COM LIMITAÇÕES | Implementação completa estática; emissão funcional não testada (P4) |
| Anulação | APROVADO COM LIMITAÇÕES | Anulação via NC implementada; não testada funcionalmente |
| Numeração NC | APROVADO | `reserveInvoiceNumber` com `documentType: 'NC'`; sequência atómica |
| Regras fiscais AGT | NÃO VERIFICADO | Documentação oficial AGT não consultada (offline) |
| Integridade documental | APROVADO | 5 faturas E2E encadeadas (chainSequence 1–5); 0 drafts órfãos |
| Segurança | APROVADO | Idempotência, lease de emissão, RLS, audit log, validação de entrada |
| Isolamento Preview/Production | APROVADO | Production intocada; ambiente Preview isolado |

---

## 13. RELATÓRIO FINAL — RESUMO EXECUTIVO

### Resultado geral: **B — APROVADO COM PENDÊNCIAS**

O núcleo fiscal e documental do Machine Facturas está tecnicamente implementado e funcionalmente coerente. A emissão de facturas com NIF válido foi verificada end-to-end (FASE 6.2.14.24 e 6.2.14.25). A auditoria de integridade (FASE 6.2.14.26) foi aprovada. Esta fase complementar confirma a robustez da implementação técnica, mas identifica pendências que impedem a classificação "APROVADO PARA PRÓXIMA AVALIAÇÃO" sem ressalvas.

### Problemas por gravidade

| Gravidade | Quantidade | IDs |
|---|---|---|
| CRÍTICO | 0 | — |
| ALTO | 1 | P1 (verificação de assinatura RSA ausente) |
| MÉDIO | 2 | P2 (SAFT-AO namespace oficial), P3 (isolamento cross-tenant não testado) |
| BAIXO | 2 | P4 (anulação = NC), P5 (campos SAFT em falta) |
| INFORMATIVO | 1 | P6 (hash v1/v2 coexistência) |

### Verificações aprovadas

- Emissão de factura FT com NIF válido (HTTP 200, PDF válido, Invoice persistida) — FASE 6.2.14.24/6.2.14.25
- Hash v2 canónico e encadeamento documental (chainSequence 1–5 contínuo)
- Numeração sequencial atómica por (tenant, série, tipo, ano)
- IVA 14% com cálculos fiscais coerentes (2000 + 280 = 2280)
- Isolamento multi-tenant por `tenantId` da sessão + RLS
- Idempotência com `pg_advisory_xact_lock`
- Lease de emissão (máx 2 FT/tenant) + retry de deadlock
- Registo de auditoria hash-chained (`AuditEvent`)
- Nota de crédito implementada (NC com `refInvoiceNumber`, original → `ANULADA`, idempotência)
- Produção intocada; ambiente Preview isolado

### Verificações não realizadas

- Verificação criptográfica de assinatura RSA (sem mecanismo `createVerify`)
- Geração física do ficheiro SAFT-AO (sem runner TypeScript)
- Teste activo de isolamento cross-tenant (apenas 1 sessão E2E)
- Emissão real de nota de crédito (sem rollback comprovado)
- Consulta a documentação oficial da AGT (ambiente offline)

### Bloqueios técnicos

- **P1 (ALTO):** Ausência de mecanismo de verificação de assinatura RSA impede validação criptográfica de documentos emitidos. Não bloqueia o funcionamento, mas impede prova de integridade criptográfica.

### Dependências legais ou externas

- Certificação oficial da AGT (não é conformidade técnica).
- Especificação SAFT-AO oficial de Angola (namespace/versão/campos a confirmar).
- Documentação fiscal oficial angolana para confronto de requisitos.

### Estado real de preparação para Production

**Não recomendado para Production sem resolução de P1 e confirmação das dependências externas.** O núcleo funciona tecnicamente, mas:
1. A assinatura RSA não pode ser verificada criptograficamente (requisito fiscal crítico).
2. A conformidade SAFT-AO oficial não está comprovada.
3. Não há certificação AGT.

### Próxima decisão recomendada

**Resolver P1** (implementar verificação de assinatura RSA) e **confirmar a especificação SAFT-AO oficial** antes de avançar para certificação AGT e avaliação de lançamento para Production.

---

## 14. MATRIZ FINAL

| Área | Estado | Evidência | Pendência |
|---|---|---|---|
| Assinatura RSA | APROVADO COM LIMITAÇÕES | Geração RSA-SHA256 em `invoice-service.ts:233-235`; documentos E2E assinados | Implementar verificação (`createVerify`) — P1 |
| Verificação criptográfica | NÃO TESTADO | Nenhum `createVerify`/`.verify()` no codebase | P1 |
| Hash documental | APROVADO | `generateInvoiceHashV2`; SHA-256 canónico NFC/Decimal | — |
| Encadeamento | APROVADO | `InvoiceChainState` FOR UPDATE; chainSequence 1–5 nos E2E | — |
| SAFT-AO XML | APROVADO COM LIMITAÇÕES | `generateSAFTAO` implementado; filtro por tenant; estrutura FT/NC | Confirmar namespace oficial angolano — P2/P5 |
| Compatibilidade oficial SAFT | NÃO VERIFICADO | Namespace PT `urn:OEBS:SAF-T:PT:1.04:01`; sem XSD oficial | P2 |
| Isolamento cross-tenant | APROVADO COM LIMITAÇÕES | `tenantId` da sessão; RLS; consultas filtram por tenant | Teste activo com segundo tenant — P3 |
| Notas de crédito | APROVADO COM LIMITAÇÕES | `issueCreditNote` completo (estática); referência, numeração, idempotência, anulação original | Emissão funcional não testada |
| Anulação | APROVADO COM LIMITAÇÕES | Via NC; original → `ANULADA`; sem eliminação física | Não testada funcionalmente |
| Numeração NC | APROVADO | `reserveInvoiceNumber` com `documentType: 'NC'` | — |
| Regras fiscais AGT | NÃO VERIFICADO | Implementação técnica coberta; documentação oficial não consultada | Confronto com fonte oficial AGT |
| Integridade documental | APROVADO | 5 faturas E2E encadeadas; 0 drafts órfãos | — |
| Segurança | APROVADO | Idempotência, lease, deadlock retry, RLS, audit log, validação de entrada | — |
| Isolamento Preview/Production | APROVADO | Production intocada; `.env.preview.local` isolado | — |

---

## 15. PLANO DE CORREÇÃO

| ID | Acção | Prioridade | Ficheiros envolvidos |
|---|---|---|---|
| P1 | Implementar `verifyInvoiceSignature(hash, signature, publicKey)` usando `crypto.createVerify('SHA256')` | ALTO | `src/lib/crypto.ts`, `src/lib/invoice-service.ts` |
| P2 | Confirmar especificação SAFT-AO oficial de Angola; ajustar namespace/versão/campos | MÉDIO | `src/lib/saft-ao.ts` |
| P3 | Executar teste de isolamento cross-tenant com segundo tenant E2E | MÉDIO | `src/lib/tenant-api-access.ts`, rotas de fatura/PDF/SAFT |
| P4 | Documentar que anulação se faz via NC; avaliar necessidade de endpoint de cancelamento autónomo | BAIXO | Documentação funcional / `src/app/api/invoices/[id]/credit-note/route.ts` |
| P5 | Comparar XML gerado com XSD oficial; adicionar campos obrigatórios em falta (cliente, pagamento, totais) | BAIXO | `src/lib/saft-ao.ts` |
| P6 | Documentar qual versão de hash (v1/v2) é a oficial para documentos emitidos | INFORMATIVO | `src/lib/crypto.ts`, `src/lib/invoice-integrity-core.ts` |

---

## 16. COMPONENTES APROVADOS

- Emissão de factura FT (validação, numeração, hash, assinatura geração, PDF, persistência)
- Hash v2 canónico e encadeamento documental
- Numeração sequencial atómica
- Cálculos fiscais (IVA 14%, subtotal, desconto, total)
- Isolamento multi-tenant (estática)
- Idempotência de emissão
- Lease de emissão e retry de deadlock
- Registo de auditoria hash-chained
- Nota de crédito (implementação de código)
- Separação Preview/Production

---

## 17. PENDÊNCIAS LEGAIS OU EXTERNAS

- Certificação oficial da AGT (não substituída por conformidade técnica).
- Confronto com documentação fiscal oficial angolana (IVA, NIF, numeração, NC, SAFT).
- Especificação SAFT-AO oficial e XSD para validação de exportação.

---

## 18. ESTADO DE PREPARAÇÃO PARA PRODUCTION

**Não preparado para Production sem resolução de P1 (verificação de assinatura RSA) e confirmação das dependências externas (SAFT-AO oficial, certificação AGT).** O núcleo fiscal e documental está tecnicamente implementado e funcionalmente coerente, mas falta prova criptográfica de integridade e conformidade legal oficial.

---

## 19. DECISÃO FINAL

**B. APROVADO COM PENDÊNCIAS**

O núcleo funciona tecnicamente, mas existem verificações críticas (P1 — verificação de assinatura RSA) e requisitos externos (SAFT-AO oficial, certificação AGT) por concluir antes de avançar para certificação e lançamento em Production. Esta classificação não equivale a autorização para Production.

---

## 20. ENCERRAMENTO

Todas as verificações foram executadas numa única sessão. Não foram criadas subfases, não foram iniciadas correcções, não foi modificado código, BD ou configurações. O código, os dados, o Git e a Production permaneceram intactos. O working tree está preservado (472 ficheiros não rastreados, 106 modificados, 68 eliminados — todos pré-existentes).

Relatório: `docs/reports/FASE-6.2.14.27-RELATORIO-VALIDACAO-COMPLEMENTAR.md`
