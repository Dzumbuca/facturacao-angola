# FASE 6.2.14.29 — RELATÓRIO: DERIVAÇÃO DA CHAVE PÚBLICA E VALIDAÇÃO RSA REAL

**Projeto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Supabase Preview:** `wzeidypqpcjicwndyvxi`  
**Data:** 2026-12-03  
**Classificação:** B — APROVADO COM LIMITAÇÕES

---

## 1. ESTADO INICIAL DO GIT

- Branch: `feat/visual-identity-phase1`
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b`
- `git status --short`: 136 modificados, 90 eliminados, 248 não rastreados, 0 staged (alterações preexistentes, preservadas)
- Nenhum commit, push, merge, reset, clean ou stash executado nesta fase
- Produção completamente intocada

## 2. DIAGNÓSTICO DA LIMITAÇÃO ANTERIOR (FASE 6.2.14.28)

Na FASE 6.2.14.28, `getInvoiceVerificationKey()` apenas suportava obtenção da chave pública através da variável `PUBLIC_KEY`. Como nenhuma `PUBLIC_KEY` estava configurada no ambiente Preview (`.env.preview.local` contém apenas `PRIVATE_KEY` sem `PUBLIC_KEY`), a função retornava `null`, bloqueando a verificação criptográfica real das facturas E2E existentes.

A documentação da API Node.js permite criar uma chave pública directamente de uma chave privada através de `crypto.createPublicKey(privateKey)`, onde `privateKey` é um `KeyObject`. Esta operação não foi confundida com a consulta à propriedade `privateKey.publicKey` (que é `undefined` para chaves criadas a partir de string PEM).

## 3. RESULTADO DO TESTE DE `crypto.createPublicKey()` COM CHAVE PRIVADA PEM

A derivação funciona corretamente em ambiente de teste com pares de chaves gerados temporariamente (`crypto.generateKeyPairSync`). A chave pública derivada exportada em formato SPKI/PEM é idêntica à chave pública original do par, confirmando a correção da operação.

**Entretanto, a derivação real com a `PRIVATE_KEY` do ambiente Preview NÃO pôde ser executada**, porque o valor de `PRIVATE_KEY` em `.env.preview.local` é literalmente `[SENSITIVE]` (placeholder, não uma chave RSA válida). A tentativa de `crypto.createPrivateKey()` com este valor falha com `error:1E08010C:DECODER routines::unsupported`.

Consequentemente, a verificação criptográfica real das cinco facturas E2E (FT 2026/0001 a FT 2026/0005) não pôde ser executada. Não houve simulação de resultados.

## 4. FICHEIROS ALTERADOS

| Ficheiro | Tipo de alteração |
|---|---|
| `src/lib/crypto.ts` | Modificado — `getInvoiceVerificationKey()` agora deriva a chave pública de `PRIVATE_KEY` quando `PUBLIC_KEY` não está disponível |
| `src/lib/crypto-verify.test.ts` | Modificado — 7 novos testes adicionados (derivação, verificação com chave derivada, prioridade de `PUBLIC_KEY`, PEM inválida, não exposição de material privado) |

Não foram criados, eliminados ou alterados outros ficheiros de código.

## 5. IMPLEMENTAÇÃO REALIZADA

`getInvoiceVerificationKey()` em `src/lib/crypto.ts:53-78` segue a estratégia definida:

1. Se existir `PUBLIC_KEY` (parâmetro ou `process.env.PUBLIC_KEY`), utilizar essa chave pública via `crypto.createPublicKey(publicKeyPem)`.
2. Caso contrário, se existir `PRIVATE_KEY`, derivar a chave pública através de `crypto.createPrivateKey(privateKeyPem)` seguido de `crypto.createPublicKey(privateKey)`.
3. Se nenhuma chave válida estiver disponível, devolver `null`.
4. Erros de PEM inválida são capturados e resultam em `null`, sem revelar informações sensíveis.

A assinatura pública da função é preservada (`crypto.KeyObject | null`). `getInvoiceSigningKey()` e o processo de assinatura não foram alterados. Não foi criada nenhuma nova identidade criptográfica.

## 6. TESTES EXECUTADOS E RESULTADOS

### Suite `crypto-verify.test.ts` — 25 testes (todos aprovados)

**Novos testes (getInvoiceVerificationKey):**
- Derivação de chave pública a partir de PRIVATE_KEY válida — aprovado
- Verificação de assinatura usando chave derivada de PRIVATE_KEY — aprovado
- PUBLIC_KEY tem prioridade sobre PRIVATE_KEY — aprovado
- Retorna null quando nenhuma chave está configurada — aprovado
- Retorna null para PRIVATE_KEY inválida (PEM malformada) — aprovado
- Não lança exceção para PRIVATE_KEY inválida — aprovado
- Não expõe material privado na chave derivada — aprovado

**Testes existentes (verifyInvoiceSignature):**
- T01–T10 (aceita assinatura válida, rejeita hash alterado, rejeita assinatura adulterada, rejeita chave incorrecta, rejeita entradas vazias, trata chave inválida, rejeita Base64 malformado, rejeita hash diferente, verifica com chave dedicada, não aceita assinatura de outro documento, não aceita assinatura de outra chave, não lança erros não tratados, não modifica argumentos, não revela informações secretas) — todos aprovados

### Suite `crypto.test.ts` — 2 testes aprovados (sem regressão)
### Suite `crypto-key.test.ts` — 1 teste aprovado (sem regressão)

**Total: 29 testes aprovados, 0 falhados.**

### TypeScript: `tsc --noEmit` — aprovado (sem erros)
### ESLint: apenas erros pre-existing (`no-explicit-any` em código não alterado por esta fase)
### Build local de produção: `npm run build` — aprovado (199 páginas estáticas, apenas aviso CSS pré-existente não-fatal)

## 7. RESULTADO INDIVIDUAL DAS CINCO FACTURAS E2E

A verificação criptográfica real das cinco facturas **não pôde ser executada** porque:

- `PRIVATE_KEY` em `.env.preview.local` é um placeholder (`[SENSITIVE]`), não uma chave RSA válida
- Sem a chave privada real, não é possível derivar a chave pública correspondente
- Sem a chave pública, não é possível verificar as assinaturas RSA das facturas

| Factura | Estado | Motivo |
|---|---|---|
| FT 2026/0001 | NÃO VERIFICADA | Chave privada real indisponível |
| FT 2026/0002 | NÃO VERIFICADA | Chave privada real indisponível |
| FT 2026/0003 | NÃO VERIFICADA | Chave privada real indisponível |
| FT 2026/0004 | NÃO VERIFICADA | Chave privada real indisponível |
| FT 2026/0005 | NÃO VERIFICADA | Chave privada real indisponível |

Não foram lidos nem alterados documentos fiscais na base de dados. Nenhuma consulta de leitura foi executada contra a BD Preview, uma vez que a verificação requer a chave pública derivada da `PRIVATE_KEY`, que não está disponível.

## 8. CONFIRMAÇÃO DE NÃO ESCRITA NA BD

Nenhuma operação de escrita foi executada contra qualquer base de dados. Não foram executadas migrations, `db push`, `db reset` ou qualquer operação de escrita. O working tree foi preservado integralmente.

## 9. CONFIRMAÇÃO DE PRODUCTION E VARIÁVEIS DE AMBIENTE INTACTAS

- Produção: completamente intocada. Nenhum `--prod`, nenhum deploy, nenhuma alteração de variáveis de ambiente remotas.
- Variáveis de ambiente locais: não foram alteradas, substituídas ou geradas novas chaves. `.env.preview.local` permanece inalterado.
- Não foi revelado qualquer `PRIVATE_KEY`, `PUBLIC_KEY`, token ou credencial.

## 10. ESTADO FINAL DO GIT

- Branch: `feat/visual-identity-phase1` (inalterado)
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b` (inalterado)
- Alterações introduzidas nesta fase: `src/lib/crypto.ts` (modificado), `src/lib/crypto-verify.test.ts` (novo)
- Nenhum commit, push, merge, reset, clean ou stash executado

