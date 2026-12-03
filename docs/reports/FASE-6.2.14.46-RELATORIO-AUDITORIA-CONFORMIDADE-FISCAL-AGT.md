# FASE 6.2.14.46 — Auditoria Integral de Conformidade Fiscal e Preparação para Validação AGT

**Data:** 2026-12-03  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Última fase:** 6.2.14.45 (Classificação B — Arquitectura Funcional com Redundância)  
**Natureza:** Auditoria técnica, documental e normativa. Exclusivamente de leitura.  
**Classificação final:** C — NÃO PREPARADO

---

## 1. Identificação do Projecto

| Item | Valor |
|------|-------|
| Projecto | Machine Facturas |
| Repositório | Dzumbuca/facturacao-angola |
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Fase | 6.2.14.46 |

---

## 2. Estado Git Inicial e Final

### Inicial

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` ✅ |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` ✅ |
| `git diff --cached --name-only` (staged) | 0 ficheiros |
| `git diff --name-only` (unstaged) | 249 ficheiros (preexistentes) |
| `git ls-files --others --exclude-standard` (untracked) | 1165 ficheiros (preexistentes) |

### Final

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` ✅ (inalterado) |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` ✅ (inalterado) |

**Confirmado:** Working tree preservado. Nenhuma alteração funcional. HEAD e branch inalterados.

---

## 3. Metodologia

1. **Auditoria de código** (read-only) da arquitectura fiscal, criptográfica e SAF-T, com identificação de ficheiros, modelos Prisma, regras de negócio, protecções e limitações.
2. **Pesquisa normativa** em fontes oficiais e qualificadas (LEX.AO, AGT, ASSOFT, EY, PLMJ/RVA, PHC, Cegid) sobre o Regime Jurídico das Facturas e o SAF-T (AO).
3. **Confirmação de XSD oficial** do SAF-T AO (namespace, versão, estrutura).
4. **Matriz de conformidade** requisito-a-requisito, com estados normalizados.
5. **Lista de bloqueadores** agrupados (legais, técnicos, documentais, institucionais).
6. **Roadmap** de conformidade ordenado por dependência.

**Princípio orientador:** não classificar como CONFORME com base em suposições; não confundir assinatura RSA interna com certificação AGT; não inventar requisitos.

---

## 4. Fontes Normativas Consultadas

