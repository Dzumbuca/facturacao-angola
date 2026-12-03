# PLANO DE EXECUÇÃO RLS — ARQUITECTURA FINAL E ACESSOS PÚBLICOS
## Machine Facturas / Machine RH — Staging → Aplicação

**Data:** 2026-11-15
**Natureza:** Planeamento e ordenação. Nenhuma alteração executada.
**Bases documentais:** Fases 4.3A…4.3G, 4.3H (v0.1/v0.2 + revisões técnicas), auditoria de privilégios, 505 testes verdes, Etapa A intocada como sempre.
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6
**Veredicto do plano:** APROVADO COM RESERVAS — implementável sob autorização explícita fase a fase. Nenhuma fase começa sem autorização própria.

---

## 1. Sumário executivo

### 1.1. O que este plano produz

Uma migração completa e reversível do Machine Factura/RH de "um único role que é runtime+runner+owner" para uma topologia de três roles com propriedade separada:

```
ANTES (inseguro)                         DEPOIS (alvo)
                                          ┌─────────────────────────┐
machine_facturas_staging                  │ machine_facturas_staging│ runner de migrations
  runtime  = runner = owner 90            │   owner das 81 restantes │ (temporário, pós-4.3K mantêm-se como
                                          └───────────┬─────────────┘  owner porque PRISMA migrate exige)
                                          ┌───────────┘
                                          ▼ membership INHERIT nas 9 públicas
                                          ┌─────────────────────────┐
                                          │ mf_public_owner        │ owner das 9 públicas
                                          │   mf_app_nobypass can't SET ROLE │
                                          │   executam 4 funções SECURITY DEFINER │
                                          └───────────┬─────────────┘
                                                      │ funções chamadas pela app (pós-4.3K)
                                                      ▼
                                          ┌─────────────────────────┐
                                          │ mf_app_nobypass         │ runtime NOBYPASSRLS
                                          │   zero ownership        │ (goal do projecto)
                                          │   zero memberships      │
                                          │   zero BYPASSRLS        │
                                          └─────────────────────────┘
```

### 1.2. O que não muda

- Dados: nenhuma tabela é eliminada, alterada ou apagada; nenhuma coluna é criada/alterada no código funcional; nenhum dado é migrado.
- Etapa A do payroll: intocada (proibido tocar).
- Documentos pessoais DOCX/PDF: intocados.
- URL de produção (Vercel): fora de âmbito; a troca de ligação (`4.3K`) é apenas a `.env` em staging, por autorização explícita.

### 1.3. Por que esta ordem e não outra

**Regra nº 1 (invariante):** `DATABASE_URL` só muda depois de todos os fluxos legítimos funcionarem sob `mf_app_nobypass`. A troca prematura quebraria a aplicação na totalidade — todas as leituras falham silenciosamente (0 linhas).

**Regra nº 2:** as policies antes da separação são inóculas em staging — a app continua como owner e as policies não se aplicam a esse role. Logo, a ordem errada não sinaliza nada e passa despercebida.

**Regra nº 3:** as funções públicas têm de existir **antes** da activação das policies (senão os links públicos quebram de imediato).

---

## 2. Arquitectura final dos roles

### 2.1. Configuração alvo

| Role | Função | LOGIN | SUPER | CREATEROLE | BYPASSRLS | Owner de | Membership em |
|---|---|---|---|---|---|---|---|
| `mf_app_nobypass` | runtime da aplicação (pós-4.3K) | ✔ (futura password no 4.3K) | não | não | **não** | nenhuma | **nenhuma** |
| `machine_facturas_staging` | runner de migrations; owner temporário do legado | ✔ (existente) | não | não | **não** | 81 tabelas (as 9 públicas transferem para `mf_public_owner`) | `mf_public_owner` (INHERIT) |
| `mf_public_owner` | owner exclusivo das 9 públicas; executa as 4 funções | **não** | não | não | não | 9 públicas | — (ninguém é membro dele) |
| `mf_migration` | reservado futuro para DDL isolado (ou reutilizar `machine_facturas_staging`) | não | não | não | não | nenhuma | — |

### 2.2. Diagrama textual de autorização

