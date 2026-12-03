# FASE 6.2.14.47 — Auditoria Normativa Complementar e Especificações Técnicas da Facturação Electrónica AGT

**Data:** 2026-12-03  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Última fase:** 6.2.14.46 (Classificação C — Não Preparado)  
**Natureza:** Investigação normativa e auditoria técnica exclusivamente de leitura.  
**Classificação final:** B — ESPECIFICAÇÕES PARCIALMENTE IDENTIFICADAS

---

## 1. Identificação do Projecto

| Item | Valor |
|------|-------|
| Projecto | Machine Facturas |
| Repositório | Dzumbuca/facturacao-angola |
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Fase | 6.2.14.47 |

---

## 2. Estado Git Inicial e Final

### Inicial

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` ✅ |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` ✅ |
| `git diff --cached --name-only` (staged) | 0 ficheiros |
| `git diff --name-only` (unstaged) | 249 ficheiros (preexistentes) |
| `git ls-files --others --exclude-standard` (untracked) | 1166 ficheiros (preexistentes) |

### Final

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` ✅ (inalterado) |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` ✅ (inalterado) |

**Confirmado:** Working tree preservado. Nenhuma alteração funcional.

---

## 3. Fontes Oficiais Consultadas

| # | Fonte | Documento | Data / Versão | Natureza |
|---|-------|-----------|---------------|----------|
| O1 | **Diário da República I Série n.º 159** (PDF oficial `ucm.minfin.gov.ao`) | **Decreto Executivo n.º 683/25, de 22 de Agosto** — Estrutura de dados de software, modelo de facturação electrónica e especificações técnicas e procedimentais | DR 22-08-2025, p. 19164-19228; entrada em vigor +30 dias (≈21/22-09-2025) | Diploma legal primário |
| O2 | **Portal do Parceiro AGT** (`portaldoparceiro.minfin.gov.ao/doc-agt/faturacao-electronica/1/`) | Documentação oficial da API de Facturação Electrónica (serviços, payloads, autenticação, JWS) | schemaVersion 1.2 | Documentação técnica oficial |
| O3 | EY Angola | Tax Alert — Estrutura de dados do software e modelo de facturação electrónica | 2025 | Análise qualificada |
| O4 | KPMG Angola | Tax News — Estrutura de dados de software | 2025-09 | Análise qualificada |
| O5 | Thomson Reuters / Pagero | Regulatory update — Angola eInvoicing | 2025-09-18 | Análise qualificada |
| O6 | LookupTax | E-Invoicing in Angola / Angola VAT guidelines | 2026-11-15 | Análise qualificada (cita Anexos I-III) |
| O7 | SAP Community (Crimson Technology Partners) | Be eInvoicing compliant in Angola | 2025-10-08 | Análise qualificada |
| O8 | AGT (comunicado) | Comunicado sobre preparação adesão facturação electrónica | 01-10-2026 | Orientação oficial |
| O9 | GitHub `anvimaa/agt-fe-sdk` | SDK não-oficial (referência de endpoints) | v0.0.1 | Referência (não normativa) |

**Limitação documental registada:** O PDF integral do DE 683/25 (DR 159/2025, ~64 KB por página, 65 páginas) excede o limite de 5 MB para leitura directa nesta ferramenta. Os Anexos I, II e III foram reconstruídos a partir de: (a) citações verificáveis do DR no LookupTax (com remissão a páginas 19193/19194), (b) documentação oficial do Portal do Parceiro AGT (O2), e (c) SDK de referência (O9). **Não foi inventado nenhum campo.** Onde a fonte primária não pôde ser lida integralmente, a conclusão é marcada como PARCIALMENTE IDENTIFICADA.

---

## 4. Estrutura Técnica Encontrada (Modelo de Facturação Electrónica)

### 4.1 Modelo de validação
- **Modelo:** *validação a posteriori* (post-clearance). Os documentos são emitidos e entregues ao adquirente **sem validação prévia** da AGT; a validação é feita **posteriormente** com base em regras pré-estabelecidas de controlo (DE 683/25, Anexo II, citado em O6).
- **Fluxo:** software certificado → transmite JSON à AGT → AGT regista (devolve `requestID`) → processa → resultado (V/I) consultável via `obterEstado`. AGT **não** envia a factura ao destinatário; o emissor envia-a após aprovação.

