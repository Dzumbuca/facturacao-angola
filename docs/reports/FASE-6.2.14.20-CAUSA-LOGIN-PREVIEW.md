# FASE 6.2.14.20 — CAUSA EXACTA DA FALHA DE LOGIN (PREVIEW)

**Data:** 2026-12-03
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Deployment:** `https://facturacao-angola-d0mb0tprm-dzumbucas-projects.vercel.app` (Preview, Ready)
**Operação:** leitura + teste HTTP. Sem alterar variáveis/código. Sem commits.

## 1. Conta de teste

- Criada no Supabase Preview: `e2e-test@machinefacturas.test` (tenant `E2E Test Tenant`, COMPANY_ADMIN, ACTIVE, email verificado).
- Password: `TestPass123!` (não impressa).

## 2. Resultado do login

- `POST /api/auth/callback/credentials` → **302** para `/api/auth/error?error=Configuration`.
- Mensagem UI: «Email ou palavra-passe incorrectos» (genérica).

## 3. Causa exacta (logs de runtime)

```
[auth][error] CallbackRouteError
[auth][cause]: PrismaClientInitializationError: Authentication failed against
database server at `aws-1-eu-central-1.pooler.supabase.com`, the provided
database credentials for `postgres` are not valid.
at async Object.authorize (.../chunks/...js)
```

**O `DATABASE_URL` remoto do Preview contém credenciais inválidas/rotacionadas.**
O `authorize` (src/lib/auth.ts) chama `runWithRlsContext` → `prisma.user.findUnique`
→ falha na autenticação da BD → excepção → NextAuth `error=Configuration`.

## 4. O que NÃO é a causa

- `NEXTAUTH_SECRET`: válido (actualizado; não é a causa).
- Conta `e2e-test`: existe e password correcta (confirmado no Preview DB local).
- RLS: funciona (testes locais com rollback OK).
- Build: Ready.

## 5. Estado das variáveis

| Variável | Local | Remoto Preview |
|---|---|---|
| `NEXTAUTH_SECRET` | válido (32 bytes) | actualizado |
| `AUTH_TRUST_HOST` | true | actualizado |
| `APP_URL` | URL Preview | actualizado |
| `DATABASE_URL` | **válido** (conexão OK) | **INVÁLIDO** (credenciais recusadas) |
| `DIRECT_URL` | — | provavelmente inválido |

## 6. Correção necessária (NÃO executada)

Actualizar no Preview (exclusivo) `DATABASE_URL` e `DIRECT_URL` com os valores válidos já presentes em `.env.preview.local`:

```bash
vercel env rm DATABASE_URL preview --yes
vercel env add DATABASE_URL preview      # colar valor de .env.preview.local
vercel env rm DIRECT_URL preview --yes
vercel env add DIRECT_URL preview        # colar valor de .env.preview.local
```

Depois: novo deploy Preview (as variáveis só se aplicam em runtime após redeploy).

## 7. Segurança

- Nenhuma password/token impresso.
- Production não tocada; sem migrations; sem commits.
- 464 ficheiros não rastreados preservados.

## 8. Conclusão

**Login REPROVADO.** Causa: `DATABASE_URL` remoto do Preview com credenciais inválidas. Não é possível corrigir sem autorização para alterar a variável remota (proibido nesta fase). Aguardar autorização para actualizar `DATABASE_URL`/`DIRECT_URL` remotos e redeploy.

**FASE NÃO CONCLUÍDA.**