```
                        projeto Machine RH
                             │
    ┌────────────────────────┼────────────────────────┐
    │                        │                        │
    ▼                        ▼                        ▼
mf_app_nobypass     machine_facturas_staging     mf_public_owner
  (runtime)           (runner: migrate)            (owner 9)
    │                   │  INHERIT membership       │
    │                   └──────────► owner das 9 ◄──┘
    │                   (pode ALTER TABLE,              │
    │                    CREATE POLICY,                   │
    │                    ENABLE RLS nas 9)                │
    ▼                                                  │
  grátis: tudo falha sob RLS                          GRANT EXECUTE
  sem policies → 0 linhas                            (mf_app_nobypass)

  mf_migration: sem função atribuída hoje; reservado; nunca ter acesso directo
                directo nem grants a ninguém; sem LOGIN; inócuo
```

### 2.3. Privilégios exactos

| Role | Privilégios sobre tabelas | Privilégios de sistema |
|---|---|---|
| `mf_app_nobypass` | nenhum (policies definem o quê) | `EXECUTE` das 4 funções públicas; acesso via policies 4.3C |
| `machine_facturas_staging` | owner das 81 não-públicas | `INHERIT` em `mf_public_owner`; DDL nas 9 por membership; DDL nas 81 por ownership |
| `mf_public_owner` | owner das 9 (implícito ALL) | reservar objects próprios (as 4 funções); nada mais; LOGIN=false |

### 2.4. Memberships e INHERIT

| Membership | Opção | Efeito | Motivo |
|---|---|---|---|
| `machine_facturas_staging IN mf_public_owner` | INHERIT + SET | herda os privilégios de owner das 9 | permite DDL sobre as 9 públicas sem transferir adulteração |
| `mf_app_nobypass IN mf_public_owner` | **NUNCA** | — | quebraria completamente RLS e o objectivo do 4.3K |
| `machine_facturas_staging IN mf_migration` | **NUNCA** | — | reservado; manter isolado |
| Qualquer outro | **NUNCA** | — | não criar memberships sem autorização expressa |

### 2.5. SET ROLE — quem pode e quem não pode

| Role | Pode SET ROLE para | Pode SET ROLE a partir de quem |
|---|---|---|
| `mf_app_nobypass` | ninguém (não é membro de nada) | — |
| `machine_facturas_staging` | `mf_public_owner` (após a membership ser criada) | qualquer sessão que saiba a password ou via `psql -U` |
| `postgres` (superuser) | qualquer role | — |
| `mf_public_owner` | não é membro de ninguém | — |

### 2.6. Propriedade vs membership

- `mf_public_owner` é **proprietário** das 9 tabelas → bypass de RLS
- `machine_facturas_staging` é **membro** de `mf_public_owner` → herda ownership para DDL
- `mf_app_nobypass` não é nada → RLS aplica-se integralmente

### 2.7. Por que `mf_migration` fica sem função

- Não é usado desde sempre (criado em 4.3B, nunca utilizado)
- Pode ser usado como runner DDL DEDICADO se um dia o `machine_facturas_staging` deixar de ser dono (cenário improvável hoje)
- Enquanto isso, permanece: sem ownership, sem grants, sem memberships, LOGIN=false, inofensivo
- DECISÃO: não eliminar nem atribuir — documentar e manter isolado

---

## 3. Fases de implementação — ordem e justificação técnica

### 3.0. Princípios

```
P1 — Nenhuma fase começa sem autorização explícita para essa fase
P2 — Toda fase termina com testes + rollback possível
P3 — Staging primeiro; produção só depois de tudo verde
P4 — Nenhum dado é alterado; apenas DDL e grants
P5 — `_prisma_migrations` nunca é tocado
```

### 3.1. Visão condensada