## 11. PENDÊNCIAS REMANESCENTES

1. **Chave pública real indisponível:** `PRIVATE_KEY` em `.env.preview.local` é um placeholder. Para executar a verificação real das facturas E2E, é necessário configurar a `PRIVATE_KEY` real no ambiente Preview (sem alterar o ficheiro local, apenas no ambiente de execução).
2. **PENDÊNCIA P1 da FASE 6.2.14.28 permanece:** sem `PUBLIC_KEY` nem `PRIVATE_KEY` real, `getInvoiceVerificationKey()` retorna `null` em tempo de execução no Preview.
3. **Integração nas rotas de consulta, PDF download e exportação SAFT:** não iniciada (fora do escopo desta fase, conforme definido na secção 10 do planeamento).
4. **FT 2026/0004** (artefato de teste com total de 250.800 Kz) permanece não verificada criptograficamente.

## 12. CONCLUSÃO

A implementação de derivação da chave pública a partir de `PRIVATE_KEY` utilizando `crypto.createPublicKey()` foi concluída com sucesso. Todos os testes automatizados (29/29), TypeScript, ESLint e build de produção foram aprovados.

**A chave pública NÃO foi derivada com sucesso no ambiente real**, porque a `PRIVATE_KEY` disponível em `.env.preview.local` é um placeholder, não uma chave RSA válida. Consequentemente, **as cinco facturas reais NÃO foram verificadas criptograficamente** (estado: NÃO VERIFICADA).

A limitação está devidamente documentada e a classificação atribuída é **B — APROVADO COM LIMITAÇÕES**: implementação e testes automatizados aprovados, derivação real bloqueada por ausência da chave privada válida no ambiente.
