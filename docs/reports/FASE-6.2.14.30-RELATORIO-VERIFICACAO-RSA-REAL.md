# FASE 6.2.14.30 — RELATÓRIO: DIAGNÓSTICO DA CHAVE RSA REMOTA E VERIFICAÇÃO DAS FACTURAS E2E

**Projeto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Supabase Preview:** `wzeidypqpcjicwndyvxi`  
**Supabase Production:** `dodoplzkmazdlrwqdmpp`  
**Deployment Preview:** `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`  
**Data:** 2026-12-03  
**Classificação:** B — APROVADO COM LIMITAÇÕES

---

## 1. ESTADO INICIAL DO GIT

- Branch: `feat/visual-identity-phase1`
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b`
- `git status --short`: 136 modificados, 90 eliminados, 248 não rastreados, 0 staged (alterações preexistentes, preservadas)
- Nenhum commit, push, merge, reset, clean ou stash executado nesta fase
- Produção completamente intocada

## 2. ESTADO DAS VARIÁVEIS PREVIEW (SEM VALORES SECRETOS)

Utilizando `vercel env pull` para um ficheiro temporário (posteriormente eliminado) e `vercel env ls --json` para inspecionar a configuração remota:

### Variáveis de ambiente configuradas no Preview (apenas nomes)

As seguintes variáveis estão definidas no ambiente Preview (valores não revelados):

`APP_URL`, `AUTH_TRUST_HOST`, `CRON_SECRET`, `DATABASE_URL`, `DIRECT_URL`, `EMAIL_FROM`, `EMAIL_FROM_NAME`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GROQ_API_KEY`, `NEXTAUTH_DEBUG`, `NEXTAUTH_SECRET`, `NEXT_PUBLIC_ENABLE_GOOGLE_LOGIN`, `NEXT_TELEMETRY_DISABLED`, `NODE_ENV`, `NX_DAEMON`, `PIN_PEPPER`, `PRIVATE_KEY`, `SMTP_FROM`, `SMTP_HOST`, `SMTP_PASSWORD`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `STORAGE_BUCKET`, `TURBO_CACHE`, `TURBO_DOWNLOAD_LOCAL_ENABLED`, `TURBO_REMOTE_ONLY`, `TURBO_RUN_SUMMARY`, `VERCEL`, `VERCEL_ENV`, `VERCEL_GIT_COMMIT_AUTHOR_LOGIN`, `VERCEL_GIT_COMMIT_AUTHOR_NAME`, `VERCEL_GIT_COMMIT_MESSAGE`, `VERCEL_GIT_COMMIT_REF`, `VERCEL_GIT_COMMIT_SHA`, `VERCEL_GIT_PREVIOUS_SHA`, `VERCEL_GIT_PROVIDER`, `VERCEL_GIT_PULL_REQUEST_ID`, `VERCEL_GIT_REPO_ID`, `VERCEL_GIT_REPO_OWNER`, `VERCEL_GIT_REPO_SLUG`, `VERCEL_OIDC_TOKEN`, `VERCEL_TARGET_ENV`, `VERCEL_URL`

### Detalhes da PRIVATE_KEY no Preview

| Campo | Valor |
|---|---|
| Chave | `PRIVATE_KEY` |
| Tipo | `sensitive` |
| Visibilidade | `secret` |
| Target | `["preview"]` |
| Valor presente na resposta da API | Não (mascarado por ser `visibility: "secret"`) |

### Detalhes da PUBLIC_KEY

| Campo | Valor |
|---|---|
| Chave | `PUBLIC_KEY` |
| Presente no Preview | Não |
| Presente na Produção | Não |

## 3. RESULTADO DA OBTENÇÃO DA PRIVATE_KEY

A variável `PRIVATE_KEY` está configurada no ambiente Preview remoto. No entanto:

- `vercel env pull` escreve `[SENSITIVE]` como placeholder para variáveis com `visibility: "secret"` — o valor real não é obtido.
- `vercel env ls --json` não devolve o campo `value` para `PRIVATE_KEY` (marcada como `visibility: "secret"`).
- Não existe qualquer mecanismo read-only disponível (Vercel CLI ou API) que permita obter o valor real de uma variável de ambiente marcada como secreta.
- O ficheiro local `.env.preview.local` contém `PRIVATE_KEY=[SENSITIVE]` — placeholder, não uma chave RSA válida.

**Conclusão:** Não foi possível obter o valor real da `PRIVATE_KEY`. Sem o valor real, não é possível criar o `KeyObject` privado via `crypto.createPrivateKey()` e, consequentemente, não é possível derivar a chave pública via `crypto.createPublicKey(privateKey)`.

## 4. RESULTADO DA DERIVAÇÃO DA CHAVE PÚBLICA

Não executado. A derivação requer o valor real da `PRIVATE_KEY`, que não está acessível por nenhum mecanismo read-only. A implementação de código em `src/lib/crypto.ts` (FASE 6.2.14.29) está correta e testada com chaves temporárias, mas não pode ser exercida com a chave real do ambiente Preview.

Não foi configurada `PUBLIC_KEY` remotamente, conforme as regras da fase.

## 5. RESULTADO INDIVIDUAL DAS CINCO FACTURAS E2E

A verificação criptográfica real das cinco facturas **não pôde ser executada** porque:

- O valor real da `PRIVATE_KEY` não está acessível (mascarado pelo Vercel como `visibility: "secret"`).
- Sem a chave privada real, não é possível derivar a chave pública correspondente.
- Sem a chave pública, não é possível verificar as assinaturas RSA das facturas.
- `PUBLIC_KEY` não está configurada no ambiente Preview.

| Factura | Estado | Motivo |
|---|---|---|
| FT 2026/0001 | NÃO VERIFICADA | Chave privada real indisponível |
| FT 2026/0002 | NÃO VERIFICADA | Chave privada real indisponível |
| FT 2026/0003 | NÃO VERIFICADA | Chave privada real indisponível |
| FT 2026/0004 | NÃO VERIFICADA | Chave privada real indisponível |
| FT 2026/0005 | NÃO VERIFICADA | Chave privada real indisponível |

Nenhuma consulta de leitura foi executada contra a base de dados Preview, uma vez que a verificação requer a chave pública derivada da `PRIVATE_KEY`, que não está disponível. Nenhum documento foi lido, alterado, emitido ou anulado.

## 6. TESTES CRIPTOGRÁFICOS REALIZADOS

Os testes de unidade implementados na FASE 6.2.14.29 foram mantidos e aprovados (29/29):

- Derivação de chave pública a partir de PRIVATE_KEY válida (chave temporária)
- Verificação de assinatura usando chave derivada de PRIVATE_KEY
- PUBLIC_KEY tem prioridade sobre PRIVATE_KEY
- Retorna null quando nenhuma chave está configurada
- Retorna null para PRIVATE_KEY inválida (PEM malformada)
- Não lança exceção para PRIVATE_KEY inválida
- Não expõe material privado na chave derivada
- T01–T10 de `verifyInvoiceSignature` (aceita/rejeita assinaturas, hashes, chaves incorretas, entradas inválidas)

Esses testes validam a implementação de código, mas não exercitam a chave real do ambiente Preview.

## 7. CONFIRMAÇÃO DE AUSENÇA DE ESCRITAS NA BD

Nenhuma operação de escrita foi executada contra qualquer base de dados. Não foram executadas migrations, `db push`, `db reset` ou qualquer operação de escrita. Não foram lidos registros da tabela `Invoice` na Preview (a verificação requer a chave pública, indisponível).

## 8. CONFIRMAÇÃO DE PRODUCTION INTACTA

- Produção: completamente intocada. Nenhum `--prod`, nenhum deploy, nenhuma alteração de variáveis de ambiente remotas.
- Não foi revelado qualquer `PRIVATE_KEY`, `PUBLIC_KEY`, token ou credencial.
- O ficheiro temporário criado para o `vercel env pull` foi eliminado após uso.

## 9. ESTADO FINAL DO GIT

- Branch: `feat/visual-identity-phase1` (inalterado)
- HEAD: `9de42ac1238094ccfe0a9bce4e35b2654634571b` (inalterado)
- Nenhuma alteração introduzida nesta fase no working tree
- Nenhum commit, push, merge, reset, clean ou stash executado

## 10. PENDÊNCIAS REMANESCENTES

1. **Chave privada real inacessível por meios read-only:** A `PRIVATE_KEY` existe no Preview mas o seu valor é mascarado pelo Vercel (`visibility: "secret"`). Não há forma read-only de obter o valor real. Para executar a verificação criptográfica das facturas E2E, seria necessário aceder ao valor da `PRIVATE_KEY` através de um mecanismo com permissão de leitura de segredos (ex.: acesso direto ao dashboard da Vercel com permissões adequadas, ou variável disponibilizada localmente pelo administrador).
2. **PUBLIC_KEY não configurada:** Nem no Preview nem na Produção. Mesmo que a `PRIVATE_KEY` fosse obtida, a derivaria só seria possível em tempo de execução (não persistida).
3. **FT 2026/0001 a FT 2026/0005 permanecem não verificadas criptograficamente.** A FT 2026/0004 (artefato de teste, total 250.800 Kz) está preservada integralmente.
4. **Integração nas rotas de consulta, PDF download e exportação SAFT:** não iniciada (fora do escopo desta fase).

## 11. CONCLUSÃO

O diagnóstico da chave RSA remota foi concluído:

- `PRIVATE_KEY` **existe** no ambiente Preview remoto (confirmado via `vercel env ls --json`).
- `PUBLIC_KEY` **não existe** nem no Preview nem na Produção.
- O **valor real** da `PRIVATE_KEY` **não é acessível** por nenhum mecanismo read-only (Vercel CLI/API mascara variáveis com `visibility: "secret"`).
- Sem o valor real da `PRIVATE_KEY`, não é possível derivar a chave pública nem verificar as assinaturas das cinco facturas E2E.

A implementação de código para derivação da chave pública (`src/lib/crypto.ts`, FASE 6.2.14.29) está correta e totalmente testada com chaves temporárias (29/29 testes aprovados), mas não pode ser exercida com a chave real do ambiente.

**Classificação: B — APROVADO COM LIMITAÇÕES.** Implementação correta, testes aprovados, mas verificação criptográfica real das facturas bloqueada pela inacessibilidade do valor secreto da `PRIVATE_KEY` através de meios read-only.
