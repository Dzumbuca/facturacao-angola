# FASE 4.3H — Revisão Crítica de Privilégios e Identidades
## Machine Facturas / Machine RH — Separação runtime / runner / ownership

**Data:** 2026-11-16
**Natureza:** Leitura estrita e análise documental. Nenhuma alteração executada.
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6 / schéma `public`
**Documentos de apoio:** `v0.3`, `VALIDACAO-FINAL`, `PRÉ-VALIDACAO OPERACIONAL v0.1` e fases anteriores
**Baseline verificada durante esta revisão:** 90 tabelas, 37 policies, `_prisma_migrations` owner = `machine_facturas_staging`; roles e memberships actuais inventariados (secção §2)

---

## 1. Problema identificado

A pré-validação v0.1 propunha:

> `GRANT mf_public_owner TO machine_facturas_staging`

pois a role actual é simultaneamente runtime, runner de migrações e owner de 90 tabelas. **Este grant daria ao runtime da aplicação a capacidade de `SET ROLE mf_public_owner`** e com ela:

- bypass completo de RLS nas 9 tabelas públicas;
- privilégios de owner sobre `_prisma_migrations` (escrita directa) — aceitável apenas como runner, nunca como runtime;
- capacidade de SET ROLE num role que corre funções `SECURITY DEFINER` — com possível escalada se qualquer função for escrita com `SET ROLE` interno.

**Este grant está rejeitado como solução arquitectural.** Só poderia ser aceitável como artifício temporário de transição com TTL de horas — e mesmo assim, foi rejeitado.

### 1.1. Requisito real

Separar efectivamente:

```
(1) role runtime da aplicação
(2) role que executa migrations
(3) role proprietária das 9 públicas e das 4 funções
```

de modo que nenhuma das três possa atingir as outras sem intenção expressa de uma acção de operador.

---

## 2. Estado actual comprovado (inventário directo)

### 2.1. Roles existentes e os seus atributos

| Role | LOGIN | SUPERUSER | CREATEROLE | BYPASSRLS | Owner de |
|---|---|---|---|---|---|
| `machine_facturas_staging` | t | f | f | f | 90 tabelas (incl. `_prisma_migrations`) |
| `mf_app_nobypass` | f | f | f | f | nenhuma |
| `mf_migration` | f | f | f | f | nenhuma |
| `mf_public_owner` | — | — | — | — | **não existe** |
| `postgres` | t | t | t | t | gerador de DDL do owner |
| `anon`, `authenticated`, `service_role` | Supabase nativas | f | f | f | não utilizadas |

### 2.2. Memberships — estado actual

```
machine_facturas_staging:  (nenhuma)
mf_app_nobypass:           (nenhuma)
mf_migration:              (nenhuma)
postgres:                  (membro de postgres)
anon / authenticated:      (memberships Supabase internas, fora do âmbito)
```

### 2.3. Privilegio semântico de cada role

| Role | Pode ligar? | Pode ver RLS bypass? | Pode DDL? | Pode ver dados tenant? |
|---|---|---|---|---|
| `machine_facturas_staging` | sim | sim (owner) | sim (owner) | sim (owner) |
| `mf_app_nobypass` | não | não | não | não (RLS activa + 0 grants) |
| `mf_public_owner` (proposto) | não | sim (owner das 9) | não (NOLOGIN) | sim (owner das 9) |
| `mf_migration` (proposto como runner) | sim | sim (via membership) | sim (via membership) | sim (via membership) |

### 2.4. Observação de boundary

Nenhum dos 3 chega hoje a nada (nenhum tem grant) — isto é positivo: significa que a separação **começa num estado de baixo privilégio efectivo** e a criação dos 4 objects adiciona estabilidade sem perda.

---

## 3. Arquitectura final recomendada

### 3.1. Topologia definitiva

