# FASE 4.3G — Relatório de Migração dos Chamadores Administrativos
## Machine Facturas / Machine RH

**Data:** 2026-11-15
**Natureza:** Alteração de código (local, exclusivamente). Sem SQL de alteração, sem schema, sem migrations, sem grants, sem produção, sem Git.
**Objetivo:** Eliminar as consultas administrativas que utilizavam Prisma sem contexto RLS, preparando o código para a futura activação das policies da Fase 4.3C.

---

## 1. Resumo executivo

Os sete chamadores administrativos identificados foram migrados para `runAsAdmin` (executor privilegiado com `is_admin=true` e `userId` da sessão de administração). Um **oitavo** chamador foi descoberto durante a investigação (`src/app/admin/layout.tsx`) e também foi migrado. Adicionalmente, os dois pontos de acesso **público por token** em `team-invite-actions.ts` (`previewTeamInvite`, `acceptTeamInvite`) foram **deliberadamente mantidos** com Prisma directo — não são operações administrativas e a sua migração correcta exige a política pública por token da Fase 4.3H.

A contagem final de pontos de acesso a migrados é:

| Grupo | Antes | Depois |
|---|---|---|
| Admin com Prisma directo | 8 ficheiros / 28 call-sites | 0 (9 ficheiros, tudo via `runAsAdmin`) |
| Publi­cos por token (não admin) | 4 call-sites (2 funções) | 4 — mantidos deliberadamente |

---

## 2. Ficheiros alterados

| # | Ficheiro | Alteração |
|---|---|---|
| 1 | `src/lib/tenant-db.ts` | Extensão mínima de `runWithRlsContext`/`runAsAdmin` com `TransactionOptions` opcional (preserva `isolationLevel: 'Serializable'`); compatível com todos os chamadores existentes |
| 2 | `src/lib/admin-actions.ts` | 12× `db.$transaction(..., Serializable)` → `runAsAdmin(...)` com `isolationLevel: 'Serializable'` preservado e `userId: currentActor.id` |
| 3 | `src/lib/admin-data.ts` | 12 funções migraram (listas, dashboard, tenant/utilizador detalhe, config, sistema, pagamentos) |
| 4 | `src/lib/admin-planos.ts` | 9 blocos migrados (listas, upsert/listar planos, activar, módulos, limites, capacidades) |
| 5 | `src/lib/team-invite-actions.ts` | 3 funções administrativas migradas (`createTeamInvite`, `resendTeamInvite`, `cancelTeamInvite`); 2 públicas mantidas |
| 6 | `src/app/admin/emails/actions.ts` | 6 operações migradas (`createCampaignAction`, `startCampaignAction`, `runCampaignBatchAction` — 12 call-sites statement-by-statement) |
| 7 | `src/app/admin/emails/page.tsx` | 9 queries + `Promise.all` migrados para `runAsAdmin` |
| 8 | `src/app/admin/equipa/page.tsx` | `platformTeamInvite.findMany` migrado; autorização (`getPlatformMember`) preservada antes da query |
| 9 | `src/app/admin/layout.tsx` | **8.º chamador descoberto** — `platformConfig.findUnique` migrado |

---

## 3. Chamadores migrados — detalhe e justificação

### 3.1. `src/lib/tenant-db.ts` (extensão)

**Problema:** os executores não transportavam `isolationLevel`, logo as 12 transacções seriais de `admin-actions.ts` (operações financeiras e de planos, concorrência crítica) perderiam o isolamento Serializable ao migrar.
**Solução:** `TransactionOptions` opcional com `isolationLevel`/`maxWait`/`timeout` passado a `prisma.$transaction`. Os chamadores existentes (que passam 2 argumentos) não mudam de comportamento.

### 3.2. `src/lib/admin-actions.ts`

- As 12 funções começam com `const currentActor = await actor(permission)` — **a autorização ficou intocada**.
- Cada transacção passou a `runAsAdmin(fn, { userId: currentActor.id, tenantId: null }, PRIVILEGED_RLS, { isolationLevel: 'Serializable' })`.
- `userId` no contexto RLS mantém a trilha `app.user_id` para futura auditoria de queries.
- `Serializable` preservado em todas (verificação: 12 ocorrências).

### 3.3. `src/lib/admin-data.ts`

