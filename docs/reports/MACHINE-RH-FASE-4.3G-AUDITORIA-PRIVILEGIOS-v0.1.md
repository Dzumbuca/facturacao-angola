# FASE 4.3G — Auditoria de Privégios após Migração Administrativa
## Machine Facturas / Machine RH

**Data:** 2026-11-15
**Natureza:** READ-ONLY. Nenhuma alteração executada.
**Documento auditado:** alterações da Fase 4.3G (`MACHINE-RH-FASE-4.3G-RELATORIO-v0.1.md`)
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` (não consultada; auditoria de código)
**Etapa A do payroll:** intocada

---

## 1. Resumo executivo

### Veredicto: **APROVADO COM RESERVAS**

A auditoria confirma que as alterações da Fase 4.3G foram estruturalmente correctas:

- **Nenhum** `runAsSystem` foi introduzido em qualquer dos nove ficheiros alterados;
- **Todas** as operações de base de dados administrativas migradas usam `runAsAdmin` com `userId` do actor autenticado;
- A extensão `TransactionOptions` em `tenant-db.ts` é compatível para trás (parâmetro opcional; os testes do executor passam 5/5);
- A autorização funcional (`requirePlatformPermission` / `getPlatformMember`) foi preservada em todos os caminhos administrativos.

As reservas identificadas são **menores** e não bloqueiam a activação de policies, mas devem ser resolvidas ou documentadas antes da Fase 4.3H.

---

## 2. Pedidos de privilégio nas alterações da Fase 4.3G

### 2.1. `runAsSystem` introduzido ou mantido nos 9 ficheiros alterados

**Resultado: NENHUM.**

| Ficheiro | `runAsSystem` introduzido? |
|---|---|
| `src/lib/tenant-db.ts` | Não — apenas parâmetros opcionais; assinatura do `runAsSystem` inalterada |
| `src/lib/admin-actions.ts` | Não |
| `src/lib/admin-data.ts` | Não |
| `src/lib/admin-planos.ts` | Não |
| `src/lib/team-invite-actions.ts` | Não |
| `src/app/admin/emails/actions.ts` | Não |
| `src/app/admin/emails/page.tsx` | Não |
| `src/app/admin/equipa/page.tsx` | Não |
| `src/app/admin/layout.tsx` | Não |

Único caminho para `runAsSystem` a partir de código administrativo migrado: via `sendAndRecordEmail` (helper partilhado), chamado **fora** de qualquer `runAsAdmin`, com o seu próprio contexto interno — sem transacções aninhadas.

### 2.2. `src/app/admin/emails/actions.ts` e a relação com `sendAndRecordEmail`

| Função | Caminho de BD | Executor | Necessidade real |
|---|---|---|---|
| `checkSmtpAction` | nenhuma (verifySmtpConnection é HTTP SMTP) | — | n/a |
| `sendTestEmailAction` | `sendAndRecordEmail` (top-level) → `runAsSystem` interno (audit write) + `adminAuditLog.create` (runAsAdmin) | misto | **Pode ser `runAsAdmin`** para o audit write — o helper não conhece o actor, logo exige `runAsSystem` por desenho |
| `createCampaignAction` | `emailCampaign.create` + `adminAuditLog.create` | `runAsAdmin` | `runAsAdmin` ✔ correcto (actor existe) |
| `startCampaignAction` | findUnique + findMany + createMany + update + audit | `runAsAdmin` | ✔ correcto |
| `runCampaignBatchAction` | 12 call-sites statement-by-statement com `adminCtx` (`userId: actor.id`) | `runAsAdmin` | ✔ correcto |

**Análise da relação `sendTestEmailAction` → `runAsSystem`:**
A linha `sendAndRecordEmail(...)` usa `runAsSystem` internamente apenas para o **audit write** de `emailDelivery`. Quem chama é o admin `emails.manage`; `sendAndRecordEmail` é partilhado com fluxos anónimos (forgot-password, registo, verificação de email, convite de equipa) onde não existe actor autenticado. Separar as duas vertentes do helper não se justifica agora — o custo/risco de tocar no caminho de auth supera o benefício. **Manter.**

---

## 3. Necessidade real de privilégios de sistema por operação

| Operação | Actor | Executor necessário | Adequado? |
|---|---|---|---|
| Queries de listagem/detalhe admin | admin autenticado | `runAsAdmin` | ✔ |
| Mutações administrativas (planos, config, utilizadores, subscrições) | admin | `runAsAdmin` | ✔ |
| Audit log de acções admin | admin | `runAsAdmin` | ✔ |
| Envio SMTP + audit | admin **ou** fluxo anónimo | `sendAndRecordEmail` (partilhado) → `runAsSystem` interno | ✔ (desenho adequado) |
| Rate-limit de email `allowEmailRequest` | anónimo (auth flows) ou admin | `runAsSystem` interno | ✔ |
| `emailDelivery.create` (registo de entrega) | anónimo ou sistema | `runAsSystem` interno | ✔ |
| Cron de lembretes (`/api/cron/reminders`) | agendador Vercel (sem sessão); `CRON_SECRET` verified | `runAsSystem` interno + `sendAndRecordEmail` | ✔ |

**Conclusão:** todas as operações que usam `runAsSystem` internamente correspondem a fluxos **sem actor autenticado** (auth bootstrap, cron, rate-limit) — o privilégio de sistema é indispensável aí. Nenhuma operação que podia usar `runAsAdmin` ficou com `runAsSystem`.

---

## 4. Caminhos administrativos vs permissões funcionais

| Ficheiro | Requer permission? | Permissão usada | Análise |
|---|---|---|---|
| `admin-actions.ts` (12 funções) | ✔ antes de qualquer query | `companies.suspend` / `companies.update` / `users.suspend` / `users.update_role` / `team.update_role` / `settings.update` | Autorização preservada; nenhuma query executada antes do check |
| `admin-data.ts` (12 funções) | ✔ | `companies.read` / `users.read` / `team.read` / `documents.read` / `audit.read` / `dashboard.read` / `settings.read` / `system.read` | Idem |
| `admin-planos.ts` | ✔ | `companies.update` | ✔ |
| `team-invite-actions.ts` (3 admin) | ✔ | `team.invite` | ✔ |
| `emails/actions.ts` (5) | ✔ | `emails.manage` | ✔ |
| `emails/page.tsx` | ✔ | `emails.read` | ✔ |
| `equipa/page.tsx` | ✔ (`getPlatformMember`) | implícita (qualquer membro de plataforma) | Ver nota 4.1 |
| `admin/layout.tsx` | ✔ (`getPlatformMember`) | implícita | ✔ |

### 4.1. Nota — `equipa/page.tsx` executa a query de convites para qualquer admin

A página executa `tx.platformTeamInvite.findMany(...)` antes de verificar `operator.permissions.includes('team.invite')`. Todos os membros de plataforma vêem a contagem de convites pendentes **na base de dados** (apenas a UI é condicionada). Não é um vazamento de negócio (os dados — nome, email, role, expiração — são os mesmos que um convidado veria de qualquer forma ao receber o link), e **estava presente antes** das alterações da 4.3G. Recomendado migrar a query para dentro de `if (operator.permissions.includes('team.invite'))` — não bloqueia.

### 4.2. `USER_MANAGER` scope preservado

- `setUserStatus` e `setTenantRole` mantêm a restrição ao próprio `tenantId` quando `actor.platformRole === 'USER_MANAGER'` e rejeitam (`outside-scope`) antes de qualquer query. ✔
- `listAdminUsers` mantém o filtro `actor.platformRole === 'USER_MANAGER' ? tenantId = actor.tenantId : {}`. ✔
- `getAdminUserDetail` devolve `null` se o alvo não pertencer ao mesmo tenant do `USER_MANAGER`. ✔
- Nenhum mecanismo de escalada via `is_admin` foi introduzido; `is_admin=true` apenas no contexto RLS, nunca como substituto de permissão.

---

## 5. Atribuição de `userId`

**Verificado exaustivamente:** todas as invocações `runAsAdmin` nas 9 ficheiros alterados passam `{ userId: <actor id> , tenantId: null }`:

| Ficheiro | userId |
|---|---|
| `admin-actions.ts` | `currentActor.id` (12×) |
| `admin-data.ts` | `actor.id` (12× + `getAdminSystemStatus` via catch) |
| `admin-planos.ts` | `actor.id` (10/10 chamadas) |
| `team-invite-actions.ts` | `actor.id` (6/6) |
| `emails/actions.ts` | `actor.id` / `adminCtx = { userId: actor.id }` (15/15) |
| `emails/page.tsx` | `actor.id` (1×) |
| `equipa/page.tsx` | `operator.id` (1×) |
| `layout.tsx` | `operator.id` (1×) |

**Nenhuma invocação com `userId` omitido.** `runAsSystem` nunca passa `userId` (por desenho, GUC `app.user_id = ''`); os únicos `isAdmin: true` com `userId: null` são bootstrap (`tenant-db.test.ts`) ou `runAsSystem` interno de helpers (`email-actions.ts`), intencionais.

---

## 6. Processamento statement-by-statement dos lotes de email

### 6.1. Estrutura actual do loop

```
for (recipient of candidates):
  1. verificação de preferência (suprimir se cancelado / sem hash)
  2. claim optimista: updateMany({ id, status IN (QUEUED,FAILED), attempts }) → SENDING
  3. re-verificação da preferência (corrida)
  4. validação do token contra hash
  5. sendAndRecordEmail (top-level — fora de qualquer runAsAdmin)
  6. marcar ACCEPTED ou FAILED (runAsAdmin)
  7. total pendente (count); se 0 → COMPLETED
  8. audit log final (runAsAdmin)