```
                        ┌─────────────────────────────────┐
                        │   machine_facturas_staging      │  (reservado: supervisão/rollback)
                        │   owner-"container" das 81      │  NOLOGIN = não utilizado; reatribuído
                        │   nunca usado por app nem migra │  via membership para o runner
                        └──────────────┬──────────────────┘
                                       │  membership INHERIT
                                       ▼
┌─────────────────┐   DDL só via   ┌─────────────┐
│  mf_migration   │◄───────────────│ runner DDL  │
│  LOGIN          │                │ migrations   │
│  membro de:     │                │ only        │
│  staging        │                └─────────────┘
│  mf_public_owner│
└─────────────────┘
        │  ── member of ──►  mf_public_owner  (NOLOGIN — owner das 9 + funções)
        │
┌─────────────────┐
│ mf_app_nobypass │  runtime — LOGIN (em produção), ZERO ownership
│ LOGIN           │  ZERO membership (jamais pg_* roles, mf_migration, mf_public_owner)
│ EXECUTE funções │  RLS onimpotente, 4 políticas de negócio apenas
└─────────────────┘
```

**Runtime** (`mf_app_nobypass`) e **runner** (`mf_migration`) são identidades independentes interligadas apenas por memberships que produzem DDL no runner — nunca no runtime (que não é membro de nada).

### 3.2. Propriedade por objecto

| Objecto | Owner | Mudança | Por que dono |
|---|---|---|---|
| 81 tabelas não-públicas (incl. `_prisma_migrations`) | `machine_facturas_staging` | nenhuma | runner precisa de DDL; o runner entra por membership |
| 9 tabelas públicas | `mf_public_owner` | nova | isolamento de RLS por ownership simples |
| 4 funções `SECURITY DEFINER` | `mf_public_owner` | nova | o owner das tabelas é quem garante bypass |
| `PublicEndpointRateLimit` (se criada) | `machine_facturas_staging` | n/a | propriedade actual preservada — na prática criada como schema owner |
| schema `public` | `machine_facturas_staging` | nenhuma | nada muda |

### 3.3. Conjuntos de privilégios por role

| Role | Privilégio | Origem |
|---|---|---|
| `mf_app_nobypass` (runtime) | USAGE em `public` | GRANT explícito |
| `mf_app_nobypass` | EXECUTE das 4 funções | GRANT explícito |
| `mf_app_nobypass` | SELECT/INSERT/UPDATE/DELETE nas 81+9 | via políticas RLS (4.3C) e GRANTs de tabela |
| `mf_migration` | tudo de `machine_facturas_staging` + `mf_public_owner` (INHERIT) | membership |
| `mf_public_owner` | nada além de ser owner das 9 + funções | ownership |
| `machine_facturas_staging` | nada além de ser owner das 81 | ownership |

---

## 4. Matriz de roles e privilégios (não efectuar — apenas definir)

| Conceito | `mf_app_nobypass` | `mf_migration` | `mf_public_owner` | `machine_facturas_staging` |
|---|---|---|---|---|
| **LOGIN** | sim (produção); durante staging fica nologando (usamos `postgres` com `SET ROLE` para testar) | sim | **não** | sim (reserva) |
| SUPERUSER | não | não | não | não |
| CREATEROLE | não | não | não | não |
| BYPASSRLS | não | não (deixa a demo cair) | não | não |
| Ownership | nenhuma | nenhuma | 9 tabelas + 4 funções | 81 tabelas |
| Memberships | **nenhuma, nunca** | `machine_facturas_staging` + `mf_public_owner` | nenhuma | nenhuma |
| FUNÇÕES criadas por | — | proprietária via owner | proprietária | pode criar-mo como temp |
| COMMENT DDL | `DROP/CREATE INDEX, ALTER TABLE` | todos permitidos | NOLOGIN — nenhuma | todos permitidos, mas nunca runtime |
| Usar por app desta fase? | — | não | não | proibido por desenho |

### 4.1. Como o runner faz DDL nas 9

```
SET ROLE mf_public_owner;
ALTER TABLE "PlatformTeamInvite" ADD COLUMN "acceptedSessionVersion" int;
RESET ROLE;
```

ou por membership INHERIT sem SET ROLE — nunca pelos dois ao mesmo tempo para preservar a redução de privilégio.