| Fase | Acção | Pré-requisitos | Saída |
|---|---|---|---|
| 0 | Autorização e freeze de documentação | Nenhum | aprovação formal desta ordem |
| 1 | Test harness SET ROLE (postgres) | superuser temp. | testes X-01..X-05 |
| 2 | Criar `mf_public_owner` + ownership das 9 + membership do runner | superuser | DDL validável |
| 3 | Criar funções públicas + `PublicEndpointRateLimit` + code grant | Fase 2 | links públicos funcionais sob RLS |
| 4 | Implementar/migrar código público (`/f`, `/r`, convites) | Fase 3 | 4 fluxos via funções |
| 5 | Hora da verdade: policies 4.3C com `SET LOCAL ROLE` / superuser | Fase 4, 4.3G | 29 tabelas protegidas |
| 6 | 4.3D — `RhDocumentDraft` (RLS e 4 policies) | Fase 5 | tabela de rascunhos protegida |
| 7 | 4.3F — validação opcional dos 23 chamadores tenant com `runWithTenant` | Fase 5 | testes adicionais |
| 8 | 4.3I — bateria completa de testes de isolamento (T-01..T-31) | Fase 7 | 31/31 passa |
| 9 | 4.3J — regressão completa (vitest/tsc/eslint/build) | Fase 8 | baseline mantida |
| 10 | **4.3K** — `DATABASE_URL` → `mf_app_nobypass` em staging | Fases 8–9 | isolamento real em staging |
| 11 | Validação live de `prisma migrate deploy` | Fase 10 | DDL confirmado em produção controlado |
| 12 | Rollback swap (se qualquer falha) | autoridade | estado anterior restaurado em < 1 min |

---

### 3.2. Fase 0 — Autorização

**Peso:** zero risco. **Dependência:** nenhuma.

Entregável: este documento. Resultado: aprovação escrita da ordem.

---

### 3.3. Fase 1 — Harness de testes e SET ROLE (docs/test toolkit)

**Peso:** zero risco. **Pré-requisito:** acesso superuser `postgres` temporário.

**Justificação técnica:** os testes X-01..X-05 precisam de `SET ROLE` para provar que RLS funciona sob `mf_app_nobypass`. `machine_facturas_staging` **não** pode fazer `SET ROLE` para `mf_app_nobypass` (provado ao vivo: `ERROR: permission denied to set role "mf_app_nobypass"`). Apenas superuser `postgres` consegue.

Procedimento:

```
1. Conexão: psql -U postgres -h localhost -d machine_facturas_staging
2. SET ROLE mf_app_nobypass;
3. Executar: SELECT count(*) FROM "Invoice";          -- espera-se 0
4. Executar: SELECT public.shared_invoice_by_token('<token-válido>');  -- espera-se documento
5. RESET ROLE;
```

Tabelas de teste (T-01..T-31) — ver §5 (Critérios de aceitação).

**Falha:** qualquer resultado que não satisfaça → paragem, diagnóstico, rollback só se houver alteração.

---

### 3.4. Fase 2 — Criar `mf_public_owner` e ownership das 9

**Peso:** risco médio (afecta ownership das 9 mais alteradas). **Pré-requisito:** superuser.

**Dependência técnica:** não pode ser feito pelo role actual (sem CREATEROLE).

```sql
-- como postgres
CREATE ROLE mf_public_owner
  NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT NOCREATEROLE NOCREATEDB;

-- como postgres (ou machine_facturas_staging se fosse superuser: não é)
ALTER TABLE "Invoice"              OWNER TO mf_public_owner;
ALTER TABLE "InvoiceItem"          OWNER TO mf_public_owner;
ALTER TABLE "Customer"             OWNER TO mf_public_owner;
ALTER TABLE "Tenant"               OWNER TO mf_public_owner;
ALTER TABLE "Payment"              OWNER TO mf_public_owner;
ALTER TABLE "PaymentReceipt"       OWNER TO mf_public_owner;
ALTER TABLE "PlatformTeamInvite"   OWNER TO mf_public_owner;
ALTER TABLE "User"                 OWNER TO mf_public_owner;
ALTER TABLE "AdminAuditLog"        OWNER TO mf_public_owner;

GRANT mf_public_owner TO machine_facturas_staging;
-- membership default: INHERIT t, SET t, ADMIN false (guardado)
```

**Por que esta ordem (ownership antes de functions):**

1. As funções precisam de existir com owner que consiga ler as tabelas → sem ownership, a função lee 0 linhas sob RLS
2. O transfer de ownership não afecta RLS nem policies (o conteúdo fica intacto, as policies se existirem ficam anexadas à tabela)
3. O transfer é reversível com `ALTER TABLE ... OWNER TO machine_facturas_staging` — a reversão é completa sem perda de dados

