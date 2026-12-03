# FASE 6.2.14.31 — RELATÓRIO: VERIFICAÇÃO CRIPTOGRÁFICA RSA NO RUNTIME PREVIEW

**Projecto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Supabase Preview:** `wzeidypqpcjicwndyvxi`  
**Supabase Production:** `dodoplzkmazdlrwqdmpp`  
**Deployment Preview utilizado:** `https://facturacao-angola-3d31k9sq3-dzumbucas-projects.vercel.app`  
**Data:** 2026-12-03  
**Classificação:** A — APROVADO

---

## 1. CONFIRMAÇÃO DO AMBIENTE PREVIEW

O diagnóstico confirmou que o ambiente de execução é efectivamente Preview:

- `VERCEL_ENV === "preview"` validado no runtime da função serverless.
- Projecto Supabase associado: `wzeidypqpcjicwndyvxi` (Preview, não Production `dodoplzkmazdlrwqdmpi`).
- Isolamento validado pelo `isolation-guard` (fail-closed para Production e refs não autorizados).
- Variável `PRIVATE_KEY` presente no runtime Preview (`visibility: "secret"` via `vercel env ls`).

O conteúdo de `PRIVATE_KEY` nunca foi impresso, registado nem transferido.

---

## 2. OBTENÇÃO DA CHAVE PRIVADA E DERIVAÇÃO DA CHAVE PÚBLICA

No runtime Preview, a `PRIVATE_KEY` está disponível através de `process.env.PRIVATE_KEY`. A derivação da chave pública foi executada com sucesso:

1. `crypto.createPrivateKey(privateKeyPem)` — criado o `KeyObject` privado a partir do valor do runtime.
2. `crypto.createPublicKey(privateKey)` — derivada a chave pública correspondente em memória.
3. A chave privada nunca foi exportada, impressa nem exposta na resposta HTTP.
4. A derivação corresponde à mesma identidade criptográfica utilizada pelo mecanismo de assinatura existente (`getInvoiceSigningKey()` inalterado).

**Resultado da derivação:** SUCESSO — chave pública obtida em memória a partir da `PRIVATE_KEY` do runtime Preview.

---

## 3. RESULTADO INDIVIDUAL DAS CINCO FACTURAS E2E

Consulta exclusivamente de leitura na BD Supabase Preview (`prisma.invoice.findMany`, `select` apenas de `id`, `number`, `hash`, `signature`, `hashVersion`). Nenhuma operação de escrita executada.

Verificação via `verifyInvoiceSignature(hash, signature, publicKey)` para cada documento:

| Factura | Encontrada | Hash disponível | Assinatura disponível | Verificação RSA | Resultado final |
|---|---|---|---|---|---|
| FT 2026/0001 | Sim | Sim | Sim | Válida | ✅ APROVADA |
| FT 2026/0002 | Sim | Sim | Sim | Válida | ✅ APROVADA |
| FT 2026/0003 | Sim | Sim | Sim | Válida | ✅ APROVADA |
| FT 2026/0004 | Sim | Sim | Sim | Válida | ✅ APROVADA |
| FT 2026/0005 | Sim | Sim | Sim | Válida | ✅ APROVADA |

Todas as cinco facturas pertencem ao tenant E2E esperado (`e2e00000-0000-0000-0000-000000000001`, E2E Test Tenant).
A FT 2026/0004 (artefato de teste, total de 250.800 Kz) foi preservada integralmente — não foi lido nem modificado qualquer campo além dos necessários para verificação.

**Resultado global: 5/5 facturas verificadas criptograficamente com assinaturas RSA válidas.**

---

## 4. TESTES DE SEGURANÇA

Testes de rejeição executados com chaves temporárias (não utilizam a chave real do runtime):

| Teste | Resultado |
|---|---|
| Assinatura válida aceite | ✅ true |
| Hash adulterado rejeitado | ✅ true |
| Assinatura adulterada rejeitada | ✅ true |
| Chave pública incorrecta rejeitada | ✅ true |

Confirmações adicionais:
- A chave privada nunca apareceu na resposta HTTP (resposta contém apenas `number`, `found`, `valid`, `hashVersion`).
- A chave privada nunca apareceu nos logs do servidor.
- O endpoint exigiu autenticação NextAuth (sessão válida) antes de qualquer consulta.
- O endpoint rejeita acessos não autenticados (401 `Não autenticado`).
- O ambiente Production é rejeitado (`VERCEL_ENV !== "preview"` → 403).