- Todas as 12 funções faziam `await requirePlatformPermission(perm)` sem atribuir o actor. Passaram a `const actor = await requirePlatformPermission(perm)` e a query roda em `runAsAdmin`.
- `getAdminDashboard`: as 4 `$queryRaw` e os `groupBy` migraram para dentro do mesmo `runAsAdmin` (contexto consistente).
- `getAdminSystemStatus`: `SELECT 1` dentro de `try/catch` blindado — nunca derruba a página (retorna `unavailable`).
- `getAdminUserDetail`: a regra `USER_MANAGER` (só vê os seus) mantida **dentro** do executor, com o `USER_MANAGER` permitido a ver apenas o seu `tenantId`.
- `getAdminTenantDetail`: leitura de tenant + subscrição dentro da mesma transacção admin.

### 3.4. `src/lib/admin-planos.ts`

- `listCommercialPlans`/`listApplications`: leitura global legítima, migrada para `runAsAdmin` (necessit autorização `companies.update` mantida).
- `setPlanActive`/`togglePlanModule`/`setPlanLimit`/`setPlanCapability`: mutação + auditoria no mesmo `runAsAdmin` (antes eram 2 idas à DB independentes).
- `upsertCommercialPlan`/`togglePlanModule`: transacções sem `Serializable` mantêm-se como estavam (sem isolamento explícito — não era usado).

### 3.5. `src/lib/team-invite-actions.ts`

- `createTeamInvite`: criação do convite + audit log na mesma transacção admin (antes era `$transaction`; agora `runAsAdmin` com o mesmo conteúdo).
- `resendTeamInvite`: findUnique + update + audit log cada um em `runAsAdmin` (não era transacção única antes; mantido o mesmo comportamento externo).
- `cancelTeamInvite`: `updateMany` (guard de status=PENDING) + audit log em `runAsAdmin`.
- **`previewTeamInvite` e `acceptTeamInvite` NÃO foram migradas — propositadamente.** São funções **públicas por token** (sem sessão), não operações administrativas. Convertendo-as para `runAsAdmin` estar-se-ia a marcar utilizadores anónimos com papel de administração, violando o princípio de menor privilégio e a instrução «Não transformar qualquer utilizador autenticado em administrador». São o equivalente directo dos links públicos `/f/<token>` e `/r/<token>` e devem ser tratadas na **Fase 4.3H** (policy pública por token via GUC `app.invite_token` ou função `SECURITY DEFINER`). Ver §6.

### 3.6. `src/app/admin/emails/actions.ts`

- `checkSmtpAction`: sem acesso a BD — inalterada.
- `sendTestEmailAction`: audit log em `runAsAdmin`.
- `createCampaignAction`: criação de campanha + audit log no mesmo `runAsAdmin`.
- `startCampaignAction`: lookup de campanha, busca de subscritores, `createMany` + `update` + audit — tudo numa única `runAsAdmin`.
- **`runCampaignBatchAction`**: a função chama `sendAndRecordEmail`, que internamente usa `runAsSystem` (transacção própria). Migrar o corpo inteiro quebraria com transacções aninhadas (proibidas). Solução: **migração statement-by-statement** — cada operação Prisma do loop (claim, verificação de preferência, supressão, ACCEPTED/FAILED, contagem, fecho de campanha, audit log) corre em `runAsAdmin` com `adminCtx = { userId: actor.id }`; `sendAndRecordEmail` permanece no nível superior (o seu próprio contexto `runAsSystem` é suficiente e obrigatório — o código HTTP real fica fora de qualquer transacção).
- Verificação de autorização `emails.manage` mantida no topo.

### 3.7. `src/app/admin/emails/page.tsx`

- Página administrativa migrada de `Promise.all` com `prisma.*` directo para `runAsAdmin` único, com `userId: actor.id`.
- `requirePlatformPermission('emails.read')` mantido antes da query.

### 3.8. `src/app/admin/equipa/page.tsx`

- `prisma.platformTeamInvite.findMany` (comprovativos pendentes) migrado para `runAsAdmin`.
- Autorização `getPlatformMember()` executada **antes** de qualquer query (antes era paralela; a ordem foi ajustada para garantir que `operator.id` existe para o contexto).
- `listAdminPlatformTeam` (já migrada em 3.3) continua auto-gerida (`runAsAdmin` próprio).

### 3.9. `src/app/admin/layout.tsx` (8.º chamador)

- `platformConfig.findUnique` migrado para `runAsAdmin` com `userId: operator.id`. `getPlatformMember`/redirect público preservados.

---

## 4. Testes executados e resultados