| # | Fonte | Diploma / Documento | Data / Versão | Estado |
|---|-------|---------------------|---------------|--------|
| F1 | LEX.AO / AngoLEX | **Decreto Presidencial n.º 71/25, de 20 de Março** — Regime Jurídico das Facturas | 20-03-2025, em vigor | Obrigação legal |
| F2 | AGT (comunicado 01-10-2026, via kacennu.ao PDF) | Comunicado sobre preparação para adesão à facturação electrónica | 01-10-2026 | Orientação oficial |
| F3 | AGT / Portal do Contribuinte (quiosqueagt.minfin.gov.ao) | FAQ Facturação Electrónica | v/ 2026 | Orientação oficial |
| F4 | ASSOFT / AGT (github.com/assoft-portugal/SAF-T-AO) | **XSD oficial SAF-T AO `SAFTAO1.01_01.xsd`**, namespace `urn:OECD:StandardAuditFile-Tax:AO_1.01_01`, versão `1.01_01` | 2024-10-16 (modificação) | Especificação técnica oficial |
| F5 | Decreto Presidencial n.º 312/18, de 21 de Dezembro (via PHC) | Regime de Submissão Eletrónica dos Elementos Contabilísticos (SAF-T AO) | 21-12-2018 | Obrigação legal |
| F6 | Decreto Executivo n.º 317/20, de 14 de Dezembro (via PHC) | Alteração à estrutura do SAF-T (AO) | 14-12-2020 | Obrigação legal |
| F7 | EY Angola | Tax Alert — Novo Regime Jurídico das Facturas | 09-04-2025 | Análise qualificada |
| F8 | PLMJ / RVA Advogados | Nota Informativa — Faturação Eletrónica (obrigatoriedade faseada) | 13-10-2026 | Análise qualificada |
| F9 | AGT (via github discussion #256) | Especificações técnicas e estrutura de dados faturação eletrónica (Decreto 71/25) | 08-2025 | Especificação técnica oficial |

**Nota de rigor:** Não foram consultados blogs ou conteúdos comerciais como fundamento jurídico. As referências a LEX.AO/AngoLEX reproduzem o texto integral do Decreto 71/25. O XSD oficial é o da ASSOFT/AGT (repositório oficial). Não foi possível aceder a uma versão consolidada em Diário da República em linha; a fonte primária é o Decreto 71/25 reproduzido por LEX.AO/AngoLEX.

---

## 5. Auditoria da Arquitectura Fiscal

### 5.1 Emissão de facturas
- **Ficheiros:** `src/lib/invoice-service.ts` (`issueInvoice` l:24–423, `issueInvoiceOnce` l:53–400, `issueCreditNote` l:661–684, `issueCreditNoteOnce` l:425–658); `src/lib/invoice-integrity.ts`; `src/lib/invoice-integrity-core.ts`; `src/lib/crypto.ts`; `src/lib/tax.ts`.
- **Modelos:** `Invoice`, `InvoiceItem`, `Customer`, `Tenant`, `InvoiceDraft`, `InvoiceSeries`, `InvoiceChainState`.
- **Regras:** emissão sob `runWithTenant(tenantId)` (RLS context), semáforo distribuído, idempotência por hash, numeração atómica, hash v2 + assinatura RSA-SHA256, transição DRAFT→ISSUED na mesma transação, baixa de stock condicional, auditoria `FT_ISSUED`.
- **Limitações:** sem validação obrigatória de NIF; `seriesCode` hardcoded `'A'`; `documentType` hardcoded `'FT'`; `status`/`type` são `String` (não usam enums); GL posting "fire-and-forget".

### 5.2 Séries documentais
- `InvoiceSeries` PK `[tenantId, seriesCode, documentType, year]`; FK composta `Invoice → InvoiceSeries` (ON DELETE RESTRICT). `seriesCode` fixo `'A'` no código.

### 5.3 Numeração sequencial
- `reserveInvoiceNumber` (invoice-integrity.ts:60–73) faz `UPDATE … lastNumber+1 RETURNING` atómico. Formato `FT <ano>/<NNNN>`.
- **Fragilidade:** sem constraint UNIQUE DB em `(tenantId, number)` na `Invoice`; unicidade depende só da lógica de aplicação.

### 5.4 Exercício fiscal
- `year = issuedAt.getFullYear()`; parte da PK da série. **Sem vínculo** com `AccountingExercise`; sem controlo de ano retroactivo.

### 5.5 Tipos de documentos
- Enum `InvoiceType` (FT, NC, FR); `type` String + `documentType` enum coexistem sem constraint de igualdade. `FR` definido mas não emitido.

### 5.6 Notas de crédito
- `issueCreditNoteOnce`; NC é `Invoice` nova com `type='NC'`, `refInvoiceNumber`, `cancelReason`; original transita ISSUED→ANULADA na mesma transação. Não verifica tipo da original; sem reposição de stock.

### 5.7 Anulação
- **Não existe função standalone de anulação**; acoplada à emissão de NC. `cancelReason` da original nunca é preenchido.

### 5.8 Máquina de estados
- Trigger DB: DRAFT→ISSUED livre; ISSUED→ANULADA (só status); ANULADA terminal (P0006); ISSUED→outro (P0005). `status` é String (sem enum no DB).

### 5.9 Hash documental
- `generateInvoiceHashV2` (invoice-integrity-core.ts:130–180): SHA-256 sobre payload canónico v2 (NFC, chaves ordenadas, decimais expandidos). Inclui `previousHash`, `chainSequence`, `hashVersion`.
- **Fragilidade:** `generateInvoiceHash` v1 (crypto.ts:11–32) permanece exportado (JSON.stringify directo, menos rigoroso).

### 5.10 Encadeamento
- `InvoiceChainState` 1:1 por tenant; `FOR UPDATE` serializa emissões; índice único parcial `(tenantId, chainSequence)`.
- **Fragilidade:** verificação (`invoice-verify.ts`) não valida a cadeia completa (`previousHash[i] == hash[i-1]`).

### 5.11 Snapshots do cliente
- `Invoice.customerName`/`customerNif` (nullable) copiados na emissão; protegidos por trigger. Sem backfill histórico.

### 5.12 Imutabilidade (facturas + itens)
- 5 triggers (1 combinado + 3 específicos InvoiceItem + 1 Invoice), já auditados em 6.2.14.44/45. 69/69 testes PASS.

### 5.13 Registo de auditoria
- `AuditEvent` com cadeia hash por tenant; apenas `FT_ISSUED`/`NC_ISSUED` gravados; cadeia **nunca verificada em leitura**; `actorUserId` nem sempre preenchido.

### 5.14 Isolamento por empresa
- Isolamento **exclusivamente aplicação-nível** (`where: {tenantId}` + `runWithTenant`). **RLS NÃO está habilitado nas tabelas fiscais** (Invoice, Customer, InvoiceItem, InvoiceSeries, InvoiceChainState, AuditEvent, IdempotentRequest). `InvoiceItem` não tem coluna `tenantId`.

---

## 6. Matriz de Conformidade

Estados: CONFORME / PARCIALMENTE CONFORME / NÃO CONFORME / NÃO IMPLEMENTADO / NÃO TESTADO / NÃO CONFIRMADO / DEPENDE DA AGT.

| # | Requisito | Fonte normativa | Implementação | Teste existente | Estado | Lacuna |
|---|-----------|-----------------|---------------|-----------------|--------|--------|
| C1 | Identificação e NIF do emitente | DP 71/25 art. 10 a) | `Tenant.name/nif` + `companyProfileSnapshot` | pdf-generator.test.ts | PARCIALMENTE CONFORME | NIF do emitente no PDF depende de `profile.nif`; não validado |
| C2 | Identificação e NIF do adquirente | DP 71/25 art. 10 a) | `customerName`/`customerNif` snapshot | invoice-verify.test.ts | PARCIALMENTE CONFORME | NIF não obrigatório; sem validação de formato |
| C3 | Numeração sequencial e cronológica por tipo/ano/série | DP 71/25 art. 10 b) | `reserveInvoiceNumber` atómico + `InvoiceSeries` | invoice-concurrency.integration.test.ts | PARCIALMENTE CONFORME | Sem UNIQUE DB `(tenantId, number)`; série fixa 'A' |
| C4 | Discriminação de bens/serviços + quantidades | DP 71/25 art. 10 c) | `InvoiceItem.description/quantity` | pdf-generator.test.ts | CONFORME | — |
| C5 | Preço unitário e total em moeda nacional | DP 71/25 art. 10 d) | `unitPrice/total`, `currency='AOA'` | pdf-generator.test.ts | PARCIALMENTE CONFORME | "estipulação por extenso" não implementada |
| C6 | Taxas de imposto e montante | DP 71/25 art. 10 e) | `taxRate`, `taxTotal`, IVA 14% | tax.ts, pdf-generator.test.ts | CONFORME | — |
| C7 | Motivo de não liquidação do imposto | DP 71/25 art. 10 f) | — | — | NÃO IMPLEMENTADO | Sem campo/flag de isenção com norma legal |
| C8 | Data, hora e local da operação | DP 71/25 art. 10 g) | `issuedAt` (data/hora) | pdf-generator.test.ts | PARCIALMENTE CONFORME | Falta "local" e data de pagamentos antecipados |
| C9 | Redacção em língua portuguesa | DP 71/25 art. 10 h) | Locale pt-AO | — | CONFORME | — |
| C10 | Data de emissão | DP 71/25 art. 10 i) | `issuedAt` | pdf-generator.test.ts | CONFORME | — |
| C11 | Identificação do software validado AGT + hash + certificação | DP 71/25 art. 10 j) | `hash`/`signature` existem; **sem ID de software certificado** | invoice-verify.test.ts | NÃO CONFORME | Falta identificação do software certificado e número de validação no PDF/XML |
| C12 | Nota de crédito com "anulação"/"rectificação" + identificação do documento | DP 71/25 art. 8 n.º 4-5 | `issueCreditNoteOnce` com `refInvoiceNumber`/`cancelReason` | invoice-service (sem teste dedicado) | PARCIALMENTE CONFORME | Sem menção literal "anulação"/"rectificação"; sem prova de conhecimento do adquirente |
| C13 | Emissão por software validado pela AGT | DP 71/25 art. 7 n.º 1, art. 17 | — | — | DEPENDE DA AGT | Software não certificado; não consta da lista AGT |
| C14 | Transmissão em tempo real à AGT | DP 71/25 art. 17 n.º 1, art. 25 | — | — | NÃO IMPLEMENTADO | Sem integração com Plataforma Electrónica AGT |
| C15 | Código digital definido pela AGT (autenticidade/integridade) | DP 71/25 art. 19 n.º 2 | Assinatura RSA interna (não é código AGT) | invoice-verify.test.ts | NÃO CONFIRMADO | Não é o mecanismo oficial AGT |
| C16 | Bloqueio após 60 dias sem comunicação | DP 71/25 art. 17 n.º 5 | — | — | NÃO IMPLEMENTADO | — |
| C17 | Emissão em contingência | DP 71/25 art. 18 | — | — | NÃO IMPLEMENTADO | Sem modo offline/menção "emitido em contingência" |
| C18 | Comunicação de séries usadas/não usadas | DP 71/25 art. 24 n.º 1 c) | — | — | NÃO IMPLEMENTADO | — |
| C19 | Arquivamento/conservação com integridade | DP 71/25 art. 26-27 | Cadeia hash + imutabilidade DB | 6.2.14.44 (69/69) | PARCIALMENTE CONFORME | Sem cópias de segurança verificadas; cadeia não validada em leitura |
| C20 | SAF-T (AO) submetido à AGT | DP 71/25 art. 25; DP 312/18; DE 317/20 | `generate-saft` (namespace PT) | saft-ao.test.ts (grep) | NÃO CONFORME | Namespace errado; sem MasterFiles; sem XSD; sem hash no XML |
| C21 | Acesso da AGT ao software/dados | DP 71/25 art. 22-23 | — | — | NÃO IMPLEMENTADO | Sem funções de acesso controlado/exportação |
| C22 | Documentação técnica do sistema | DP 71/25 art. 22 n.º 3 | Parcial (relatórios de fase) | — | PARCIALMENTE CONFORME | Falta dicionário de dados e ciclos operativos formalizados |
| C23 | Imutabilidade de facturas emitidas | DP 71/25 art. 3 n.º 14 (definição software) | 5 triggers DB | 6.2.14.44 (32/32+14/14) | CONFORME | — |
| C24 | Imutabilidade de itens | DP 71/25 art. 3 n.º 14 | 4 triggers InvoiceItem | 6.2.14.44 (12/12) | CONFORME | — |
| C25 | Numeração não eliminável após emissão | DP 71/25 art. 3 n.º 14 | Trigger `invoice_no_delete` (P0004) | 6.2.14.44 | CONFORME | — |