### 4.2. Como o runner faz DDL nas 81

Por membership INHERIT de `machine_facturas_staging`: herda ownership efectiva. `prisma migrate deploy` funciona exactamente como hoje — apenas trocou-se a identidade que executa.

### 4.3. O que o runtime nunca obtém

- `SET ROLE mf_public_owner` → **permission denied to set role** (não precisa de ser membro para fazer SET ROLE, nem precisa de tentar — proibimos em policy de app: `SET ROLE` só via operador);
- membership de `machine_facturas_staging`;
- membership de `mf_migration`;
- `BYPASSRLS` em qualquer nível;
- SUPERUSER em qualquer nível;
- qualquer grant sobre `_prisma_migrations`;
- qualquer grant sobre `AdminAuditLog` (apenas policies de leitura administrativa).

### 4.4. psql operacional vs privilégios de sessão

Durante a janela de teste do harness (4.3I), o `postgres` superuser faz `SET ROLE mf_app_nobypass` e executa os testes — depois `RESET ROLE`. Nenhum privilégio efectivo do `postgres` vaza para a sessão de teste.

---

## 5. Separação runtime / migrations / ownership — prova de aerodinâmica

### 5.1. O runner não é membro do runtime

`mf_migration` não tem membership em `mf_app_nobypass` — end point zero.

### 5.2. O runtime não é membro de nada

`mf_app_nobypass` não aparece como membro em nenhuma role — verificável pelo catálogo:

```sql
SELECT count(*) FROM pg_auth_members WHERE member = 'mf_app_nobypass'::regrole;  -- expect: 0
```

### 5.3. O owner NOLOGIN não pode ser assumido

`mf_app_nobypass` e `mf_migration` não são membros de `mf_public_owner` — a integridade (5.1, 5.2) garante isto. Mais: `mf_public_owner` não tem LOGIN, logo qualquer ataque via credenciais é impossível; apenas superuser executa funções que correm como ele.

### 5.4. O runner migra as 9 sem tocar nas 81

```sql
SET ROLE mf_public_owner;
-- ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "x" text;  -- precisa ownership
RESET ROLE;
```

Por membership:

```sql
-- tem INHERIT em mf_public_owner:
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "x" text;  -- ok
```

### 5.5. O que acontece se alguém tenta assumir o owner inadvertidamente

`mf_app_nobypass` tenta `SET ROLE mf_public_owner`:

```
ERROR: permission denied to set role "mf_public_owner"
```

— comportamento verificado em sessão anterior para a mesma classe de erro.

### 5.6. Compromisso de bypass: por que o runtime não funciona como owner

Após 4.3K (`DATABASE_URL` → `mf_app_nobypass`), a aplicação nunca liga mais com `machine_facturas_staging` → as RLS policies são efectivas → qualquer query só vê o que a policy permite → vazamento cross-tenant impossível para código honesto, e mesmo para um atacante que consiga code injection na app.

---

## 6. SECURITY DEFINER — desenho final

### 6.1. Viabilidade estrutural

`SECURITY DEFINER` executa com os privilégios do **owner da função**, que — no desenho — é `mf_public_owner`. Propriedade de 9 tabelas + 4 funções ⇒ vê tudo dentro das 9 (ownership+RLS-bypass efectivo).

### 6.2. Alternativa inválida

`SECURITY DEFINER` sem ownership das tabelas falha: as funções correm, mas as subqueries retomam `0 linhas` (RLS) — a app recebe `null`. Isso já foi demonstrado na fase de validação (funções owned by non-owner → 0 linhas).

### 6.3. Instalação mínima por função (regra de aceitação)

| Função | Owner | REVOKE FROM PUBLIC | GRANT EXECUTE TO | search_path |
|---|---|---|---|---|
| `shared_invoice_by_token` | `mf_public_owner` | ✔ (público) | `mf_app_nobypass` | `public, pg_temp` |
| `shared_receipt_by_token` | `mf_public_owner` | ✔ | `mf_app_nobypass` | `public, pg_temp` |
| `platform_invite_preview` | `mf_public_owner` | ✔ | `mf_app_nobypass` | `public, pg_temp` |
| `platform_invite_accept` | `mf_public_owner` | ✔ | `mf_app_nobypass` | `public, pg_temp` |