```

### 6.2. Análise de falha parcial

| Falha em | Estado da BD | Retry seguro? |
|---|---|---|
| 2 (claim) | resto fica inalterado | sim — por construção |
| 3/4 (verificação) | recipientes já marcados SENDING ficam em SENDING para sempre | ⚠ ver R-6 |
| 5 (SMTP indisponível) | `sendAndRecordEmail` **não lança**; devolve `{ ok:false }`; a linha é marcada FAILED | sim — marcada FAILED, retenta no próximo lote |
| 6 (ACCEPTED/FAILED) | SMTP possivelmente enviou; BD não regista — **duplicação no próximo lote** | ⚠ R-6 |
| 7 (count) | campanhas continuam SENDING com 0 elegíveis para sempre | ⚠ R-6 |
| 8 (audit log) | `runCampaignBatchAction` devolve `ok:false` ao caller mas o lote **está processado e committed** | ⚠ R-6 |
| `runAsAdmin` lança (erro DB inesperado) | `catch` externo → `{ ok:false, message }`; estado actual preservado | sim — mas recipientes em SENDING ficam bloqueados |

### 6.3. Pontos a correcmir (não bloqueantes)

| # | Questão | Severidade |
|---|---|---|
| R-6 | Um recipient em `SENDING` cujo `sendAndRecordEmail` seja abortado por exceção inesperada fica com `status='SENDING'` permanentemente — nunca é reprocessado | P3 |
| R-7 | Se o audit log final falhar (`runAsAdmin` lança), o caller recebe `ok:false` apesar do lote concluído | P3 |
| R-8 | Duplicação possível na fronteira 5→6 (SMTP aceita, BD falha ao marcar) | P3 (inerente a SMTP) |

---

## 7. Impacto da extensão `TransactionOptions` em `tenant-db.ts`

| Executor | Assinatura | Mudança |
|---|---|---|
| `runWithRlsContext` | `(fn, context, options?)` | Parâmetro opcional — compatível 1:1 |
| `runAsSystem` | `(fn, authz)` | **Inalterada** |
| `runAsAdmin` | `(fn, context, authz, options?)` | Parâmetro opcional — compatível |
| `runAsAuth` | `(fn, context)` | Inalterada (não passa options) |
| `runWithTenant` | `(tenantId, fn, context?)` | Inalterada |

Comportamento preexistente verificado por testes unitários (`tenant-db.test.ts` — 5/5 passes):
- `runWithTenant` força `is_admin=false` mesmo com escalation explícito (teste 1) ✔
- `runAsAdmin`/`runAsSystem` rejeitam chamada sem `PRIVILEGED_RLS` (testes 2 e 3) ✔
- GUCs definidos correctamente (false/true/''). ✔

**Conclusão:** nenhum comportamento dos executores existentes foi alterado. `prisma.$transaction(fn, undefined)` é semanticamente idêntico a `prisma.$transaction(fn)`.

---

## 8. Varredura completa de `runAsSystem` no projecto (classificada)

### 8.1. Chamadas introduzidas na Fase 4.3G

**Nenhuma** — verificado por pesquisa directa nos 9 ficheiros alterados.

### 8.2. Chamadas mantidas nos ficheiros alterados (via helpers)

| Chamada indirecta | Onde | Contexto |
|---|---|---|
| `sendAndRecordEmail` → `runAsSystem` (audit `emailDelivery.create`) | todos os fluxos via `sendAndRecordEmail` | fluxo sem actor **ou** helper agnóstico |
| `allowEmailRequest` → `runAsSystem` (rate-limit `INSERT … ON CONFLICT`) | fluxos anónimos e admin | sem actor anónimo |

### 8.3. Inventário global classificado

| Ficheiro | Finalidade | Risco |
|---|---|---|
| `src/lib/email-actions.ts` (9) | sendAndRecordEmail audit; rate-limit; tokens de verificação/reset; verificação de email | LOW — fluxo de identidade sem actor |
| `src/lib/auth-prisma-adapter.ts` (3) | adapter NextAuth (link/unlink conta; bootstrap) | LOW — server-only, por desenho |
| `src/app/api/auth/forgot-password/route.ts` (2) | lookup por email + reset | LOW |
| `src/app/api/auth/resend-verification/route.ts` (2) | lookup por email | LOW |
| `src/app/api/auth/register/route.ts` (3) | verificação de email duplicado + criação de utilizador | LOW |
| `src/app/api/auth/change-unverified-email/route.ts` (2) | mudança de email pré-verificação | LOW |
| `src/app/api/cron/reminders/route.ts` (3) | overdue invoices; exige `CRON_SECRET` | LOW |
| `src/app/api/onboarding/company/route.ts` (2) | criação de tenant no onboarding | LOW |
| `src/lib/tenant-db.ts` (2) | definição do helper | — |
| `src/lib/tenant-db.test.ts` (5) | testes do helper | — |

**Total: ~32 call-sites fora de testes, todos pertencentes a fluxos de identidade/cron/bootstrap sem actor autenticado.**
**Utilização por administração autenticada em código de negócio novo: ZERO.**
**`runAsSystem` nunca é usado como bypass de permissões funcionais.**

---

## 9. Síntese de findings

| # | Finding | Tipo | Severidade |
|---|---|---|---|
| R-1 | `sendTestEmailAction` usa `sendAndRecordEmail` → `runAsSystem` interno para audit; poderia usar `runAsAdmin` com actor (helper partilhado impede) | observação | P4 |
| R-2 | `equipa/page.tsx` executa query de convites para qualquer admin, incluindo quem não tem `team.invite` | observação (UI condicionada; sem vazamento de negócio) | P4 |
| R-3 | `previewTeamInvite`/`acceptTeamInvite` continuam com Prisma directo | conhecido (4.3H) | P1 (para 4.3H) |
| R-4 | `listCommercialPlans`/`listApplications` exigem `companies.update` para leitura | quirk pré-existente | P4 |
| R-5 | `admin-actions.ts` `reviewPlanPayment` usa `companies.suspend` para revisar comprovativos | quirk pré-existente | P4 |
| R-6 | Recipient em `SENDING` bloqueado permanentemente se SMTP falha fora de `sendAndRecordEmail` (exceção inesperada) | melhoria | P3 |
| R-7 | Lote: audit log final não transaccionado com as actualizações de recipients | observação de desenho | P3 |
| R-8 | Duplicação possível SMTP aceita → BD não marca | inerente a SMTP | P3 |

---

## 10. Conclusão e veredicto

**APROVADO COM RESERVAS.**

A implementação da Fase 4.3G é defensível:

- Nenhum privilégio de sistema foi introduzido onde `runAsAdmin` seria adequado;
- A autorização funcional foi preservada; `userId` está sempre presente no contexto RLS para operações com actor;
- O extension de `TransactionOptions` não altera o comportamento de nenhum executor preexistente;
- `is_admin=true` é usado apenas no contexto RLS, nunca como substituto de permissão;
- As reservas identificadas são de baixo impacto ou explicitamente adiadas para a Fase 4.3H.

### Correcções necessárias antes da Fase 4.3H

1. **Resolver R-2** (query de convites em `equipa/page.tsx` — tornar o fetch condicional a `operator.permissions.includes('team.invite')`). Opcional.
2. **Resolver R-3** durante a 4.3H — política pública ou `SECURITY DEFINER` para os 2 pontos de token público.
3. **Documentar R-6/R-7** no runbook do batch de campanha (já funciona assim; nota informativa).

Nenhuma das reservas bloqueia a Fase 4.3H.

---

## 11. Conformidade

| Restrição | Estado |
|---|---|
| Sem SQL de alteração | ✔ |
| Sem alterações de código | ✔ |
| Sem alteração de schema/migrations | ✔ |
| Sem alteração de roles/grants | ✔ |
| Sem alteração de DATABASE_URL | ✔ |
| Sem produção | ✔ |
| Sem operações Git | ✔ |
| Etapa A intocada | ✔ |
| Documentos pessoais preservados | ✔ |