**DDL futuro** de `prisma migrate deploy` continua a funcionar porque o runner herda ownership via membership INHERIT.

**Falha:** qualquer tabela que falhe o transfer → `ALTER TABLE … OWNER TO machine_facturas_staging` com as que já foram transferidas. Nenhuma corrupção possível; nunca há perda de dados — apenas whoami muda.

---

### 3.5. Fase 3 — Criar funções públicas e rate-limit

**Peso:** risco baixo (objects novos, nada existente). **Pré-requisito:** Fase 2.

1. Criar `shared_invoice_by_token` (STABLE SQL, SECURITY DEFINER)
2. Criar `shared_receipt_by_token`
3. Criar `platform_invite_preview`
4. Criar `platform_invite_accept` (plpgsql, FOR UPDATE + guarda atómica)
5. `REVOKE ALL FROM PUBLIC; GRANT EXECUTE TO mf_app_nobypass;`
6. `CREATE TABLE "PublicEndpointRateLimit" (...)`
7. `CREATE INDEX idx_perlimit_window ON "PublicEndpointRateLimit" ("windowStart")`

Testes imediatos com `SET ROLE mf_app_nobypass` (Fase 1).

---

### 3.6. Fase 4 — Código de aplicação

**Peso:** zero para staging RLS (testável sem mudar reviews). **Pré-requisito:** Fase 3.

1. `/f/[token]/page.tsx` e `generateMetadata`: substituir Prisma directo pela chamada à função; React `cache()` elimina a dupla chamada
2. `/r/[token]/page.tsx`: idem
3. `previewTeamInvite` / `acceptTeamInvite`: substituir pela função; remover acesso directo a `PlatformTeamInvite` e `User`
4. Adicionar rate-limit LRU local (Vercel) por endpoint e IP
5. Resposta uniforme: corpo/tamanho idênticos — nenhum oráculo de existência

**Risco:** código react/next.js — exatamente o mesmo que qualquer feature de UI; 505 testes devem continuar verdes.

---

### 3.7. Fase 5 — Policies 4.3C

**Peso:** risco médio (comportamento invisível até ao 4.3K). **Pré-requisito:** Fases 3–4.

**Justificação técnica para vir antes:**

- Se `DATABASE_URL` continuar `machine_facturas_staging`, policies **não se aplicam** ao owner implícito → não há mudança de comportamento observável hoje
- Mas se for executada depois do 4.3K, a app quebra imediatamente (todas as tabelas sem policies → 0 linhas → runtime 100% broken)
- Logo: activar policies **antes** de trocar a connection é a única ordem segura

**Conteúdo:** 116 policies propostas na v0.1, corrigidas com base na revisão 4.3C:

1. `user_update` impedindo auto-migração de `tenantId` (imutável para o actor)
2. `user_insert` restrito a `is_admin=true`
3. `email_delivery_*` reescrita (`userId`/`tenantId`/`is_admin` correspondência)
4. `payment_receipt`: UPDATE mantém privilégio de tenant (renovar token via `ensureReceiptForPaymentTx`)
5. `email_delivery_update`: admin-only
6. Aplicar `NULLIF(current_setting('app.tenant_id', true), '')` em todas as policies
7. Não criar policies nas 9 públicas (devem permanecer deny-all para roles que não sejam owner/functions)

---

### 3.8. Fase 6 — 4.3D (`RhDocumentDraft`)

**Dados:** tabela existe com RLS **OFF** hoje.

**Acção proposta:** `ALTER TABLE "RhDocumentDraft" ENABLE ROW LEVEL SECURITY; CREATE POLICY rh_document_draft_isolation ON …` com a mesma primitiva (tenant match / admin).

**Rollback fácil:** `DISABLE ROW LEVEL SECURITY; DROP POLICY;` — nenhum detalhe funcional muda.

---

### 3.9. Fase 7 — 4.3F (validação opcional)

**Acção:** os 26 chamadores tenant para `runWithTenant` (já 16 migráveis via 4.3A; os 3 A+C e 7 D) são revistos e, se desejado, migrados para `runWithTenant(tenantId, …)` como uma validação defensiva (a camada de políticas já cobre isolamento).

**Por que é opcional:** as policies já isolam por si mesmas. Migrar duas vezes o mesmo caminho não acrescenta garantia material — apenas pode reduzir a curva de falha humana. Não é obrigatório antes do 4.3K.