---

## 7. Auditoria de Assinatura e Integridade

| Aspecto | Implementação | Avaliação |
|---------|---------------|-----------|
| Algoritmo | RSA-SHA256 (RSASSA-PKCS1-v1_5) | Internamente válido; **não é o código digital AGT** (art. 19 n.º 2) |
| Tamanho da chave | 2048 bits nos testes; **não forçado em produção** (depende da PEM) | RISCO MÉDIO — produção pode usar chave fraca |
| Hash | SHA-256 hex, canónico v2 | Sólido |
| Canonicalização | NFC, chaves ordenadas, decimais expandidos, rejeição de undefined | Robusto |
| Campos cobertos | Todos os campos fiscais + `previousHash` + `chainSequence` + `hashVersion` | Abrangente |
| Momento de assinatura | Na emissão (DRAFT→ISSUED) | Correcto |
| Verificação posterior | `verifyInvoiceIntegrity()` (invoice-verify.ts:108–166) | Implementada; suporta v2 |
| Protecção da chave privada | Env var `PRIVATE_KEY` (PKCS#8 PEM); sem HSM/KMS | RISCO CRÍTICO — vazamento compromete todo o histórico |
| Separação privada/pública | `PUBLIC_KEY` tem prioridade; derivação possível | Bom |
| Persistência | `signature` na `Invoice` (nullable) | Presente |
| Documentos históricos | `crypto-revalidation.cjs` (verifica cadeia) | Existe; não integrado em CI |
| Encadeamento | `previousHash`/`chainSequence` por tenant | Implementado; verificação da cadeia **não** validada em leitura |

**Conclusão:** A assinatura RSA interna é tecnicamente sólida mas **não constitui certificação fiscal**. O art. 19 n.º 2 exige "código digital definido pela AGT" — mecanismo distinto e não implementado.

---

## 8. Auditoria SAF-T (AO)

### 8.1 Estado da implementação
- **Ficheiros:** `src/app/api/invoices/generate-saft/route.ts` (com verificação criptográfica), `src/lib/saft-ao.ts` (biblioteca, sem verificação), `src/components/saft-export.tsx` (UI), `src/lib/saft-ao.test.ts` (grep).

### 8.2 Divergências críticas face ao XSD oficial
| Elemento | Oficial SAF-T AO (F4) | Implementação actual | Estado |
|----------|----------------------|----------------------|--------|
| Namespace | `urn:OECD:StandardAuditFile-Tax:AO_1.01_01` | `urn:OEBS:SAF-T:PT:1.04:01` (Portugal) | **NÃO CONFORME** |
| Versão | `1.01_01` | `1.04_01` | **NÃO CONFORME** |
| Estrutura raiz | AuditFile > Header, MasterFiles, GeneralLedgerEntries, SourceDocuments | AuditFile > Header, SourceDocuments | **NÃO CONFORME** |
| MasterFiles | GeneralLedgerAccounts, Customer, Supplier, Product, TaxTable | Ausente | **NÃO CONFORME** |
| SourceDocuments | SalesInvoices, MovementOfGoods, WorkingDocuments, Payments, PurchaseInvoices | Apenas SalesInvoices (parcial) | **NÃO CONFORME** |
| Invoice | InvoiceNo, InvoiceDate, InvoiceType, CustomerID, Line, Tax, DocumentStatus, Hash, HashControl, Period, SourceID, SystemEntryDate | Subconjunto mínimo | **NÃO CONFORME** |
| Hash/HashControl no XML | Exigido | Ausente | **NÃO CONFORME** |
| SoftwareCertificateNumber | Nº real AGT | Placeholder `'000/AGT/2026'` | **NÃO CONFORME** |
| XSD no repositório | `SAFTAO1.01_01.xsd` | Ausente (`**/*.xsd` → 0) | **NÃO CONFORME** |

### 8.3 Classificação SAF-T
- XML estruturalmente válido: **PARCIALMENTE** (bem formado, mas namespace PT).
- XML validado por XSD oficial: **NÃO** (sem XSD, namespace errado).
- XML validado por regras de negócio: **NÃO TESTADO**.
- XML aceite por ferramenta oficial: **NÃO TESTADO**.
- XML aceite pela AGT: **NÃO** (depende da AGT; formato actual incompatível).

---

## 9. Auditoria de Numeração e Cadeia Documental

| Critério | Estado | Evidência |
|----------|--------|-----------|
| Unicidade dos números | PARCIALMENTE | Lógica atómica `reserveInvoiceNumber`; sem UNIQUE DB |
| Sequencialidade | CONFORME | `lastNumber+1` por série/ano |
| Separação por série | PARCIALMENTE | Série fixa 'A'; sem selecção |
| Separação por exercício | CONFORME | `year` na PK da série |
| Concorrência entre emissões | CONFORME | `FOR UPDATE` na `InvoiceChainState` + `UPDATE…RETURNING` |
| Prevenção de duplicações | PARCIALMENTE | Sem UNIQUE `(tenantId, number)` |
| Integridade da cadeia | PARCIALMENTE | Cadeia gravada; não validada em leitura |
| Tratamento de falhas | CONFORME | Retry em deadlock; idempotência |
| Anulações | PARCIALMENTE | Via NC; sem anulação directa |
| Persistência transaccional | CONFORME | Tudo na mesma transação |

**Cenário de duplicação concorrente:** duas emissões concorrentes são serializadas pelo `FOR UPDATE` na `InvoiceChainState` (uma linha por tenant) e pelo `UPDATE…RETURNING` na `InvoiceSeries`. Não foi identificado cenário de duplicação em condições normais. **Não executadas emissões para testar** (conforme regras).

---

## 10. Auditoria dos PDFs

- **Ficheiro:** `src/lib/pdf-generator.ts` (534 linhas, pdfkit, locale pt-AO, timezone Africa/Luanda).
- **Presente:** emitente (nome/NIF), cliente (nome/NIF), número/série, data, linhas (descrição/qtd/preço/IVA/valor), totais, IVA.
- **Ausente face ao art. 10 j) e art. 7 n.º 4-5:**
  - Identificação do software de facturação validado pela AGT.
  - Número de certificação/validação.
  - Código hash.
  - Menção "original" / "2.ª via, em conformidade com a original".
  - Estipulação do total por extenso (art. 10 d).
  - Local da operação (art. 10 g).