### 4.2 Formato e comunicação
- **Formato:** JSON (não UBL/CII/Peppol). Arquitectura REST, chamadas síncronas POST (DE 683/25, Anexo III).
- **Autenticação:** HTTP Basic Auth (username/password emitidos pela AGT ao produtor de software).
- **Assinatura:** JWS (JSON Web Signature) RS256.

### 4.3 Serviços REST (Anexo III) — 7 serviços
| Serviço | Endpoint (base `/sigt/fe/v1/`) | Função |
|---------|-------------------------------|--------|
| `registarFactura` | `/registarFactura` | Registar facturas (máx. 30 por chamada) |
| `obterEstado` | `/obterEstado` | Obter estado de validação de um pedido |
| `listarFacturas` | `/listarFacturas` | Listar facturas de um período |
| `consultarFactura` | `/consultarFactura` | Consultar dados de uma factura |
| `solicitarSerie` | `/solicitarSerie` | Pedir nova série de numeração |
| `listarSeries` | `/listarSeries` | Listar séries do emissor |
| `validarDocumento` | `/validarDocumento` | Confirmar/rejeitar documento (adquirente) |

- **Base URLs:** produção `https://sifp.minfin.gov.ao`; homologação/teste `https://sifphml.minfin.gov.ao` (O2, O9).
- **Comunicação assíncrona:** devolve `requestID`; consulta via polling (`obterEstado`); callback futuro.

### 4.4 Campos obrigatórios do pedido de registo (Anexo I) — `registarFactura`
| Campo | Tipo | Obrig. | Descrição | Corresp. Machine Facturas |
|-------|------|--------|-----------|---------------------------|
| `schemaVersion` | string | Sim | Versão do schema (ex. "1.2") | ❌ Ausente |
| `submissionUUID` | string (UUID) | Sim | GUID único por emissor | ❌ Ausente (usa idempotência interna) |
| `taxRegistrationNumber` | string(15) | Sim | NIF do contribuinte | ⚠️ `Tenant.nif` (existe) |
| `submissionTimeStamp` | string ISO 8601 | Sim | Timestamp UTC | ⚠️ `issuedAt` (formato difere) |
| `softwareInfo.softwareInfoDetail.productId` | string | Sim | Nome do software | ❌ Ausente |
| `softwareInfo.softwareInfoDetail.productVersion` | string | Sim | Versão do software | ❌ Ausente |
| `softwareInfo.softwareInfoDetail.softwareValidationNumber` | string | Sim | Nº certificação AGT | ❌ Ausente |
| `softwareInfo.jwsSoftwareSignature` | string(256) | Sim | JWS do produtor | ❌ Ausente |
| `numberOfEntries` | integer | Sim | Nº documentos no lote | ❌ Ausente |
| `documents[]` | array | Sim | Documentos | ⚠️ `Invoice` (modelo difere) |
| `jwsSignature` | string | Sim | JWS do pedido | ❌ Ausente |

### 4.5 Campos do documento (`documents[]`)
| Campo | Tipo | Obrig. | Descrição | Corresp. Machine Facturas |
|-------|------|--------|-----------|---------------------------|
| `documentNo` | string | Sim | Nº do documento (formato SAF-T AO) | ⚠️ `Invoice.number` (formato `FT 2026/0001` difere) |
| `documentStatus` | string(1) | Sim | N/S/A/R/C (ver 4.6) | ⚠️ `status` (DRAFT/ISSUED/ANULADA, mapeamento difere) |
| `jwsDocumentSignature` | string | Sim | JWS do documento (chave do emissor) | ❌ Ausente (usa RSA-SHA256 interno) |
| `documentDate` | date | Sim | Data do documento | ✅ `issuedAt` |
| `documentType` | string(2) | Sim | FT/FR/VD/NC/ND | ⚠️ `documentType` (enum FT/NC/FR; faltam VD/ND) |
| `eacCode` | string | Sim | Código actividade económica (CAE) | ❌ Ausente |
| `systemEntryDate` | datetime | Sim | Data/hora entrada no sistema | ❌ Ausente |
| `customerTaxID` | string | Sim | NIF do adquirente | ⚠️ `customerNif` (pode ser null) |
| `customerCountry` | string(2) | Sim | País do adquirente (ISO 3166) | ❌ Ausente |
| `companyName` | string | Sim | Nome do adquirente | ✅ `customerName` |
| `lines[]` | array | Sim | Linhas | ⚠️ `InvoiceItem` (mapeamento parcial) |
| `documentTotals` | object | Sim | Totais | ✅ `subTotal/taxTotal/total` |
| `withholdingTaxList[]` | array | Cond. | Retenções na fonte | ❌ Ausente |