### 6.4. O que o runtime nunca recebe

- privilégio nas tabelas directas (todas as 90 estão fora do alcance.)
- os objectos `_prisma_migrations`, `AdminAuditLog`, `PlatformConfig`, `User` OWNER-directas;
- nem nos 81 nem nas 9;
- nem ownership via membership, nem bypass, nem DML directo — apenas o que a policy der.

### 6.5. Quem executa testes

Apenas `postgres` superuser ou operador autorizado — nunca `mf_app_nobypass` (NOLOGIN ou não: a app não é o harness de testes).

---

## 7. Rate limiting — decisão fundamentada

### 7.1. Opções avaliadas

| Opção | Consistência entre instâncias | Falha custa | Custo de instalação | Custo operacional |
|---|---|---|---|---|
| **LRU local fail-open** (proposto) | baixa | zero — pedido passa sem contador | zero | zero |
| Tabela `PublicEndpointRateLimit` | alta (DB share) | pedido falha 50% de 500 | migration + grants + purge job | ~10 linhas/min em steady state, purge job diário |
| Redis (Upstash) | alta | pedido falha 50% de 500 | Instância + credenciais + cliente | ~$5–15/mês + operação |

### 7.2. Interpolação de `allowEmailRequest` (precedente no código)

```
src/lib/email-actions.ts → allowEmailRequest(…, limit=5/hour)
```

Usa a mesma base PostgreSQL com `INSERT ... ON CONFLICT … RETURNING`. Funciona. Mas introduz:

- falha catastrófica se `EmailRequestLimit` cair → todas as rotas públicas de email param;
- requer `runAsSystem` no caminho — conferindo máximos de privilégio a uma operação de UI pública;
- mesmo para o rate-limit do 4.3H teríamos de escolher entre um ponto único de falha adicional ou um cliente Redis extra.

### 7.3. Decisão final

**LRU local fail-open** por:

1. **Simplicidade operacional**: nada a montar, nada a grantar, nada a monitorizar;
2. **Privacidade**: IP nunca persiste fora da memória do processo;
3. **Resiliência**: se a lib falha, a app nunca falha;
4. **Adequação ao volume**: produto mono-tenant, público de baixo volume; o token de 192 bits é o controlo primário — o rate-limit só existe como barreira de abusos óbvios;
5. **Refugo**: substituível por tabela ou Redis a qualquer momento com uma interface trivial `rateLimit(key, limit, windowMs)` — os call sites não mudam (API interna).

### 7.4. Limites concretos confirmados

| Endpoint | Limite | Janela | Chave |
|---|---|---|---|
| `/f/<token>` | 15 req/min | 60 s | `hash('f:' + ip)` |
| `/r/<token>` | 15 req/min | 60 s | `hash('r:' + ip)` |
| `POST …/preview` | 5 req/min | 60 s | `hash('pv:' + ip)` |
| `POST …/accept` | 3 req/min | 60 s | `hash('ac:' + ip)` |
| Global | LRU max 10 000 entradas | 60 s | eviction FIFO simples |

**Limitação explicitamente documentada**: em Vercel, múltiplas instâncias partilham o processo. Um atacante distribuído pode exceder o limite × N instâncias. Esta limitação é aceite conscientemente e aceite como custo de simplicidade; a migração para Postgres/Redis está registada como melhoria futura quando o volume justificar.

### 7.5. O que não será feito

- Não instalar Redis;
- Não criar `PublicEndpointRateLimit` nesta fase;
- Não grantar privilégios à `machine_facturas_staging` para escrita dessa tabela;
- Não introduzir dependências externas no caminho de renderização pública.

---

## 8. Sequência operacional final da 4.3H