- **Coerência PDF vs. dados persistidos:** PDF gerado a partir dos mesmos dados; não há teste de igualdade integral.

---

## 11. Auditoria de Controlo e Rastreabilidade

| Critério | Estado | Nota |
|----------|--------|------|
| Separação de dados entre empresas | PARCIALMENTE | Isolamento só aplicação-nível; **sem RLS** nas tabelas fiscais |
| Controlo de permissões | PARCIALMENTE | `runWithTenant` + `is_admin=false`; sem RBAC fino por operação fiscal |
| Protecção de documentos emitidos | CONFORME | Triggers DB (P0002/P0004/P0005/P0006) |
| Registo de operações relevantes | PARCIALMENTE | Só FT_ISSUED/NC_ISSUED; sem auditoria de rascunhos/alterações |
| Rastreabilidade de anulações | PARCIALMENTE | `cancelReason` só na NC; original sem motivo |
| Rastreabilidade de alterações | PARCIALMENTE | AuditEvent hash-chain; não verificado em leitura |
| Protecção contra manipulação | PARCIALMENTE | Hash+assinatura+triggers; mas RLS ausente e chave em env var |
| Consistência API/BD/PDF | NÃO TESTADO | Sem teste de consistência integral |
| Preservação de documentos históricos | PARCIALMENTE | Sem cópias de segurança verificadas |