### 4.6 `documentStatus` (estados documentais)
| Valor | Significado |
|-------|-------------|
| N | Normal |
| S | Auto-facturação |
| A | Anulado |
| R | Documento de resumo |
| C | Documento de correcção (rejeitado previamente, `rejectedDocumentNo`) |

### 4.7 `documentCancelReason` (motivos de anulação — art. 8 n.º 8-9 DP 71/25)
| Valor | Significado |
|-------|-------------|
| 1 | Anulada por incorrecta identificação do adquirente |
| (outros) | Conforme legislação (n.º 5-9 art. 8) |

### 4.8 Linhas (`lines[]`)
| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| `lineNumber` | integer | Sim | Nº da linha (incremento 1) |
| `productCode` | string | Sim | Código do produto |
| `productDescription` | string | Sim | Descrição |
| `quantity` | number | Sim | Quantidade |
| `unitOfMeasure` | string | Sim | Unidade |
| `unitPrice` | number | Sim | Preço unitário |
| `unitPriceBase` | number | Cond. | Preço base |
| `debitAmount` / `creditAmount` | number | Cond. | Valor (um só) |
| `taxes[]` | array | Sim | Impostos |
| `settlementAmount` | number | Cond. | Acordo |

### 4.9 `taxes[]`
| Campo | Descrição |
|-------|-----------|
| `taxType` | IVA / IS / IEC / CEOC / NS |
| `taxCountryRegion` | ISO 3166-1-alpha-2 ou `AO-CAB` |
| `taxCode` | NOR/INT/RED/ISE/OUT (IVA); ISE (IS/IEC) |
| `taxBase` | Base tributável |
| `taxPercentage` | Taxa % |
| `taxAmount` | Valor fixo (IS) |
| `taxContribution` | Imposto calculado (arredondado para cima ao cêntimo) |
| `taxExemptionCode` | Código isenção (Anexos 6.4/6.5/6.6) — obrigatório se ISE/NS |

### 4.10 `documentTotals`
| Campo | Descrição |
|-------|-----------|
| `taxPayable` | Total imposto |
| `netTotal` | Total sem imposto |
| `grossTotal` | Total com imposto |
| `currency` | Objecto (só se != AOA): `currencyCode`, `currencyAmount`, `exchangeRate` |

---

## 5. Gestão de Séries (Artigo 4.º DE 683/25)

### 5.1 Regras oficiais
- **As séries são geradas pela AGT** (art. 4.º DE 683/25): "as séries utilizadas pelos contribuintes que emitem facturas em softwares de facturação electrónica são geradas pela Administração Geral Tributária."
- **Pedido de série:** serviço `solicitarSerie` com `seriesYear`, `documentType`, `establishmentNumber`, `seriesContingencyIndicator` (N/C).
- **Resposta:** `seriesFEResult { authorizedQuantity, firstAuthorized, lastAuthorized }` — a AGT atribui um **intervalo autorizado** de numeração.
- **Associação:** série associada a contribuinte + estabelecimento + software + ano + tipo de documento.
- **Séries não utilizadas / descontinuação:** geridas pela AGT; não comunicadas pelo contribuinte (a comunicação de séries do art. 24 n.º 1 c) DP 71/25 é substituída pela geração AGT no modelo electrónico).

### 5.2 Comparação com Machine Facturas
| Elemento | Machine Facturas | Modelo AGT | Lacuna |
|----------|------------------|------------|--------|
| Geração da série | Interna (`InvoiceSeries`, `lastNumber`) | AGT (`solicitarSerie`) | **Série não vem da AGT** |
| Formato | `FT 2026/0001` | Formato SAF-T AO (com código série AGT) | **Formato difere** |
| Intervalo autorizado | Ilimitado (incremento livre) | `authorizedQuantity`/`firstAuthorized`/`lastAuthorized` | **Sem controlo de intervalo** |
| Associação a estabelecimento | Não (tenant genérico) | `establishmentNumber` | **Sem estabelecimento** |
| Contingência | Não | `seriesContingencyIndicator` | **Sem contingência** |
| `seriesCode` | Fixo `'A'` | Série AGT dinâmica | **Fixo vs. dinâmico** |