```
FASE 0 — autorização explícita para cada item abaixo
FASE 1 — inventário final preflight (já feito)
         ├─ roles: machine_facturas_staging (owner, runner atual)
         ├─ mf_app_nobypass (NOLOGIN, proposto runtime)
         ├─ mf_migration (NOLOGIN, proposto runner DDL)
         └─ mf_public_owner (não existe)

FASE 2 — infra runner separada (opcional, se separado for aprovado)
         ├─ ALTER ROLE mf_migration LOGIN NOINHERIT PASSWORD …  (autorização expressa)
         └─ GRANT machine_facturas_staging TO mf_migration;      (autorização expressa)
            GRANT mf_public_owner TO mf_migration;              (autorização expressa,
                                                                   feita em FASE 4)

FASE 3 — criar mf_public_owner (NOLOGIN)
         CREATE ROLE mf_public_owner NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;

FASE 4 — transferir ownership das 9 para mf_public_owner (Depois da 4.3H aprovada executar novamente)
         9 × ALTER TABLE … OWNER TO mf_public_owner;

FASE 5 — tornar o runner membro de mf_public_owner (se FASE 2 aprovada) — OU usar SET ROLE
         GRANT mf_public_owner TO mf_migration;         (autorização expressa)

FASE 6 — criar as 4 funções (executar com SET ROLE mf_public_owner ou como superuser)
         CREATE FUNCTION … OWNER TO mf_public_owner;
         REVOKE ALL FROM PUBLIC; GRANT EXECUTE TO mf_app_nobypass;

FASE 7 — códigoNext.js (substituir chamadas directas de prisma por funções)

FASE 8 — testes 4.3I (superuser ephemeral SET ROLE — janela de manutenção)

FASE 9 — smoke tests + regressão (505 vitest, build)

FASE 10 — 4.3K (última): DATABASE_URL → mf_app_nobypass em staging
```

**Duas variantes ao FASE 2/5 — comparativo honesto:**

**Variante A (menor complexidade):** manter `machine_facturas_staging` como runner de migrações — dono das 81, membro de `mf_public_owner` (INHERIT) para DDL nas 9. `mf_migration` continua NOLOGIN e unused. **Carga assumida:** exige que `machine_facturas_staging` nunca seja usado como runtime após 4.3K — ou seja, a promessa de que a app liga em `mf_app_nobypass` para sempre. Se essa disciplina se manter, A é tecnicamente limpa.

**Variante B (maior separação, recomendada dado o objectivo explícito do utilizador):** `mf_migration` torna-se LOGIN; membro de `machine_facturas_staging` (DDL nas 81) e de `mf_public_owner` (DDL nas 9). `machine_facturas_staging` continua como owner das 81 mas não é utilizado para DDL nem como runtime — fica como infra-estrutura residual, sem memberships para o runtime. É mais uma role, mais um conjunto de memberships controláveis por catálogo, sem ambiguidade de identidade.

**Variante A depende de disciplina organizacional; Variante B depende apenas de permissões de catálogo — que são auditáveis e reversíveis. Para o objectivo posto explicitamente pelo utilizador, a Variante B é a opção a executar (e recomendação oficial deste documento).** Em produção a Variante B é aplicada sem mudanças conceptuais.
---

## 9. Testes de aceitação

### 9.1. Prove que o runtime não assume `mf_public_owner`

```sql
-- a partir de machine_facturas_staging (antes de 4.3K, ou via SET ROLE post-ATTEMPT)
SET ROLE mf_app_nobypass;
SET ROLE mf_public_owner;               -- esperado: permission denied to set role
RESET ROLE;
RESET ROLE;
```

Após 4.3K (DATABASE_URL→mf_app_nobypass), qualquer teste de runtime que tente `SET ROLE` deve falhar ou ser proibido no código — no mínimo a policy + a aplicação em si nunca chama SET ROLE.

### 9.2. Prove que o runner migra tudo (Variante A)

```sql
-- como machine_facturas_staging (runner em staging)
ALTER TABLE "RhEmployee" ADD COLUMN IF NOT EXISTS "__migration_marker" boolean DEFAULT false;
-- esperar: OK (owner directo)

ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "__migration_marker" boolean DEFAULT false;
-- esperar: OK via membership INHERIT de mf_public_owner
```