**Risco de acesso directo à BD:** como não há RLS nas tabelas fiscais, acesso directo (ou erro de filtro `tenantId`) expõe dados de todos os tenants. **Não executados ataques** (conforme regras).

---

## 12. Lista de Bloqueadores

### Grupo 1 — Bloqueadores legais
| # | Descrição | Gravidade | Evidência | Consequência | Acção necessária | Critério de resolução |
|---|-----------|-----------|-----------|--------------|------------------|-----------------------|
| L1 | Software não certificado pela AGT | Crítica | DP 71/25 art. 7 n.º 1, art. 17; lista AGT | Facturas consideradas não emitidas (art. 35 n.º 3); coimas 7-15% | Submeter software a certificação AGT | Certificado AGT emitido; constar da lista oficial |
| L2 | Sem transmissão em tempo real à AGT | Crítica | DP 71/25 art. 17 n.º 1, art. 25 | Incumprimento; coimas | Integrar com Plataforma Electrónica AGT | Transmissão aceite pela AGT |
| L3 | Sem código digital definido pela AGT | Crítica | DP 71/25 art. 19 n.º 2 | Autenticidade/integridade não garantidas | Implementar mecanismo AGT | Código válido aceite |
| L4 | SAF-T (AO) não conforme | Crítica | DP 71/25 art. 25; DP 312/18; XSD F4 | Rejeição SAF-T; coimas (art. 35 n.º 11-13) | Reescrever SAF-T conforme XSD AO 1.01_01 | XML validado por XSD oficial + aceite AGT |
| L5 | Falta menção software certificado + hash no PDF | Alta | DP 71/25 art. 10 j) | Coima 5% (art. 35 n.º 8 a) | Adicionar ao PDF | PDF contém ID software + hash + certificação |
| L6 | Falta motivo de não liquidação do imposto | Média | DP 71/25 art. 10 f) | Coima 1% (art. 35 n.º 8 b) | Campo de isenção com norma | Campo preenchido quando aplicável |