### 5.3 O que precisará mudar futuramente (sem alterar agora)
- Substituir geração interna por consumo de `solicitarSerie`/`listarSeries`.
- Guardar `authorizedQuantity`/`firstAuthorized`/`lastAuthorized` e controlar o intervalo.
- Mapear `seriesCode` para o código de série AGT.
- Adicionar `establishmentNumber`.
- Adaptar formato de `number` ao formato SAF-T AO.

---

## 6. Integração com a Plataforma AGT

### 6.1 Mecanismos documentados (O2 — Portal do Parceiro)
| Aspecto | Especificação |
|---------|---------------|
| Protocolo | REST/JSON, POST síncrono |
| Autenticação | HTTP Basic Auth (credenciais emitidas ao produtor) |
| Credenciais | Obtidas via email `produtores.dfe.dcrr.agt@minfin.gov.ao` (Nome + NIF da empresa) |
| Assinatura | JWS RS256 (3 níveis: `jwsSoftwareSignature`, `jwsSignature`, `jwsDocumentSignature`) |
| Identificação do produtor | `softwareInfo.softwareInfoDetail` + `softwareValidationNumber` |
| Identificação do software | `productId` + `productVersion` |
| Identificação do contribuinte | `taxRegistrationNumber` + Basic Auth |
| Payload | JSON (ver secção 4) |
| Resposta | `requestID` (maxlength 15) + `errorList` |
| Código de aceitação | `requestID` → `obterEstado` → `resultCode` (0/1/2/7/8/9) |
| Consulta de estado | `obterEstado` (polling) |
| Reenvio | Idempotência por `submissionUUID`/`requestID` (pedido duplicado devolve mesmo `requestID`) |
| Tratamento de indisponibilidade | `resultCode` 7 (prematuridade/repetição), 8 (em curso), 9 (cancelado) |
| Comunicação periódica do produtor | **Não detalhada publicamente** — DEPENDE DE DOCUMENTAÇÃO AGT |
| Bloqueio após 60 dias | DP 71/25 art. 17 n.º 5 — **sem procedimento técnico público** |

### 6.2 Distinção de mecanismos (não são o mesmo)
| Mecanismo | Canal | Periodicidade |
|-----------|-------|---------------|
| Transmissão de facturas | `registarFactura` (REST) | Tempo real |
| Comunicação periódica do produtor | Não documentado | Bimestral (art. 17 n.º 4) |
| Comunicação de séries | `solicitarSerie`/`listarSeries` | Por pedido |
| Exportação SAF-T | Ficheiro XML (contabilidade) | Anual (até 10 Abril, art. 24 n.º 1 e) |
| Consulta de documentos | `consultarFactura`/`listarFacturas` | Ad-hoc |

### 6.3 Classificação de integração
- Endpoints, métodos, autenticação, payloads, respostas: **IDENTIFICADOS** (fonte oficial O2).
- Comunicação periódica do produtor: **DEPENDE DE DOCUMENTAÇÃO DA AGT**.
- Procedimento de bloqueio 60 dias: **DEPENDE DE DOCUMENTAÇÃO DA AGT**.
- **Nenhuma ligação foi realizada à plataforma** (conforme regras).

---

## 7. Código Digital AGT (Artigo 19.º n.º 2 DP 71/25)

### 7.1 Mecanismo oficial (DE 683/25, Anexo I/II, via O2/O6)
A autenticidade, integridade e não-repúdio são garantidos por **três assinaturas JWS RS256**:
1. **`jwsSoftwareSignature`** — assinatura do **produtor de software** (chave privada do produtor) sobre os dados do software; transporta `softwareValidationNumber`.
2. **`jwsSignature`** — assinatura da **requisição** (chave do emissor/contribuinte).
3. **`jwsDocumentSignature`** — assinatura do **documento** (chave privada do emissor) sobre: `documentNo`, `taxRegistrationNumber`, `documentType`, `documentDate`, `customerTaxID`, `customerCountry`, `companyName`, `documentTotals`.

