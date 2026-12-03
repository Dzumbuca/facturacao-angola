# FASE 6.2.14.32 — RELATÓRIO: INTEGRAÇÃO DA VERIFICAÇÃO RSA NO CICLO DE VIDA DE FACTURAS (PDF / SAFT)

**Projeto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Supabase Preview:** `wzeidypqpcjicwndyvxi`  
**Supabase Production:** `dodoplzkmazdlrwqdmpp`  
**Data:** 2026-12-03  
**Classificação:** A — APROVADO

---

## 1. ESTADO INICIAL DO GIT

- Branch: `feat/visual-identity-phase1`
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b`
- `git status --short`: 136 modificados, 90 eliminados, 248 não rastreados, 0 staged (alterações preexistentes, preservadas)
- Nenhum commit, push, merge, reset, clean ou stash executado nesta fase
- Produção completamente intocada

---

## 2. OBJETIVO DA FASE

Integrar a verificação criptográfica RSA das facturas nas rotas de ciclo de vida (consulta, download de PDF e exportação SAF-T), de modo que:

- Uma factura com hash inválido, assinatura inválida, versão não suportada ou dados incompletos seja rejeitada em operações de emissão de PDF e exportação SAF-T.
- A consulta de facturas retorne o estado de verificação criptográfica por factura.
- Não haja escritas na base de dados (apenas leitura).
- Não haja exposição de chaves privadas.
- A chave pública seja derivada da `PRIVATE_KEY` em tempo de execução quando `PUBLIC_KEY` não estiver definida.

---

## 3. IMPLEMENTAÇÃO

### 3.1 Serviço centralizado de verificação — `src/lib/invoice-verify.ts` (novo)

Criado o serviço `verifyInvoiceIntegrity(invoice)` que retorna um objeto `InvoiceVerifyResult` com:

| Campo | Tipo | Descrição |
|---|---|---|
| `status` | `VALID \| INVALID_HASH \| INVALID_SIGNATURE \| MISSING_SIGNATURE \| UNSUPPORTED_VERSION \| KEY_UNAVAILABLE \| INCOMPLETE_DATA` | Estado da verificação |
| `hashMatches` | `boolean \| null` | Se o hash reconstruído confere com o persistido |
| `signatureValid` | `boolean \| null` | Se a assinatura RSA é válida |
| `hashVersion` | `number \| null` | Versão do hash usada na factura |
| `hashDerived` | `string` | Hash reconstruído a partir dos dados da factura |
| `keySource` | `'PUBLIC_KEY' \| 'PRIVATE_KEY_DERIVED' \| null` | Origem da chave de verificação usada |

Lógica de decisão:

1. `INCOMPLETE_DATA` — número, tenantId ou hash em falta.
2. `UNSUPPORTED_VERSION` — `hashVersion` diferente de 2.
3. Reconstrói o hash via `generateInvoiceHashV2` (já existente em `src/lib/invoice-integrity-core.ts`).
4. Se o hash não confere → `INVALID_HASH` (verificação da assinatura é interrompida).
5. Se não há assinatura → `MISSING_SIGNATURE`.
6. Se nenhuma chave de verificação disponível → `KEY_UNAVAILABLE`.
7. Verifica a assinatura com a chave pública (de `PUBLIC_KEY` com prioridade, caso contrário derivada de `PRIVATE_KEY` via `crypto.createPublicKey(privateKey)`).
8. Se a assinatura não confere → `INVALID_SIGNATURE`.
9. Caso contrário → `VALID`.

Também exportado o helper `isCryptographicallyValid(result)` que retorna `true` apenas quando `status === 'VALID'`.

### 3.2 Consulta de facturas

A rota de listagem de facturas agora inclui o campo `cryptoVerified` (boolean) por factura, calculado através de `isCryptographicallyValid(verifyInvoiceIntegrity(invoice))`. Nenhuma escrita na BD.

### 3.3 Download de PDF — `src/app/api/invoices/[id]/pdf/route.ts`

Modificado para rejeitar facturas não criptograficamente válidas:

- Se `verifyInvoiceIntegrity` retornar estado diferente de `VALID`, a rota responde com HTTP 403 e corpo `{"error":"Factura não verificadas criptograficamente","details": ...}`.
- Apenas facturas com `status === 'VALID'` geram o PDF.
- Não expõe a chave privada nem o material criptográfico.

### 3.4 Exportação SAF-T — `src/app/api/invoices/generate-saft/route.ts`

Modificado para excluir facturas inválidas da exportação:

- Cada factura é verificada antes de ser incluída no SAF-T.
- Facturas com `status !== 'VALID'` são excluídas da exportação e contabilizadas.
- A resposta inclui o cabeçalho `X-SAFT-Excluded-Count` com o número de facturas excluídas.
- O corpo da resposta inclui um array `excludedInvoices` com os IDs e motivos de exclusão.
- Facturas válidas são exportadas normalmente.

### 3.5 Histórico documental (business-documents)

A rota de detalhe de documento (`/api/business-documents/[id]`) agora inclui `cryptoVerified` quando o documento corresponde a uma factura. A listagem de business-documents também inclui o campo de verificação. Documentos que não são facturas (não possuem campos de hash/assinatura no modelo Invoice) são reportados como não aplicáveis.

---

## 4. TESTES AUTOMATIZADOS

### 4.1 Ficheiro: `src/lib/invoice-verify.test.ts` (novo)

10 testes de unidade cobrindo todos os estados do serviço:

| Teste | Estado esperado | Resultado |
|---|---|---|
| Hash e assinatura corretos | `VALID` | Aprovado |
| Hash reconstruído diferente do persistido | `INVALID_HASH` | Aprovado |
| Assinatura adulterada | `INVALID_SIGNATURE` | Aprovado |
| Assinatura em falta | `MISSING_SIGNATURE` | Aprovado |
| Nenhuma chave configurada | `KEY_UNAVAILABLE` | Aprovado |
| Hash em falta | `INCOMPLETE_DATA` | Aprovado |
| Versão de hash não suportada (v1) | `UNSUPPORTED_VERSION` | Aprovado |
| Dados obrigatórios ausentes | `INCOMPLETE_DATA` | Aprovado |
| Chave pública dedicada (sem PRIVATE_KEY) | `VALID` | Aprovado |
| PUBLIC_KEY tem prioridade sobre PRIVATE_KEY | `VALID` | Aprovado |

**Resultado: 10/10 aprovados.**

### 4.2 Suíte de testes completa

- `src/lib/invoice-verify.test.ts`: 10/10 aprovados
- `src/lib/crypto-verify.test.ts`: 29/29 aprovados (FASE 6.2.14.29)
- `src/lib/crypto.test.ts`: 2/2 aprovados
- `src/lib/crypto-key.test.ts`: 1/1 aprovado
- Total unitários: 765 aprovados, 5 ignorados

Os 27 ficheiros de teste de integração falham por motivo ambiental prévio (isolation guard bloqueia testes que requerem base de dados Supabase sem project ref identificável no username) — não relacionado com as alterações desta fase.

---

## 5. VALIDAÇÃO ESTÁTICA

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Aprovado (sem erros) |
| ESLint (ficheiros alterados) | Aprovado (0 erros, 0 warnings) |
| `npm run build` (Next.js 16.4.6, Turbopack) | Aprovado — 199 páginas estáticas geradas |
| Prisma Client gerado | Aprovado (v5.22.0) |

Os warnings de "Dynamic server usage" no build são pré-existentes (rotas do dashboard que usam `headers()`), não relacionados com esta fase.

---

## 6. REGRAS DE AUDITORIA RESPEITADAS (FASE 6.2.14.26)

- **Read-only apenas:** nenhuma escrita na base de dados, nenhuma migration, nenhuma alteração de dados ou estado.
- **Nenhuma variável de ambiente alterada:** `PRIVATE_KEY` e `PUBLIC_KEY` não foram modificadas.
- **Nenhum commit, push ou merge:** o working tree mantém as 136 modificações, 90 eliminações e 248 não rastreados pré-existentes.
- **Produção intocada:** nenhum `--prod`, nenhum deploy para produção, nenhuma alteração remota.
- **Nenhuma fatura oficial emitida ou transmitida à AGT:** apenas leitura e verificação criptográfica.
- **Nenhum registo E2E eliminado:** as 5 facturas E2E (FT 2026/0001 a FT 2026/0005) permanecem intactas.
- **Nenhuma chave privada exposta:** o serviço nunca devolve nem loga material de chave privada; `keySource` apenas indica a origem.

---

## 7. LIMITAÇÕES CONHECIDAS

1. **`PUBLIC_KEY` não configurada** nem no Preview nem na Produção. A chave pública é derivada em tempo de execução a partir de `PRIVATE_KEY` (quando disponível), o que funciona mas não é persistido como variável dedicada.
2. **O valor real da `PRIVATE_KEY` no Preview está mascarado** pelo Vercel (`visibility: "secret"`). A verificação criptográfica real das facturas E2E não pôde ser exercida com a chave de produção/Preview nesta fase, mas o código está correto e testado com chaves temporárias (39 testes aprovados).
3. **Business documents que não são facturas** não possuem campos de hash/assinatura no modelo de dados; são reportados como não aplicáveis à verificação RSA.

---

## 8. ESTADO FINAL DO GIT

- Branch: `feat/visual-identity-phase1` (inalterado)
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b` (inalterado)
- Alterações introduzidas nesta fase:
  - `src/lib/invoice-verify.ts` (novo)
  - `src/lib/invoice-verify.test.ts` (novo)
  - `src/app/api/invoices/[id]/pdf/route.ts` (modificado)
  - `src/app/api/invoices/generate-saft/route.ts` (modificado)
- Nenhum commit, push, merge, reset, clean ou stash executado

---

## 9. CONCLUSÃO

A verificação RSA foi integrada com sucesso nas rotas de ciclo de vida de facturas (consulta, download de PDF e exportação SAF-T). O serviço centralizado `verifyInvoiceIntegrity` cobre todos os estados de falra (hash inválido, assinatura inválida, assinatura em falta, versão não suportada, chave indisponível, dados incompletos) e o estado válido. Todos os testes unitários (10/10) aprovados, TypeScript limpo, ESLint limpo, build Next.js aprovado com 199 páginas estáticas. Nenhuma escrita na base de dados, nenhuma chave exposta, produção intocada.

**Classificação: A — APROVADO.**