### Grupo 2 — Bloqueadores técnicos
| # | Descrição | Gravidade | Evidência | Consequência | Acção necessária | Critério de resolução |
|---|-----------|-----------|-----------|--------------|------------------|-----------------------|
| T1 | RLS ausente nas tabelas fiscais | Alta | Ausência de `ENABLE ROW LEVEL SECURITY` em Invoice/Customer/etc. | Isolamento só aplicação; risco de fuga | Habilitar RLS + políticas tenant | RLS activo e testado |
| T2 | Sem validação obrigatória de NIF | Média | invoice-service.ts:113–131 | NIF inválido gravado | Validação de formato NIF | NIF válido ou rejeição |
| T3 | `status`/`type` String sem enum | Média | schema.prisma:1145,1147 | Valores inconsistentes via SQL | Usar enums / CHECK | Enum ou CHECK activo |
| T4 | Sem UNIQUE `(tenantId, number)` | Média | schema.prisma (Invoice) | Risco teórico de duplicação | Constraint UNIQUE | Constraint activa |
| T5 | Hash v1 legado exportado | Baixa | crypto.ts:11–32 | Uso misto | Remover/deprecate v1 | v1 removido |
| T6 | Cadeia hash não validada em leitura | Média | invoice-verify.ts | Tamper não detectado | Função verifyChain | Cadeia validada |
| T7 | Chave privada só em env var | Alta | crypto.ts:3–9 | Vazamento compromete tudo | HSM/KMS | Chave em KMS |
| T8 | Auditoria parcial (só emissão) | Média | audit-log.ts | Sem rastreio de alterações | Alargar cobertura | Auditoria completa |
| T9 | Sem anulação directa; `cancelReason` só na NC | Média | invoice-service.ts:616–619 | Rasto de anulação incompleto | Função anular + motivo na original | Anulação com motivo |
| T10 | Sem modo de contingência | Média | DP 71/25 art. 18 | Incumprimento em falha | Modo offline + menção | Contingência implementada |