- **Chaves:** descarregadas do Portal do Contribuinte (Chave Pública e Chave Privada) após adesão.
- **QR code:** o PDF/representação legível deve incluir QR code para conferência de autenticidade.

### 7.2 Comparação com a assinatura RSA-SHA256 interna
| Aspecto | Machine Facturas | Modelo AGT |
|---------|------------------|------------|
| Algoritmo | RSA-SHA256 (PKCS#1 v1.5) | JWS RS256 (mesma família) |
| Chave | `PRIVATE_KEY` env var (interna) | Chave do emissor + chave do produtor (emitidas AGT) |
| Estrutura | Assinatura simples sobre hash | 3 assinaturas JWS encadeadas |
| Certificação | Nenhuma | `softwareValidationNumber` (obrigatório) |
| Validação AGT | Não | Sim (via `obterEstado`) |
| QR code | Não | Sim |

**Conclusão:** A assinatura RSA-SHA256 interna **não substitui** o código digital AGT. É tecnicamente compatível em algoritmo, mas faltam: chaves emitidas pela AGT, `softwareValidationNumber`, estrutura JWS tripla, e QR code.

---

## 8. Distinção SAF-T (AO) vs Facturação Electrónica

| Critério | SAF-T (AO) | Facturação Electrónica AGT |
|----------|-----------|----------------------------|
| Diploma | DP 312/18 + DE 317/20 | DP 71/25 + DE 683/25 |
| Formato | XML | JSON |
| XSD | `SAFTAO1.01_01.xsd` (namespace `urn:OECD:StandardAuditFile-Tax:AO_1.01_01`) | Schema JSON (Anexo I) |
| Estrutura | AuditFile > Header, MasterFiles, GeneralLedgerEntries, SourceDocuments | Pedido REST com `documents[]` |
| Periodicidade | Anual (até 10 Abril) | Tempo real |
| Finalidade | Exportação contabilística/fiscal | Transmissão de facturas |
| Validação | XSD + regras | JWS + `obterEstado` |

### 8.1 Aplicabilidade do XSD `SAFTAO1.01_01.xsd`
- **Aplicável apenas à exportação SAF-T contabilística** (ficheiro XML anual).
- **NÃO aplicável** à transmissão de facturas electrónicas (que é JSON/REST).
- Proveniência: repositório oficial **ASSOFT/AGT** (`github.com/assoft-portugal/SAF-T-AO`), XSD oficial do Governo de Angola (doc:Author = AGT), versão 1.01_01, modificação 2024-10-16. **Estado de publicação:** Desenvolvimento (doc:Status = Development) — a AGT pode ter versão mais recente; confirmar junto da AGT.
- **Não classificar como oficial apenas por estar no GitHub** — a proveniência é ASSOFT/AGT (parceria oficial), mas o estado "Development" exige confirmação de versão em vigor.

### 8.2 Não reutilizar namespace português
- `src/lib/saft-ao.ts` usa `urn:OEBS:SAF-T:PT:1.04:01` (Portugal) — **errado** para AO.
- Namespace correcto AO: `urn:OECD:StandardAuditFile-Tax:AO_1.01_01`.

---

## 9. Calendário e Aplicabilidade Legal

### 9.1 Entrada em vigor do DE 683/25
- Publicação: DR I Série n.º 159, 22-08-2025.
- **Entrada em vigor:** 30 dias após publicação → **21/22 de Setembro de 2025** (art. 6.º).
- AGT anunciou (informalmente) início prático a **1 de Outubro de 2025**, com **período transitório até 1 de Janeiro de 2026** (O5, O7).

### 9.2 Contribuintes abrangidos
| Período | Abrangidos | Fonte |
|---------|-----------|-------|
| 2026 (1 Jan – 31 Dez) | Grandes Contribuintes + Fornecedores do Estado | DP 71/25 art. 37; O8 |
| A partir de 2027 (1 Jan) | Regimes Geral + Simplificado do IVA | DP 71/25 art. 37; O8 |
| Regime de Exclusão | Não obrigados; adesão voluntária | DP 71/25 art. 16 n.º 2 |
| ≥ 25M Kz | Factura electrónica obrigatória (independentemente do regime) | DP 71/25 art. 38 |

### 9.3 Obrigações dos produtores de software
- Software certificado pela AGT (art. 7, art. 17).
- Comunicar actividade e valor global de vendas a cada 2 meses (art. 17 n.º 4).
- Bloquear emissão após 60 dias sem comunicação (art. 17 n.º 5).
- Informar AGT de quem comprou / software activo (art. 22 n.º 7).

### 9.4 Diferença: facturação electrónica obrigatória vs. software certificado (transitório)
- **Facturação electrónica obrigatória:** sujeita à fase (2026 grandes contribuintes; 2027 restantes).
- **Software certificado:** requisito para emitir facturas electrónicas; durante o transitório, contribuintes não abrangidos podem continuar com software não certificado (mas facturas electrónicas só via software certificado).
- Não generalizar obrigações de grandes contribuintes para todos.

---

## 10. Comparação com Machine Facturas (Matriz)

| Requisito oficial | Diploma/anexo | Implementação actual | Lacuna | Prioridade |
|-------------------|---------------|----------------------|--------|------------|
| Séries geradas pela AGT | DE 683/25 art. 4 | `InvoiceSeries` interna, `seriesCode='A'` | Série não vem da AGT | Crítica |
| Intervalo autorizado | DE 683/25 Anexo I (`solicitarSerie`) | Ilimitado | Sem controlo de intervalo | Alta |
| Numeração formato SAF-T AO | DE 683/25 Anexo I | `FT 2026/0001` | Formato difere | Alta |
| Modelo documental JSON | DE 683/25 Anexo I | Modelo Prisma relacional | JSON não gerado | Crítica |
| `documentStatus` N/S/A/R/C | DE 683/25 Anexo I | DRAFT/ISSUED/ANULADA | Mapeamento incompleto | Alta |
| `documentType` FT/FR/VD/NC/ND | DE 683/25 Anexo I | FT/NC/FR | Faltam VD/ND | Média |
| Assinatura JWS tripla | DE 683/25 Anexo I/II | RSA-SHA256 simples | Sem JWS | Crítica |
| Código digital AGT | DP 71/25 art. 19 | Assinatura interna | Não é código AGT | Crítica |
| Transmissão REST tempo real | DE 683/25 Anexo III | — | Não implementado | Crítica |
| Confirmação `requestID`/`obterEstado` | DE 683/25 Anexo III | — | Não implementado | Crítica |
| Contingência | DP 71/25 art. 18 | — | Não implementado | Alta |
| Comunicação periódica produtor | DP 71/25 art. 17 n.º 4 | — | Não implementado | Média |
| SAF-T (AO) XML conforme | DP 312/18; XSD AO | Namespace PT | Namespace errado | Crítica |
| Identificação do software | DE 683/25 Anexo I | — | Ausente | Crítica |
| Certificação AGT | DP 71/25 art. 7/17 | — | Não certificado | Crítica |
| Arquivo 5 anos | DP 71/25 art. 26 | Cadeia hash (parcial) | Sem backup verificado | Média |
| QR code no PDF | DE 683/25 (Anexo II) | — | Ausente | Alta |
| `eacCode` (CAE) | DE 683/25 Anexo I | — | Ausente | Média |
| Retenções na fonte | DE 683/25 Anexo I | — | Ausente | Média |

---

## 11. Arquitectura Futura Proposta (sem implementação)

```
┌─────────────────────────────────────────────────────────────┐
│                  MACHINE FACTURAS (actual)                    │
│  Emissão → Hash v2 → Assinatura RSA → Persistência (Prisma)  │
│  [preservar até existir documentação AGT suficiente]          │
└───────────────────────────┬─────────────────────────────────┘
                            │ (adaptador)
┌───────────────────────────▼─────────────────────────────────┐
│              AGT E-INVOICING ADAPTER (novo)                   │
│  1. AGTCommunicationAdapter                                   │
│     - Basic Auth + JWS RS256 (software + request + document)  │
│     - 7 serviços REST (registar/obterEstado/listar/consultar/  │
│       solicitarSerie/listarSeries/validarDocumento)           │
│  2. OfficialSeriesManager                                     │
│     - Consome solicitarSerie/listarSeries                     │
│     - Guarda authorizedQuantity/first/last                    │
│     - Substitui geração interna (futuramente)                 │
│  3. TransmissionStateManager                                  │
│     - Estados: PENDING → SENT → ACCEPTED/VALID/INVALID/REJECTED│
│     - requestID + resultCode + documentStatusList             │
│  4. AGTResponseStore                                          │
│     - Persiste requestID, resultCode, erros, timestamps       │
│  5. IdempotencyLayer                                          │
│     - submissionUUID (UUID v4) por emissor                    │
│  6. FailureHandler                                            │
│     - resultCode 7/8/9 → retry/backoff                        │
│  7. ContingencyMode                                           │
│     - Offline + menção "emitido em contingência"              │
│  8. DigitalCodeService                                        │
│     - jwsSoftwareSignature / jwsSignature / jwsDocumentSignature│
│  9. DocumentValidator (JSON schema Anexo I)                   │
│ 10. CommunicationAuditLog                                     │
│     - Cadeia hash de todas as comunicações AGT                │
└─────────────────────────────────────────────────────────────┘
```

**Princípios:**
- Preservar emissão actual até documentação AGT suficiente.
- Não propor endpoints fictícios — usar apenas os 7 serviços documentados (O2).
- Adaptador isolado; emissão interna não acoplada.
- Toda a comunicação auditada.

---

## 12. Dependências Externas

| # | Dependência | Estado |
|---|-------------|--------|
| E1 | Certificação AGT do software (`softwareValidationNumber`) | Pendente — processo oficial AGT |
| E2 | Credenciais Basic Auth (produtor) | Pendente — email AGT |
| E3 | Chaves pública/privada do contribuinte | Pendente — Portal do Contribuinte |
| E4 | Séries AGT (`solicitarSerie`) | Pendente — integração |
| E5 | Documentação de comunicação periódica do produtor | DEPENDE DE DOCUMENTAÇÃO AGT |
| E6 | Procedimento de bloqueio 60 dias | DEPENDE DE DOCUMENTAÇÃO AGT |
| E7 | Versão em vigor do XSD SAF-T AO | A confirmar (estado "Development") |
| E8 | Lista oficial de softwares certificados | A consultar |

---

## 13. Conclusão

O DE 683/25 (DR 159/2025) e a documentação oficial do Portal do Parceiro AGT (O2) permitem identificar com rigor o modelo de facturação electrónica: **JSON/REST, validação a posteriori, 7 serviços, JWS RS256 tripla, séries geradas pela AGT, QR code**. As especificações estão **parcialmente identificadas** — o PDF integral do DR (Anexos I-III) não pôde ser lido directamente (limite 5 MB), mas os campos, serviços e regras foram reconstruídos de fontes oficiais verificáveis (O2) e citações do DR (O6), sem invenção.

O Machine Facturas está **longe de compatível**: modelo relacional vs. JSON, série interna vs. AGT, assinatura simples vs. JWS tripla, sem transmissão, sem certificação, SAF-T com namespace errado. A arquitectura futura proposta isola a integração AGT sem comprometer a emissão actual.

---

## 14. Classificação Final

### B — ESPECIFICAÇÕES PARCIALMENTE IDENTIFICADAS

As especificações técnicas principais (serviços, payloads, autenticação, JWS, séries, calendário) foram identificadas a partir da documentação oficial do Portal do Parceiro AGT e citações verificáveis do DR. Contudo, o texto integral dos Anexos I-III do DE 683/25 não pôde ser lido directamente (limite de 5 MB), e alguns procedimentos (comunicação periódica do produtor, bloqueio 60 dias, versão em vigor do XSD) dependem de documentação AGT adicional. Não há contradições normativas não resolvidas; há lacunas de acesso documental.

---

## 15. Encerramento

| Condição | Estado |
|----------|--------|
| Production não foi acedido | ✅ |
| Preview não sofreu escritas | ✅ |
| Nenhuma factura foi emitida | ✅ |
| Nenhuma comunicação foi enviada à AGT | ✅ |
| Nenhuma migration foi executada | ✅ |
| Nenhum código funcional foi alterado | ✅ |
| Nenhuma credencial foi exposta | ✅ |
| Branch e HEAD inalterados | ✅ (`9de42ac`, `feat/visual-identity-phase1`) |
| Working tree preservado (excepto relatório e evidências) | ✅ |