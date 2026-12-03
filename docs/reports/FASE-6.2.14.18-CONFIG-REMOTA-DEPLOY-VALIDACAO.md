# FASE 6.2.14.18 — CONFIGURAÇÃO REMOTA PREVIEW + DEPLOY + VALIDAÇÃO

**Data:** 2026-12-03
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Staged:** vazio
**Working tree:** 464 não rastreados (relatórios)
**Projecto Vercel:** `facturacao-angola` (org `team_LITGObtclPkwH7QM8WESHZve`)
**Ambiente:** Preview (exclusivo; nunca `--production`)

## 1. Branch e HEAD

| Item | Valor |
|---|---|
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Staged | (vazio) |
| Working tree | 464 não rastreados (relatórios preservados) |

## 2. Variáveis actualizadas (Preview, sem revelar secrets)

| Variável | Estado | Tipo remoto | updatedAt |
|---|---|---|---|
| `AUTH_TRUST_HOST` | Actualizada (HTTP 200) | sensitive | fresco |
| `APP_URL` | Actualizada (HTTP 200) | sensitive | fresco |
| `NEXTAUTH_SECRET` | Actualizada (HTTP 200) | encrypted | fresco |

- Todas as três já existiam; foram **actualizadas** (PATCH) sem duplicações.
- `NEXTAUTH_SECRET` reutilizado do `.env.preview.local` (não regenerado); valor não impresso.
- Valores remotos são sensitive/encrypted (não retornados em claro — esperado).

## 3. URL do novo deployment Preview

`https://facturacao-angola-d0mb0tprm-dzumbucas-projects.vercel.app`

## 4. Resultado do build

**Ready** (build ~3m). Next.js 16.4.6, TypeScript OK, 199 páginas geradas. Avisos esperados de `auth()` em build estático (rotas dinâmicas) — não bloqueantes.

## 5. Resultado do teste de autenticação

- `GET /` → 307 redirect para `/inicio`.
- `GET /inicio` → 200.
- `GET /api/customers` (sem sessão) → **401** `{"error":"Não autenticado"}`.

A API já não devolve 500 genérico; devolve 401 não autenticado — a camada de autenticação está operacional (o secret é válido).

## 6. Resultado do Cadastro Rápido

**NÃO TESTADO (bloqueado).** O teste autenticado (login → sessão → POST /api/customers → persistência) requer uma conta de teste existente e autorizada. Não foram fornecidas credenciais e as regras proíbem criar utilizadores/dados de teste ou usar contas reais.

## 7. Código HTTP da API

`GET /api/customers` sem sessão → **401**. (POST autenticado não executado por falta de credenciais.)

## 8. Persistência na tabela Customer

**Não verificada** (depende do teste autenticado não executado).

## 9. Isolamento da Production

- Deploy criado com `--target preview` (nunca `--prod`).
- Output confirmou "Preview" e sugeriu `vercel --prod` como acção separada (não executada).
- Domínio `machinefaturas.shop` não alterado; variáveis Production não tocadas.

## 10. Pendências e erros

- **Bloqueio:** ausência de credenciais de uma conta de teste autorizada impede a validação autenticada (secção 6 do prompt).
- Sem erros de build.
- Nota: `vercel env` interativo não funciona em não-TTY; actualização feita via API REST (HTTP 200).

## Critérios de aceitação

- [x] Três variáveis actualizadas no Preview.
- [x] Novo deployment terminou Ready.
- [ ] Autenticação funciona (parcial: 401 não-autenticado confirmado; login não testado).
- [ ] Sessão reconhecida (não testado).
- [ ] Cadastro Rápido responde (não testado).
- [ ] Cliente persistido na Customer (não testado).
- [ ] Tenant correcto (não testado).
- [x] Production intacta.

**FASE NÃO CONCLUÍDA** — validação autenticada pendente por falta de credenciais autorizadas.