### Grupo 3 — Bloqueadores documentais
| # | Descrição | Gravidade | Evidência | Consequência | Acção necessária | Critério de resolução |
|---|-----------|-----------|-----------|--------------|------------------|-----------------------|
| D1 | XSD oficial SAF-T AO ausente no repo | Alta | `**/*.xsd` → 0 | Sem validação estrutural | Incluir `SAFTAO1.01_01.xsd` | XSD no repo + validação |
| D2 | Sem dicionário de dados formal | Média | DP 71/25 art. 22 n.º 3 e) | AGT não consegue aferir | Documento de dicionário | Dicionário publicado |
| D3 | Sem procedimentos de contingência documentados | Média | DP 71/25 art. 18 | Incumprimento | Procedimento escrito | Procedimento aprovado |
| D4 | Sem evidência de cópias de segurança | Média | DP 71/25 art. 22 n.º 6 | Risco de perda | Backup verificado | Backup testado |

### Grupo 4 — Bloqueadores institucionais
| # | Descrição | Gravidade | Evidência | Consequência | Acção necessária | Critério de resolução |
|---|-----------|-----------|-----------|--------------|------------------|-----------------------|
| I1 | Certificação AGT do software | Crítica | DP 71/25 art. 7, art. 17 | Sem certificação = não emitidas | Processo oficial AGT | Certificado emitido |
| I2 | Homologação da série 'A' junto da AGT | Alta | DP 71/25 art. 24 n.º 1 c) | Séries não comunicadas = não emitidas | Comunicar séries | Séries registadas |
| I3 | Validação do mecanismo de assinatura/código digital | Crítica | DP 71/25 art. 19 | Mecanismo não aceite | Submeter a AGT | Aprovação AGT |
| I4 | Aceite do ficheiro SAF-T pela AGT | Crítica | DP 71/25 art. 25 | Rejeição | Submeter para validação | Aceite formal |

