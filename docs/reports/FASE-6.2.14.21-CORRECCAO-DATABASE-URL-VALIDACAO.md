# FASE 6.2.14.21 — CORRECÇÃO DATABASE_URL PREVIEW + REDEPLOY + VALIDAÇÃO

**Data:** 2026-12-03
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Projecto Vercel:** `facturacao-angola` (org `team_LITGObtclPkwH7QM8WESHZve`)
**Supabase Preview:** `wzeidypqpcjicwndyvxi`
**Novo deployment:** `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`

## 1. Verificações iniciais

| Item | Valor |
|---|---|
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Staged | (vazio) |
| Working tree | 467 não rastreados (relatórios preservados) |
| Projecto | `facturacao-angola` |

## 2. Ligação local

- `DATABASE_URL` local: Transaction Pooler `aws-1-eu-central-1.pooler.supabase.com:6543`, user `postgres.wzeidypqpcjicwndyvxi`, password 16 chars (sem codificação especial necessária), params `pgbouncer=true&connection_limit=1&pool_timeout=20`.
- `node scripts/test-db-connection.cjs` (via runner que limpa placeholders Supabase) → **SUCESSO: [{ db: 'postgres', username: 'postgres' }]**.

## 3. Actualização remota DATABASE_URL

- `DATABASE_URL` Preview actualizada via API REST (PATCH HTTP 200) com o valor local (confirmado pertencer ao Preview `wzeidypqpcjicwndyvxi`). Valor não impresso.

## 4. DIRECT_URL

- `prisma/schema.prisma` `datasource db` usa apenas `url = env("DATABASE_URL")`.
- Sem referências a `DIRECT_URL` em `src/` ou `scripts/`.
- **Não utilizado → não alterado** (conforme instrução).

## 5. Novo deployment Preview

- `vercel redeploy` do deployment aprovado (código já aprovado, sem alterações locais).
- URL: `https://facturacao-angola-1fvj2b6rz-dzumbucas-projects.vercel.app`
- Build: **Ready** (~2m). Target Preview (não `--prod`).

## 6. Testes funcionais

| Teste | Resultado |
|---|---|
| Ligação BD (app) | OK (login deixou de dar Configuration error) |
| Login | **302 → `/`** (sucesso) |
| Sessão | **Reconhecida**: `E2E Test User`, `e2e-test@machinefacturas.test`, `tenantId=e2e00000-0000-0000-0000-000000000001` |
| Tenant | **Confirmado** (`e2e00000-...0001`) |
| POST /api/customers | **HTTP 200** |
| Persistência Customer | **Confirmada** (id `4d9add3e-82ad-4d97-95b8-2e6f11550960`) |
| Tenant do cliente | **Correcto** (`e2e00000-...0001`) |
| Interface | Dados confirmados via API+DB (lista /customers usa estes dados) |

Cliente de teste criado: `Cliente Teste E2E 1796290183` (NIF `E2E1796290183`, email `e2e-customer-1796290183@example.com`).

## 7. Segurança

- Production intacta (nunca `--prod`; `machinefaturas.shop` não tocada).
- `.env.local` não alterado; código não alterado; sem migrations.
- Nenhuma password/token/cookie/URI completa impressa.
- 467 ficheiros não rastreados preservados; sem commits.

## 8. Conclusão

**FASE CONCLUÍDA.** Todos os testes funcionais passaram: ligação BD, login, sessão, tenant, Cadastro Rápido (HTTP 200), persistência na Customer e tenant correcto. Production intacta.