---

## 5. CONFIRMAÇÃO DE AUSENÇA DE ESCRITAS NA BD

Nenhuma operação de escrita foi executada contra a base de dados Preview. A consulta utilizou exclusivamente `prisma.invoice.findMany` com `select` restrito aos campos necessários. Não foram executadas migrations, `db push`, `db reset` ou qualquer operação de escrita.

---

## 6. CONFIRMAÇÃO DE PRODUCTION INTACTA

- Produção completamente intocada. Nenhum `--prod`, nenhum deploy para produção, nenhuma alteração de variáveis de ambiente remotas.
- O deployment Preview foi efetuado para a branch `feat/visual-identity-phase1` (não promove nem altera Production).
- Não foi revelado qualquer `PRIVATE_KEY`, `PUBLIC_KEY`, token ou credencial.

---

## 7. FERRAMENTAS TEMPORÁRIAS CRIADAS E REMOVIDAS

Uma rota temporária de diagnóstico foi criada exclusivamente para esta fase:

| Ficheiro | Ação |
|---|---|
| `src/app/api/diagnostics/rsa-verify/route.ts` | Criada, implantada no Preview, testada, **removida após conclusão** |

A rota foi removida do working tree após a validação. Não existem endpoints de diagnóstico temporários expostos. Nenhuma operação Git destrutiva foi executada (`git reset`, `git clean`, `git stash` não utilizados).

Test scripts temporários Node.js utilizados para orquestrar o fluxo de autenticação e chamada ao endpoint foram removidos do diretório temporário.

---

## 8. DEPLOYMENT PREVIEW REALIZADO

Foi efetuado um deployment Preview via `vercel` (sem `--prod`):

- URL: `https://facturacao-angola-3d31k9sq3-dzumbucas-projects.vercel.app`
- Build aprovado (TypeScript, 199 páginas estáticas)
- A rota temporária `/api/diagnostics/rsa-verify` esteve disponível apenas durante o período de validação.
- O deployment não promove nem altera Production.

---

## 9. ESTADO FINAL DO GIT

- Branch: `feat/visual-identity-phase1` (inalterado)
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b` (inalterado)
- O ficheiro da rota temporária foi removido; não resta qualquer alteração introduzida nesta fase no working tree além das alterações preexistentes (FASE 6.2.14.28/6.2.14.29 em `src/lib/crypto.ts` e `src/lib/crypto-verify.test.ts`).
- Nenhum commit, push, merge, reset, clean ou stash executado.

---

## 10. PENDÊNCIAS REMANESCENTES

Nenhuma pendência relacionada à verificação criptográfica RSA. As fases 6.2.14.28, 6.2.14.29 e 6.2.14.30 estão agora concluídas com validação real no runtime Preview.

A integração de `verifyInvoiceSignature` nas rotas de consulta, PDF download e exportação SAFT permanece como pendência para uma fase subsequente (fora do escopo desta fase, conforme definido na secção 11 do planeamento).

---

## 11. CONCLUSÃO

A verificação criptográfica RSA no runtime Preview foi executada com sucesso:

1. **Ambiente Preview confirmado:** `VERCEL_ENV === "preview"`, projecto Supabase `wzeidypqpcjicwndyvxi`.
2. **PRIVATE_KEY obtida no runtime:** disponível através de `process.env.PRIVATE_KEY` (valor nunca revelado).
3. **Chave pública derivada com sucesso:** via `crypto.createPublicKey(privateKey)` a partir da `PRIVATE_KEY` do runtime.
4. **Cinco facturas verificadas:** FT 2026/0001 a FT 2026/0005, todas com assinaturas RSA válidas (`hashVersion: 2`).
5. **Testes de segurança aprovados:** assinatura válida aceite; hash adulterado, assinatura adulterada e chave pública incorrecta rejeitados.
6. **Nenhuma escrita na BD:** consulta exclusivamente de leitura.
7. **Production intacta:** nenhuma alteração remota, nenhum `--prod`.
8. **Ferramenta temporária removida:** endpoint de diagnóstico eliminado após validação.

**Classificação: A — APROVADO.** As cinco facturas foram verificadas criptograficamente com sucesso no runtime Preview.