---

## 13. Roadmap de Conformidade

| Fase | Objecto | Dependências | Prioridade |
|------|---------|--------------|------------|
| R1 | Correcções legais e funcionais (NIF obrigatório, menções art. 10, anulação directa, motivo não liquidação) | — | Alta |
| R2 | Habilitar RLS nas tabelas fiscais + testes de isolamento | — | Alta |
| R3 | Incluir XSD oficial `SAFTAO1.01_01.xsd` e reescrever SAF-T AO conforme | R1 | Crítica |
| R4 | Implementar código digital AGT (art. 19) e transmissão em tempo real | I3 | Crítica |
| R5 | Testes automatizados de conformidade (PDF, SAF-T, numeração, cadeia) | R1-R3 | Alta |
| R6 | Testes de integridade e segurança (cadeia, RLS, chaves) | R2 | Alta |
| R7 | Preparação documental (dicionário de dados, procedimentos, backups) | — | Média |
| R8 | Processo oficial de certificação/validação AGT | R1-R7, I1-I4 | Crítica |

**Nenhuma das acções acima foi implementada nesta fase.**

---

## 14. Limitações

1. Não foi possível aceder a uma versão consolidada do Decreto 71/25 em Diário da República em linha; a fonte primária é a reprodução por LEX.AO/AngoLEX (texto integral).
2. Não foi obtida a lista oficial de softwares certificados pela AGT (link externo não verificado nesta fase).
3. Não foi executada validação SAF-T contra XSD (ausência de XSD no repo e proibição de escritas).
4. Não foram executadas emissões de teste (proibido).
5. Não foi medida performance da duplicação de triggers (herdado de 6.2.14.45).
6. Especificações técnicas de faturação electrónica (AGT, 08-2025) não foram descarregadas integralmente; referência via discussion #256.

---

## 15. Conclusão Executiva

O Machine Facturas possui uma **base fiscal tecnicamente sólida**: numeração atómica, cadeia de hashes, assinatura RSA-SHA256, imutabilidade DB (69/69 testes), snapshots de cliente e auditoria hash-chain. Contudo, **não está preparado para validação oficial pela AGT** por:

- **Ausência de certificação AGT** do software (bloqueador legal crítico — facturas seriam consideradas não emitidas).
- **SAF-T (AO) não conforme** (namespace português `PT:1.04:01` em vez de `AO_1.01_01`; sem MasterFiles; sem XSD; sem hash).
- **Ausência de transmissão em tempo real** e de código digital AGT.
- **PDF incompleto** face ao art. 10 j) (sem ID de software certificado, hash, menção "original").
- **RLS ausente** nas tabelas fiscais (isolamento só aplicação-nível).
- **Sem modo de contingência**, sem comunicação de séries, sem anulação directa com motivo.

Estas lacunas são **documentadas, reais e acedíveis**, não hipotéticas. Nenhuma funcionalidade existente foi transformada em conformidade legal presumida.

---

## 16. Classificação Final

### C — NÃO PREPARADO

Existem lacunas técnicas e legais importantes que impedem a preparação para validação oficial: ausência de certificação AGT, SAF-T não conforme, ausência de transmissão electrónica e de código digital AGT, e PDF incompleto. A base técnica é sólida, mas não suficiente para avançar para o processo oficial sem as correcções e certificações listadas.

---

## 17. Condições de Encerramento

| Condição | Estado |
|----------|--------|
| Production não foi acedido | ✅ |
| Preview não sofreu escritas | ✅ |
| Nenhuma migration foi executada | ✅ |
| Nenhuma factura foi emitida | ✅ |
| Nenhum dado foi alterado | ✅ |
| Nenhuma chave privada foi exposta | ✅ |
| Nenhum ficheiro funcional foi modificado | ✅ |
| Nenhuma credencial foi exposta | ✅ |
| Branch e HEAD permanecem inalterados | ✅ (`9de42ac`, `feat/visual-identity-phase1`) |
| Working tree preservado (excepto relatório e evidências) | ✅ |