---

### 3.10. Fase 8 — 4.3I (bateria de testes de isolamento)

Executar em staging com `SET LOCAL ROLE mf_app_nobypass` (superuser-mediated):

| Grupo | Testes |
|---|---|
| Tenant isolation | tenant A não vê B; tenant B não vê A (COUNT=0) |
| SELECT/INSERT/UPDATE/DELETE | com contexto; sem contexto; vazio; inválido |
| Admin authorised | `is_admin=true` vê (AdminAuditLog, User, etc.) |
| Public links | todo o fluxo 4.3H verde |
| Invites | preview/accept/single-use/rollback |
| Permissions | SUPERADMIN não perde role; sem downgrade |
| RhDocumentDraft | isolamento se Fase 6 executada |
| Concurrency | dois accepts simultâneos; apenas um vence |

---

### 3.11. Fase 9 — 4.3J (regressão completa)

```
npm test       → baseline 505/8
npx tsc --noEmit
npx eslint (config do projecto)
next build
```

**Supressão:** zero tolerância a regressões.

---

### 3.12. Fase 10 — 4.3K (momento do corte)

**Ação:** `DATABASE_URL` em `.env.staging` muda para `postgresql://mf_app_nobypass:<REDACTED>@localhost:5432/machine_facturas_staging`

**Não executada sem autorização expressa.**

Critérios de freeze on/off antes:

- 505 testes verdes em ambas as conexões (com e sem app role)
- Staging `SET ROLE` green (Fase 1)
- A app reiniciada com `mf_app_nobypass` → nenhuma rota 500 na smoke test

---

### 3.13. Fase 11 — Validação real de `prisma migrate deploy`

**Hipótese a provar:** `machine_facturas_staging` consegue executar `prisma migrate deploy` (GDD Futura) com a nova topologia.

**Procedimento:** em staging, criar uma migration descartável (`ALTER TABLE "PlatformConfig" ADD COLUMN "migration_marker" text`) e executar `prisma migrate deploy`. Confirmar sucesso; tentar outra migration sem alteração real; reverter a coluna.

**Se falhar:** rollback imediato de toda a topologia (§4) — `DATABASE_URL` + ownership + membership — e diagnóstico.

---

### 3.14. Fase 12 — Plano de rollback do 4.3K (e de qualquer fase antes dele)

```
Se qualquer falha após o 4.3K:
1. DATABASE_URL restaurada para machine_facturas_staging
2. App reinicia (qualquer deploys desabilitada)
3. Os testes 505 verdes em < 2 min
4. Toda a cadeia criada permanece no PostgreSQL (objects inofensivos)
   — para remover completamente: DROP FUNCTIONS; DROP TABLE rate limit;
   ALTER TABLE 9 OWNER TO machine_facturas_staging; REVOKE mf_public_owner
   FROM machine_facturas_staging; DROP ROLE mf_public_owner;
```

**Nenhum rollback envolve perda de dados** — todas as operações são DDL reversível e grants/membership.
---

## 4. Plano de rollback por fase

### 4.1. Fase 2 — falha na transferência de ownership (das 9)

| Situação | Resposta |
|---|---|
| `ALTER TABLE` falha numa das 9 (ex.: online index build) | Parar; as que já foram transferidas podem ser devolvidas: `ALTER TABLE <done> OWNER TO machine_facturas_staging` — 100% reversível |
| Criação do role `mf_public_owner` falha (sem permissão) | Não prosseguir; pedir superuser para criar o role ou usar outra role |
| Falha a meio por timeout | Cada `ALTER TABLE OWNER` é atômico; recomeçar do punto de falha |

### 4.2. Fase 3 — falha na criação de funções ou rate-limit

| Situação | Resposta |
|---|---|
| Função `SECURITY DEFINER` falha (search_path, owner) | `DROP FUNCTION` limpa; recriar com correções |
| `PublicEndpointRateLimit` falha | Remover índice/tabela; remover chamada do código; numa emergência, a app volta a aceitar sem limite (v0.2 diz: fail-open local) |
| `GRANT EXECUTE` falha | função `REVOKE ALL` + recriar função; nada mais é afectado |