| Verificação | Resultado |
|---|---|
| `npx tsc --noEmit` | **0 erros** |
| ESLint (`tools/lint/node_modules/eslint`, config do projecto) nos 9 ficheiros alterados | **0 erros, 0 avisos** |
| `vitest run` — suite completa | **505 passed / 8 skipped** (igual à baseline 505; 0 regressões) |
| Testes admin relacionados (admin-actions-core, admin-data, team-invite-actions, admin-auth) | **24/24 passam** |
| Verificação: nenhuma query administrativa nas policies depende de contexto inexistente | ✔ todas via `runAsAdmin` |
| Verificação: `isolationLevel: 'Serializable'` preservado | ✔ 12 ocorrências |
| Verificação Etapa A | ✔ `rh-payroll.ts`, `src/app/api/rh/payroll/`, `legal-validate-payroll.ts` — nenhum ficheiro alterado |
| `git status` | 24 M + 51 ?? (51 novos = documentos desta investigação + os 4 da Fase 3 + os 36 `MACHINE-RH-B1-*` já existentes) |

---

## 5. Riscos residuais

| # | Risco | Severidade | Mitigação |
|---|---|---|---|
| R-1 | `email-actions.ts` (`sendAndRecordEmail`) usa `runAsSystem` — acesso total sem restrições de campo | P2 (pré-existente) | fora de âmbito; revisão em fase futura |
| R-2 | `runCampaignBatchAction` à a transacção-por-statement (~6 por recibo) aumenta latência | P3 | aceitável; ~20 recibos/lote; SMTP já domina a latência |
| R-3 | `previewTeamInvite`/`acceptTeamInvite` continuam com Prisma directo — quebram na activação de policies sem policy pública | P1 (para 4.3H) | migrar em 4.3H com GUC `app.invite_token` ou SECURITY DEFINER |
| R-4 | Admin sem contexto se `PRIVILEGED_RLS` vazar para fora de `lib/tenant-db.ts` | P3 | Symbol + `server-only` + revisão |
| R-5 | `getAdminSystemStatus` agora devolve `'unavailable'` em caso de erro de SQL (comportamento mais seguro que `undefined`) | P3 | conforme especificado |

---

## 6. Chamadores não migrados (deliberado)

| Ficheiro/Função | Motivo | Solução |
|---|---|---|
| `src/lib/team-invite-actions.ts` → `previewTeamInvite` | acesso público por token; um SELECT gratuito quebraria o desenho se tornado admin | Policy pública `invite_by_token` na Fase 4.3H (GUC `app.invite_token`) ou função `SECURITY DEFINER` |
| `src/lib/team-invite-actions.ts` → `acceptTeamInvite` | idem; cria utilizador sem sessão | idem — 4.3H |
| `src/lib/auth.ts` | já adequado: `runWithRlsContext` com `userId` no login, `runAsSystem` só no bootstrap | none |
| `src/app/api/plan/payment/route.ts` | já adequado: negócio com `runWithTenant` | none |

**Nenhum outro chamador administrativo não migrado foi encontrado.** Varredura completa: `grep -rln '@/lib/prisma' src/app/admin/` → vazio; `grep -rln 'prisma' src/app/admin/` → vazio; interseção "importa prisma" ∩ "usa admin-auth" → apenas `team-invite-actions.ts` (2 funções públicas).

---

## 7. Estado do working tree

- 24 ficheiros `M` (15 da Fase 3 + 9 desta fase)
- 51 `??` (48 documentos `MACHINE-RH-*` de investigações anteriores + `MACHINE-RH-FASE-4.3G-RELATORIO-v0.1.md` + `.cache/`? — `.cache` foi removido; `.tmp-playwright-profile`/`.tmp-stash` pré-existentes)
- Nenhum ficheiro novo de código
- Etapa A intocada; documentos pessoais `carta-apresentacao.docx/pdf` intocados (continuam `M` de antes)
- Nenhuma operação Git; nada foi commitado

---

## 8. Próximos passos (aguardando autorização)

1. **4.3H** — policy pública ou `SECURITY DEFINER` para os 2 pontos de token de convite (+ decisão sobre links públicos da 4.3C).
2. **4.3C** — execução das 116 policies (com as correcções da revisão: user_update, user_insert, email_delivery, public invoice share) — **requer 4.3G concluído** (✔).
3. **4.3K** — troca de `DATABASE_URL` para `mf_app_nobypass` — **só após 4.3C + testes + regressão**.

**Não foram dados passos para a Fase 4.3C.**
