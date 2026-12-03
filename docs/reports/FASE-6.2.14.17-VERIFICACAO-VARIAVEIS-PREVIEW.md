# FASE 6.2.14.17 — VERIFICAÇÃO DAS VARIÁVEIS DE AUTENTICAÇÃO (PREVIEW)

**Data:** 2026-12-03
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Staged:** vazio
**Working tree:** 462 não rastreados (relatórios)
**Operação:** apenas leitura. Sem `vercel env add/rm`, sem deploy, sem commits.

## 1. Estado remoto (`vercel env ls preview`)

Projecto: `dzumbucas-projects/facturacao-angola`.

| Variável | Remoto (Preview) | Tipo | Idade | Valor |
|---|---|---|---|---|
| `AUTH_TRUST_HOST` | **Existe** | Secret | 8d | Hidden |
| `APP_URL` | **Existe** | Secret | 9d | Hidden |
| `NEXTAUTH_SECRET` | **Existe** | Config | 9d | Cifrado (não revelado) |

Todas as três já existem no ambiente Preview remoto. Valores não podem ser lidos (Hidden/cifrado).

## 2. Variáveis de URL usadas pelo Auth.js (inspeção read-only)

Ficheiro `src/lib/auth.ts`:
- `secret: process.env.NEXTAUTH_SECRET` (linha 30) → usa **NEXTAUTH_SECRET**.
- `trustHost: true` (linha 35, hardcoded) → **AUTH_TRUST_HOST não é lido pelo código**; é convenção Vercel.
- URL: `getPreviewAuthOrigin(process.env.VERCEL_ENV, process.env.VERCEL_URL)` (linha 15) → deriva **AUTH_URL** de `VERCEL_ENV`+`VERCEL_URL` (fornecidos pela Vercel). **APP_URL não é usado pelo Auth.js.**

Ficheiro `src/lib/auth-deployment-url.ts`: `getPreviewAuthOrigin` constrói a origem a partir de `VERCEL_URL` (só em `VERCEL_ENV=preview`).

**APP_URL** é usado por: `src/lib/email-core.ts` (validação de configuração de email), `src/lib/invoice-share.ts` e `src/app/api/cron/reminders/route.ts` (links em emails). Não pelo Auth.js.

## 3. Deployment Preview continua Ready

| Campo | Valor |
|---|---|
| id | `dpl_C9KDZNjqmcy3JGt8Svpi63idwswT` |
| name | `facturacao-angola` |
| target | `preview` |
| status | **● Ready** |
| url | `https://facturacao-angola-o90x5rrvc-dzumbucas-projects.vercel.app` |
| created | 1 dia atrás |

Confirmado Ready e pertencente ao projecto `facturacao-angola` (não Production).

## 4. Comparação local vs remoto (nomes, sem valores)

| Variável | Local | Remoto Preview | Acção |
|---|---|---|---|
| `AUTH_TRUST_HOST` | `true` | Existe (valor oculto) | **UPDATE** — garantir `true` |
| `APP_URL` | URL Preview confirmada | Existe (valor oculto) | **UPDATE** — garantir URL correcta |
| `NEXTAUTH_SECRET` | 32 bytes (novo) | Existe (Config, 9d, antigo) | **UPDATE** — remoto deve igualar o local |

Todas existem remotamente; nenhuma precisa de `add` (criação). As três precisam de **actualização** para garantir que os valores remotos coincidem com o local (o remoto `NEXTAUTH_SECRET` é o antigo, 9 dias; o local foi regenerado).

## 5. Comandos exactos para completar (NÃO executados)

> Usar o valor de `NEXTAUTH_SECRET` já em `.env.preview.local` (não imprimir). Apenas ambiente `preview`.

```bash
# AUTH_TRUST_HOST = true
vercel env rm AUTH_TRUST_HOST preview --yes
vercel env add AUTH_TRUST_HOST preview        # colar: true

# APP_URL = URL Preview confirmada
vercel env rm APP_URL preview --yes
vercel env add APP_URL preview                # colar: https://facturacao-angola-o90x5rrvc-dzumbucas-projects.vercel.app

# NEXTAUTH_SECRET = segredo local (reutilizar, não regenerar)
vercel env rm NEXTAUTH_SECRET preview --yes
vercel env add NEXTAUTH_SECRET preview        # colar: <valor NEXTAUTH_SECRET de .env.preview.local>
```

Após actualizar, é necessário novo deploy Preview para aplicar as variáveis.

## 6. Conclusão

- `AUTH_TRUST_HOST`, `APP_URL` e `NEXTAUTH_SECRET` **existem** no Preview remoto mas com valores ocultos/antigos.
- Auth.js usa `NEXTAUTH_SECRET` e `AUTH_URL` (derivada de `VERCEL_URL`); **não usa `APP_URL`** (esta serve emails/links).
- Deployment Preview `facturacao-angola-o90x5rrvc` continua **Ready**.
- As três variáveis necessitam **UPDATE** (não add) para alinhar com o local.
- Nenhuma escrita remota, deploy ou commit executado.

**PARAR no final.**