### 4.3. Fase 4 — falha na aplicação

| Situação | Resposta |
|---|---|
| React/Next.js não compila | reverter código; a RLS anterior (v0.2) não foi aplicada |
| Testes 505 quebram | diagnóstico; ver se a função devolve estrutura inesperada; corrigir a função ou o código; nunca alterar o schema da app para contornar |
| Page crash em runtime | `DATABASE_URL` volta a `machine_facturas_staging` e o deploy anterior é restaurado |

### 4.4. Fase 5 — falha nas policies

| Situação | Resposta |
|---|---|
| Policy quebra numa tabela | `DROP POLICY <policy>[;]` — até 116 operações possíveis; identificar qual quebra |
| `RhDocumentDraft` behaves weird | `ALTER TABLE "RhDocumentDraft" DISABLE ROW LEVEL SECURITY; DROP POLICY …;` |
| Teste de acesso falha inesperadamente | **nenhum dado é perdido**; queda para owner-run (app continua funcionando como hoje) |
| Queries retornam 0 linhas em staging | agir como se 4.3K fosse hoje; reverter DATABASE_URL antes de qualquer produção |

### 4.5. Fase 10 — falha no swap de DATABASE_URL

| Rapidez de detecção | Ação |
|---|---|
| Em 1–3 minutos | `DATABASE_URL` restaurado; app redeploy; 505 verde; nada mais é necessário |
| Em minutos | mesmo procedimento; investigar log |
| Em segundos | rollback instantâneo — nenhuma política chegou a ser tocada |

### 4.6. Fase 11 — falha em `prisma migrate deploy`

| Diagnóstico | Resposta |
|---|---|
| "permission denied to create schema" | o runner não tem nada; membership INHERIT confirma ownership? → passo 1: verificar membership; passo 2: tentar ALTER TABLE sem CREATE SCHEMA |
| DDL em tabela owner de `machine_facturas_staging` funciona | membership não atravessado → confirmar GRANT … TO; verificar `has_table_privilege('machine_facturas_staging','Invoice','CREATE')` |
| `prisma migrate deploy` falha mesmo | refazer Fase 2 ou pedir superuser para corrigir grants; não prosseguir |
| Migrations passam em staging | **sucesso**; validação real completa |

### 4.7. Recovery sem abrir cross-tenant

Garantir que nenhuma rollback produz estado em que um tenant lê dados de outro:

```
1. DATABASE_URL volta a machine_facturas_staging (bypass completo RLS)
2. Nenhuma policy foi removida — elas existem, mas não afectam o owner
3. Se as funções públicas foram já instaladas, o bypass costuma ver-lhes todo o conteúdo:
   mas sob machine_facturas_staging não deve haver conteúdos em qualquer role
4. Se alguma cosa lê como no antes do 4.3K: verifica-se com psql directo:
   - SET ROLE mf_app_nobypass → contar por tenant e cruzar com ao esquema conhecido
   - Resultado esperado: isolamento melhor (0 leaks); se inútil, desinstala as funções
```

---

## 5. Rate-limit local (LRU) — documentação

### 5.1. Limites conservadores por rota

| Endpoint | Limite | Janela | Justificação |
|---|---|---|---|
| `/f/<token>` | 15 req/min/IP | 60 s | recarregamentos legítimos do cliente |
| `/r/<token>` | 15 req/min/IP | 60 s | idem |
| `POST /api/team-invites/preview` | 5 req/min/IP | 60 s | resposta revela existência |
| `POST /api/team-invites/accept` | 3 req/min/IP | 60 s | efetua criação de conta |

### 5.2. Chaves

- `hash(endpoint ∥ ip)` — nunca o IP em claro nem o token
- Chaves eliminadas ao fim da janela (LRU bounded)
- Opcional: limite por token hash para bloquear tempestades por-token

### 5.3. Comportamento por ambiente

| Ambiente | Comportamento |
|---|---|
| Instance única (local dev) | LRU em memória; perfeito |
| Vercel serverless (2–3 instances) | Limite multiplicado por número de instâncias — mas melhor do que nada; não há garantia global |
| Cancelamento de processo | Contador perde-se — esperado; rate-limit não é controle primário; token é |

### 5.4. Se a tabela ou o serviço LRU ficarem indisponíveis