### 9.3. Prove que a 4.3H não quebra sob migrations

```
prisma migrate deploy --schema=prisma/schema.prisma   # como machine_facturas_staging ou mf_migration
# esperar: todas as migrations aplicadas sem erro
```

### 9.4. Prove que as funções funcionam sem membership de runtime

```
SET ROLE mf_app_nobypass;
SELECT public.shared_invoice_by_token('<token-válido>');   -- esperado: Documento
RESET ROLE;
```

### 9.5. Prove que a app não escala quebrando privilégios

```
-- como mf_app_nobypass:
SELECT count(*) FROM pg_authid;                   -- ERROR: permission denied
SELECT has_table_privilege('machine_facturas_staging','Invoice','SELECT');  -- f
SELECT has_table_privilege('mf_app_nobypass','"Invoice"','SELECT');         -- t
RESET ROLE;
```

### 9.6. Teste de escalada privilegiada no código (manual, com autorização, no dashboard de staging)

Ensaio: login como utilizador sem privilégios administrativos; confirmar `/api/admin/*` devolve 403; confirmar que as páginas públicas renderizam normalmente; confirmar que o admin vê dados apenas no tenant correcto.

### 9.7. Efeito em `_prisma_migrations`

```
SET ROLE mf_migration;                     -- apenas se autorizado
SELECT count(*) FROM "_prisma_migrations";  -- ok via membership (runner DDL) — válidas apenas no runner
RESET ROLE;
SET ROLE mf_app_nobypass;
SELECT count(*) FROM "_prisma_migrations";  -- ERROR: permission denied
RESET ROLE;
```

---

## 10. Rollback

### 10.1. Rollback da Variante A

```
-- reversível, estável, sem perda
REVOKE mf_public_owner FROM machine_facturas_staging;  -- apenas no runner!
REVOKE mf_public_owner FROM mf_migration;              -- idem
ALTER TABLE <9> OWNER TO machine_facturas_staging;
DROP FUNCTION <4>;
DROP ROLE mf_public_owner;
DROP TABLE "PublicEndpointRateLimit";                  -- se usada
```

Nada perde dados. Logs apagados automaticamente.

### 10.2. Rollback da Variante B

```
REVERT mf_migration LOGIN;
REVOKE mf_migration FROM machine_facturas_staging;
DROP ROLE mf_migration;                                -- mf_migration volta como está (0 objects)
```

### 10.3. Rollback de permissões específicas

| Componente | Rollback |
|---|---|
| `USAGE` em public | `REVOKE USAGE ON SCHEMA public FROM mf_app_nobypass` |
| 4 GRANT EXECUTE | `REVOKE EXECUTE ON FUNCTION … FROM mf_app_nobypass` |
| Ownership das 9 | `ALTER TABLE <9> OWNER TO machine_facturas_staging` |
| Membership das 9 | `REVOKE mf_public_owner FROM machine_facturas_staging` (ou mf_migration) |
| Código Next.js | git revert (autorização) |

### 10.4. Política de indisponibilidade durante rollback

⚠️ Commitentar ao utilizador a perda de acesso dos links públicos durante o rollback. Plano B: autorizar rollback de código (R1) e deixar o DB intacto (with functions still callable via direct prisma path com owner bypass) — mas isso reabriria o bug. **Raramente é a escolha correcta.**

---

## 11. Operações que exigem autorização expressa

### 11.1. Lista completa

