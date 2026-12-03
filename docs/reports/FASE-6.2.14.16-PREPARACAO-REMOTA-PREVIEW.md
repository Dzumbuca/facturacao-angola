# FASE 6.2.14.16 — PREPARAÇÃO DA CONFIGURAÇÃO REMOTA PREVIEW

**Data:** 2026-12-03
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Staged:** vazio
**Working tree:** 462 não rastreados (relatórios; ver FASE 6.2.14.14/15)

## 1. Confirmação de estado

| Item | Valor |
|---|---|
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Staged | (vazio) |
| Working tree | 462 não rastreados (relatórios reorganizados) |

## 2. URL Preview confirmado

- **URL:** `https://facturacao-angola-o90x5rrvc-dzumbucas-projects.vercel.app`
- **Projecto:** `dzumbucas-projects/facturacao-angola` (confirmado: `facturacao-angola`, **não** Production)
- **Ambiente:** Preview (`● Ready`)
- **Idade:** 1 dia (deployment Ready mais recente)
- **Fonte:** `vercel ls --environment preview` (modo leitura)

## 3. Estado das três variáveis de autenticação

| Variável | Estado |
|---|---|
| `AUTH_TRUST_HOST` | `true` |
| `APP_URL` | `https://facturacao-angola-o90x5rrvc-dzumbucas-projects.vercel.app` |
| `NEXTAUTH_SECRET` | `SET(len>=32)` — **preservado, não regenerado** |

## 4. `.env.preview.local` completo

- **48 variáveis** no total (mesma contagem; nenhuma removida).
- `AUTH_TRUST_HOST` e `APP_URL` configurados localmente.
- `NEXTAUTH_SECRET` intacto (32 bytes).
- `NODE_ENV` **não alterado** (mantido como placeholder `[SENSITIVE]`; a Vercel gere esta variável).

## 5. Instrução exacta para configurar remotamente (NÃO executado)

> Executar apenas quando aprovado. Usa o valor de `NEXTAUTH_SECRET` já presente em `.env.preview.local` (não o imprimir).

```bash
# 1. AUTH_TRUST_HOST (apenas Preview)
vercel env rm AUTH_TRUST_HOST preview --yes
vercel env add AUTH_TRUST_HOST preview        # colar: true

# 2. APP_URL (apenas Preview)
vercel env rm APP_URL preview --yes
vercel env add APP_URL preview                # colar: https://facturacao-angola-o90x5rrvc-dzumbucas-projects.vercel.app

# 3. NEXTAUTH_SECRET (apenas Preview) — reutilizar o segredo local
vercel env rm NEXTAUTH_SECRET preview --yes
vercel env add NEXTAUTH_SECRET preview        # colar: <valor de NEXTAUTH_SECRET de .env.preview.local>
```

Cada comando afecta **exclusivamente o ambiente Preview** (`preview`). Não usar `--production`.

## 6. Operações não executadas

- Sem `vercel env add` / `vercel env rm` / qualquer escrita remota.
- Sem deploy, migrations ou operações na base de dados.
- Sem alteração de `.env.local`, código ou Production.
- Sem regeneração do `NEXTAUTH_SECRET`.
- Sem commits.

## 7. Conclusão

Configuração local de autenticação completa e coerente: `AUTH_TRUST_HOST=true`, `APP_URL` apontando para o deployment Preview Ready do projecto `facturacao-angola`, e `NEXTAUTH_SECRET` preservado. `.env.preview.local` completo (48 variáveis). Configuração remota do Preview preparada (instruções acima) mas **não executada**.

**PARAR após a preparação.**