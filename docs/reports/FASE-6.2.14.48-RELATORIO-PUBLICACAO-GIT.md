**Projeto:** Machine Facturas  
**Repositório:** Dzumbuca/facturacao-angola  
**Branch:** `feat/visual-identity-phase1`  
**Fase:** 6.2.14.48 — Publicação Git  
**Data:** 2026-12-03  
**Classificação:** B — PUBLICAÇÃO PARCIAL

---

## 1. Objectivo

Auditar, validar, organizar em commits coerentes e publicar no remoto o conjunto de alterações acumuladas relacionadas com a imutabilidade documental fiscal (migrations + schema + relatórios de auditoria), preservando integralmente o restante working tree pré-existente.

## 2. Âmbito publicado (candidate set)

Conjunto selectivo (nunca `git add .` / `-A`):

| Ficheiro | Natureza |
|---|---|
| `prisma/schema.prisma` | +4 linhas (`customerName`, `customerNif` em `Invoice`) |
| `prisma/migrations/20261130000001_fix_deferrable_check/migration.sql` | migration |
| `prisma/migrations/20261203000000_immutable_customer_snapshot/migration.sql` | migration |
| `prisma/migrations/20261203000001_immutable_trigger_customer_fields/migration.sql` | migration |
| `docs/reports/FASE-6.2.14.41..47-*.md` | 7 relatórios de auditoria |
| `docs/reports/evidence/phase-6.2.14.44/` | 9 ficheiros de evidência |

## 3. Validações executadas (Fase F)

| Validação | Comando | Resultado |
|---|---|---|
| Schema Prisma | `npx prisma validate` | válido (warnings pré-existentes) |
| TypeScript | `npx tsc --noEmit` | exit 0 |
| ESLint | `npm run lint` | 0 erros, 27 warnings pré-existentes |
| Build | `npm run build` | exit 0 |
| Testes | `npm test` | 770 pass, 5 skip; 27 ficheiros falham por `ISOLACAO_LOCAL` (sem DB descartável local — limitação de ambiente pré-existente, não relacionada com as alterações) |

## 4. Auditoria de segurança do candidate set

Limpo. Apenas referências a nomes de variáveis (`PRIVATE_KEY`, `DATABASE_URL`); sem valores de segredos, sem strings de conexão com password, sem chaves JWT/service_role.

## 5. Commits criados

| Commit | Conteúdo |
|---|---|
| `72df090` | `feat(fiscal): add documental immutability migrations and customer snapshot` — schema.prisma + 3 migrations (269 insertions) |
| `9a11fe1` | `docs(fiscal): add immutability audit reports and validation evidence (FASE 6.2.14.41-47)` — 7 relatórios + evidências (2432 insertions) |

## 6. Publicação (Fase H)

- `git push -u origin feat/visual-identity-phase1` → exit 0, **new branch** criada no remoto.
- Sem force push, sem merge para `main`, sem deploy.

## 7. Verificação remota (Fase I)

| Verificação | Resultado |
|---|---|
| `git rev-parse HEAD` (local) | `9a11fe163fb2ee9f51cd9c46d0aeea9de720e10e` |
| `git ls-remote origin refs/heads/feat/visual-identity-phase1` | `9a11fe1...` (idêntico) |
| Tracking | `origin/feat/visual-identity-phase1` |
| Ahead/Behind | `0 / 0` |

## 8. Preservação do working tree

527 entradas pré-existentes (modificadas/eliminadas/não rastreadas) **mantidas locais**, não publicadas, não alteradas. Nenhuma operação destrutiva (`reset`/`clean`/`stash`/`rebase`) foi executada.

## 9. Limitações

- Testes dependentes de base de dados não executados (sem DB descartável local; Preview/Production não usados para escrita).
- `prisma migrate status` em Preview bloqueia (PgBouncer `connection_limit=1`, limitação Prisma conhecida).
- Avisos de trailing whitespace em migrations/relatórios são pré-existentes (markdown hard-breaks); não houve reformatação para facilitar publicação.

## 10. Classificação final

**B — PUBLICAÇÃO PARCIAL.** O trabalho fiscal auditado e validado (migrations + schema + relatórios + evidências) foi publicado com sucesso no remoto. O restante working tree permanece local por decisão de âmbito selectivo.