**Nunca falhar fechado.** Os links públicos continuam a renderizar a página. Um alerta é emitido (log ERROR). O token de 192 bits é o controle primário. O rate-limit é protecção defensiva.

### 5.5. Quando passar a Redis/distributed

- Volume > 100 pedidos/min por endpoint em mais de 2 instâncias de produção
- Ataques confirmados nas únicas métricas edge
- Necessidade de limites stricter (ex.: 1/min para accept) global
- Orçamento para Upstash Redis + custo de manutenção

### 5.6. Anti-oracle

- Respostas para token inválido/expirado/ratelimited: idênticas (mesmo HTML/tamanho; 404)
- `Cache-Control: no-store` em todas as rotas públicas

---

## 6. Critérios de aceitação

### 6.1. Isolamento entre dois tenants

| # | Teste | Critério |
|---|---|---|
| A-01 | `SET LOCAL ROLE mf_app_nobypass; SELECT count(*) FROM "Invoice" WHERE "tenantId" = '<tenant-A>'` | 0 sem contexto; 1's com `app.tenant_id='A'` |
| A-02 | Mesmo com `app.tenant_id='B'` | 1's with B; 0 com A |
| A-03 | Tenant A lê `InvoiceItem` via join | apenas as suas |
| A-04 | `Customer` / `Product` / `Payment` / `PaymentReceipt` | mesmo resultado |
| A-05 | `EmailDelivery` com `tenantId=NULL` | apenas admin via `is_admin=true` |
| A-06 | `RhDocumentDraft` | A isolado de B |

### 6.2. Role NOBYPASSRLS — operações

| # | Teste | Critério |
|---|---|---|
| B-01 | `SELECT … FROM "Invoice"` sem contexto | 0 linhas |
| B-02 | `INSERT INTO "Invoice" …` | error ou 0 linhas (política) |
| B-03 | `UPDATE` | idêntico |
| B-04 | `DELETE` | não suportado / 0 linhas |
| B-05 | `SELECT` com `app.tenant_id=''` | 0 linhas |
| B-06 | `SET LOCAL app.tenant_id='invalid-id'` | 0 linhas |
| B-07 | `SET LOCAL app.is_admin='true'` | acesso livre |
| B-08 | `SET LOCAL app.tenant_id=NULL` | 0 linhas |

### 6.3. Admin authorised

| # | Teste | Critério |
|---|---|---|
| C-01 | `is_admin=true` + `AdminAuditLog` | vê linhas |
| C-02 | `is_admin=true` + `User` universal | vê todas |
| C-03 | `is_admin=false` + `AdminAuditLog` | 0 linhas |
| C-04 | `requirePlatformPermission('audit.read')` | UI/API funcionam |

### 6.4. Links públicos

| # | Teste | Critério |
|---|---|---|
| D-01 | `/f/<token-válido>` | 200, documento renderiza |
| D-02 | `/f/<token-inexistente>` | 404 |
| D-03 | `/f/<token-expirado>` | 404 |
| D-04 | `/f/<DRAFT>` | 404 |
| D-05 | `/r/<token-válido>` | 200 |
| D-06 | `/r/<expirado>` | 404 |
| D-07 | `/r/<payment não-confirmado>` | aviso |
| D-08 | `POST /api/team-invites/preview` válido | 200 com name/email/role |
| D-09 | preview expirado | 400 |
| D-10 | `POST /api/team-invites/accept` unique | 1× success, 2.º → 400 |
| D-11 | SUPERADMIN aceita convite SUPPORT | `privilege-conflict`; nenhuma escrita |
| D-12 | 100 accepts concorrentes (stress) | todos falham com `invite-already-used` ou sucesso primeiro |

### 6.5. Migrations futuras

| # | Teste | Critério |
|---|---|---|
| E-01 | `prisma migrate deploy` no estado alvo | sucesso |
| E-02 | migration com ALTER TABLE em qualquer uma das 9 | sucesso (membership) |
| E-03 | rollback do 4.3K restabelece funcionamento | antes dos 505 verdes |
| E-04 | `npm run build` após mudança de role | succeeds |

### 6.6. Rollback sem perda de dados