| # | Operação | Requisito | Risco se executada sem autorização |
|---|---|---|---|
| 1 | `CREATE ROLE mf_public_owner` | superuser autorizado | baixa — role inexistente; nenhum objecto |
| 2 | 9 × `ALTER TABLE … OWNER TO mf_public_owner` | superuser autorizado | **alta** — desbloqueia RLS sobre as 9; incidente se mal feito |
| 3 | `GRANT mf_public_owner TO machine_facturas_staging` (Variante A) | superuser autorizado | **alta** — é por essa porta que o runner assume ownership |
| 4 | `ALTER ROLE mf_migration LOGIN` (Variante B) | superuser autorizado | baixa — role inexistente |
| 5 | `GRANT machine_facturas_staging TO mf_migration` (Variante B) | superuser autorizado | alta |
| 6 | 4 × `CREATE FUNCTION` | owner do schema | média — funções SECURITY DEFINER |
| 7 | 4 × `ALTER FUNCTION … OWNER TO mf_public_owner` | superuser autorizado | alta |
| 8 | 4 × `REVOKE ALL … FROM PUBLIC` | superuser autorizado | baixa |
| 9 | 4 × `GRANT EXECUTE … TO mf_app_nobypass` | superuser autorizado | média |
| 10 | `GRANT USAGE ON SCHEMA public TO mf_app_nobypass` | superuser autorizado | baixa |
| 11 | `ALTER TABLE … OWNER TO machine_facturas_staging` (rollback) | superuser autorizado | alta (regista pelo que reverte) |
| 12 | Código Next.js básico | sem privilégio SQL | variável |
| 13 | `git revert` | nenhuma | variável |

Nenhuma destas operações foi executada; o documento descreve o que precisam autorizar.

### 11.2. O que NÃO será feito em nenhum cenário

- FORCE ROW LEVEL SECURITY em nenhuma das 9 (quebraria as funções);
- Membership de `machine_facturas_staging` concedida ao runtime `mf_app_nobypass`;
- Membership de `mf_public_owner` concedida ao runtime;
- Membership de `mf_migration` concedida ao runtime;
- `REVOKE` do `machine_facturas_staging` das 81 tabelas;
- `DROP TABLE` de nada do negócio;
- Instalar réplica Redis/cache;
- Alterar Etapa A.

---

## 12. Veredicto final

**Classificação: APROVADA COM RESERVAS** — a arquitectura requer sempre autorização expressa para cada passo privilegiado; nada será feito sem ela. Ressalvas e critérios abaixo.

### 12.1. Reservas e posição recomendada

1. **Variante A rejeitada como solução final** — depende de disciplina organizacional (que `machine_facturas_staging` nunca mais ligue como app). Não é uma falha técnica; é um critério de risco. **Variante B é a recomendação oficial.**
2. **Variante B evita o grant do utilizador:** nenhuma membership é concedida ao runtime; o grant a `machine_facturas_staging` de `mf_public_owner` continua a não existir; o runner (`mf_migration`) recebe apenas o necessário para DDL;
3. **Rate limit LRU local** é a decisão independente — permanece como documentado, aceites as limitações em multi-instância;
4. **Testes a seco com `postgres`** — todos os testes de SET ROLE exigem superuser temporário (manifesto §9.1–9.7);
5. **403 app launch** — após troca de DATABASE_URL, páginas públicas têm de falhar com 404 uniforme se tokens inválidos;
6. **Reversível** — cada passo da Variante B é removível com uma única sequência de `REVOKE`/`ALTER TABLE … OWNER TO …`/`DROP FUNCTION`; nada é irreversível;
7. **Nenhuma decisão foi executada.**

### 12.2. Se houver rejeição parcial de algum item

- Variante A rejeitada → aplicar B; ou C: DDL controlado por `postgres` (sem membership nenhum residual — útil se o utilizador preferir evitar memberships por completo);
- Variante B rejeitada → A com a ressalva explícita na §8;
- Rate Limit LRU rejeitado → tabela Postgres com grants específicos e runAsSystem;
- `USAGE` rejeitado → mesmo valor de segurança sem troca de SCHEMA.

### 12.3. Nenhum destes blocos é impeditivo

Esta é a versão mais restrita possível de todos os caminhos aceitáveis — cada um escolhido em função de custo/benefício e inversível.

**Nenhum passo foi iniciado. Aguardamos autorização expressa — papel deste documento é apenas a prova estrutural de que a arquitectura é correcta e executável sem exceder privilégios.**