| # | Procedimento | Critério |
|---|---|---|
| F-01 | reverter ownership das 9 (7.2) | app funciona como antes |
| F-02 | `DROP FUNCTION` | app funciona |
| F-03 | `DATABASE_URL` anterior | resposta 200 |
| F-04 | `DROP TABLE rate limit` | app funciona |
| F-05 | `prisma migrate deploy` após rollback | sucesso |

---

## 7. Matriz de autorização necessária por operação

| Operação | Role autorizado | Risco |
|---|---|---|
| `CREATE ROLE` | `postgres` (superuser) | alto (nova identidade) |
| `ALTER TABLE … OWNER TO` | `postgres` | alto (ownership) |
| `GRANT … TO` (membership) | superuser | alto |
| `CREATE POLICY` | owner da tabela ou superuser | médio |
| `ALTER TABLE … ENABLE ROW LEVEL SECURITY` | owner da tabela ou superuser | baixo |
| `CREATE FUNCTION SECURITY DEFINER` | owner da função (mf_public_owner) | médio |
| `GRANT EXECUTE` | owner da função | baixo |
| `DROP FUNCTION` | owner ou superuser | médio |
| `CREATE TABLE PublicEndpointRateLimit` | owner do schema (`machine_facturas_staging`) | baixo |
| `DATABASE_URL` | qualquer pessoa com acesso a `.env`/deploy | alto (produção) |
| `prisma migrate deploy` | owner ou membership | médio |
| `SET ROLE` | `postgres` (superuser) | alto |
| `COMMIT`/`ROLLBACK` de tudo acima | cada operação por si | baixo |

**Nenhum dos itens acima pode ser executado sem autorização expressa do utilizador para essa operação específica.**

---

## 8. Riscos e mitigação por fase

| Risco | Fase | Sev | Mitigação |
|---|---|---|---|
| Criar mf_public_owner sem permissão | 2 | alto | obter superuser; alternativa: A′ (owner actual) |
| Transferência quebra DDL futuro | 2 | médio | membership INHERIT resolve |
| Função quebra em staging | 3 | médio | rollback reversível em < 1 s |
| Rate-limit bloqueia clientes legítimos | 3/4 | médio | nunca fail-closed |
| Policies quebram fluxos válidos | 5 | **crítico** | validar com SET ROLE em staging primeiro |
| Perda de isolamento entre tenants | 5 | crítico | testes A-01..A-06 verdes antes de 4.3K |
| 505 testes quebram | 4/5 | baixo | diagnóstico iterativo |
| Segredo de conexão vaza | 10 | crítico | `.env` apenas; nunca imprimir |
| mf_public_owner usado como LOGIN | qualquer | crítico | NOLOGIN; auditoria periódica |
| Etapa A do payroll é tocada | qualquer | crítico | proibido — rejeição imediata |
| Documentos pessoais são tocados | qualquer | crítico | proibido — rejeição imediata |

---

## 9. Por que esta planificação é definitiva

1. Todas as opções alternativas foram documentadas e rejeitadas com motivo baseado em evidência em staging (`has_table_privilege`, `pg_auth_members`, `SET ROLE` negado como role não-membro).
2. Nenhuma fase depende de opinião; todas dependem de semântica PostgreSQL verificada e de ownership real das tabelas.
3. Rollback é possível em todos os pontos — não existem passos irreversíveis.
4. Cada fase produz provas formais (testes, documentos, verificações) — nada passa despercebido.

---

## 10. Conclusão e posição actual

**Veredicto do plano: APROVADO COM RESERVAS.**

O plano é completo, consistente e executável sob autorização fase a fase:

- A ordem proposta **não é por conveniência documental** — cada dependência está justificada tecnicamente (§3)
- A troca de `DATABASE_URL` é inequivocamente o último passo (4.3K)
- A separação runtime/runner/owner é o objectivo central e cada role tem função exclusiva
- Os riscos são manejáveis e os rollbacks são todos reversíveis sem perda de dados
- **Nenhuma fase é iniciada sem autorização explícita do utilizador para essa fase.**

**Recomendação formal:** aprovar o plano como referência de execução; aguardar ordem expressa para iniciar; a primeira fase é a `4.3I` (harness de teste SET ROLE) seguida da `4.3H` (funções públicas). A Etapa A do payroll permanece intocada.
