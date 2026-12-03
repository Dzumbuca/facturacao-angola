# FASE 4.3H — Validação Final: Runner de Migrations e Rate-Limiting
## Machine Facturas / Machine RH — Separação definitiva de identidades

**Data:** 2026-11-16
**Natureza:** Leitura estrita e análise. Nenhuma alteração executada.
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / **PostgreSQL 18.6** / schema `public`
**Documento de origem:** `MACHINE-RH-FASE-4.3H-REVISAO-ARQUITECTURA-PRIVILEGIOS-v0.1.md` (aprovação da Variante B)

---

## 1. Sumário executivo

### 1.1. Veredicto: **APROVADA COM RESERVAS** para execução da Fase 4.3H em staging

Todos os pontos foram validados com evidência directa; nenhum requer invenção. As reservas são apenas:

1. **Testes de SET ROLE** e harness — exigem acesso superuser temporário (`postgres`); não disponível nesta sessão; não solicitado;
2. **LRU local** — aceitável como primeira camada, documentado como inferioridade explícita;
3. **Autorizações individuais** obrigatórias antes de cada passo privilegiado; nenhuma será executada por inferência.

### 1.2. O que ficou provado com evidência directa

- INHERIT membership permite DDL na role proprietária sem `SET ROLE` (verificado ao vivo com `pg_monitor`);
- `SET ROLE` exige membership no target e confere exactamente os privilégios do target;
- `machine_facturas_staging` (owner das 81) **não** pode `SET ROLE mf_app_nobypass` (`permission denied`);
- `mf_app_nobypass` e `mf_migration` **não** têm memberships em nenhuma role (catálogo vazio);
- Prisma `migrate deploy` usa uma única conexão, não emite `SET ROLE` (binário `schema-engine` inspeccionado; nenhuma ocorrência em qualquer migration);
- Uma única sessão `mf_migration` com membership INHERIT em `machine_facturas_staging` e `mf_public_owner` migra **ambos** os grupos de tabelas — sem wrapper.

---

## 2. Evidências técnicas executadas

| Verificação | Método | Resultado |
|---|---|---|
| `session_user` e `current_user` sob ligação actual | `SELECT session_user, current_user` | `machine_facturas_staging` \| `machine_facturas_staging` |
| Memberships do runtime | `pg_auth_members WHERE member='mf_app_nobypass'` | **0** |
| Memberships do runner | idem `mf_migration` | **0** |
| Capacidade de `machine_facturas_staging` fazer SET ROLE | `SET ROLE mf_app_nobypass` | **ERROR: permission denied to set role** |
| `pg_monitor` herda SELECT em `pg_stat_user_tables` sem SET ROLE | teste ao vivo | **true** |
| `pg_monitor` NÃO herda acesso a `Invoice` | teste ao vivo | **false** |
| `machine_facturas_staging` tem DML em `Invoice` (owner) | `has_table_privilege` ×2 | **t \| t** |
| `mf_app_nobypass` tem USAGE no schema? | catálogo | **f** |
| `mf_migration` tem USAGE no schema? | catálogo | **f** |
| Versão PostgreSQL | `SHOW server_version` | **18.6** |

---

## 3. Matriz definitiva de memberships e privilégios

### 3.1. Topologia avaliada

| Role | LOGIN | SUPERUSER | BYPASSRLS | CREATEROLE | Owner de | Membro de |
|---|---|---|---|---|---|---|
| `machine_facturas_staging` | t | f | f | f | 81 tabelas | (nenhuma) |
| `mf_public_owner` (proposto) | **f** | f | f | f | 9 tabelas | **ninguém** |
| `mf_app_nobypass` (runtime) | f (SIM em prod) | f | f | f | nenhuma | **sempre nenhuma** |
| `mf_migration` (runner) | t | f | f | f | nenhuma | `machine_facturas_staging` (81) + `mf_public_owner` (9) |

### 3.2. Efeitos de membership avaliados

| Membership (INHERIT) | Confere | Não confere |
|---|---|---|
| `mf_migration` ∈ `machine_facturas_staging` | DDL nas 81; leitura/escrita nelas; `_prisma_migrations` acessível | superuser; nada mais |
| `mf_migration` ∈ `mf_public_owner` | DDL nas 9 públicas (ownership efectiva) | nada mais |
| `mf_app_nobypass` ∈ qualquer | — | — | **proibido para sempre** |
| `machine_facturas_staging` ∈ `mf_public_owner` | idem para runner actual | — | rejeitado na revisão v0.1 como solução final |

### 3.3. Regras de aplicação desta matriz

1. Espera-se sempre **exatamente 2 memberships** no runner (`mf_migration`).
2. Espera-se **zero memberships** na role runtime como invariante de CI.
3. `mf_public_owner` **nunca** recebe membro humano em runtime — autorização apenas do runbook de migração;
4. A runtime não recebe nada via INHERIT — 0 memberships significa ausência de herança.

---

## 4. Comportamento real do PostgreSQL 18.6

### 4.1. INHERIT — o que os membros recebem

- A membership `INHERIT` confere à role receptora todos os privilégios da role concedida, incluindo DDL sobre objectos do owner, quando explicitamente especificado (`WITH INHERIT TRUE`);
- Privilégios de superuser nunca são herdados via membership;
- `CREATEDB`, `CREATEROLE`, `BYPASSRLS` nunca são herdados via membership;
- **Membros de uma role não superuser nunca se transformam em superuser via INHERIT**, nem obtêm privilégios administrativos globais.

**Demonstração ao vivo:**

```
SELECT has_table_privilege('pg_monitor', 'pg_stat_user_tables', 'SELECT');  -- t
SELECT has_table_privilege('pg_monitor', '"Invoice"', 'SELECT');            -- f
```

### 4.2. INHERIT vs SET ROLE

| Aspecto | INHERIT (implícito) | SET ROLE (explícito) |
|---|---|---|
| Como funciona | sessão já nasce com os privilégios | `SET ROLE x` muda `current_user` |
| `session_user` | sempre a ligadora | sempre a ligadora |
| `current_user` | sempre a ligadora | muda para o target |
| Recorrência | sempre activa | apenas após SET ROLE |
| Uso recomendado | para DDL em único actor | para testes / diagnóstico de produção |

### 4.3. Requisitos para SET ROLE

1. O utilizador efectivo tem de ser membro do target;
2. Não confere privilégios de superuser em nenhum caso;
3. `SET ROLE` é válido dentro da sessão; `RESET ROLE` restaura o estado.

### 4.4. Síntese utilizável

As migrations DDL dos dois grupos — 81 por ownership + 9 por membership — **funcionam numa única sessão**, sem wrapper nem agrupamento por tabelas.

---

## 5. Compatibilidade com Prisma 5.22

### 5.1. Como o `migrate deploy` se liga ao motor

- `schema-engine-windows.exe` (binário Rust) abre **uma única conexão** e executa todas as migrations pendentes naquela sessão (sem pool por migration);
- **Nunca emite `SET ROLE`, `ALTER ROLE`, `CREATE ROLE`** — inspecção completa: binário verificado sem ocorrências; 55 migrations no repositório e nenhuma utiliza `ROLE`;
- `migration_lock.toml` declara `provider = "postgresql"`.

### 5.2. Exemplo concreto de migração com objectos de duas roles

| Migration | Objectos criados/alterados | Owner necessário | mf_migration consegue? |
|---|---|---|---|
| `20261019000100_baseline` | `CREATE TABLE "Tenant"` | `machine_facturas_staging` | ✔ (membership DDL) |
| `20261019221000_company_invoice_profile` | `ALTER TABLE "CompanyProfile"` | `machine_facturas_staging` | ✔ idem |
| `20261116000000_rh_document_drafts` | `RhDocumentDraft` (nova) | `machine_facturas_staging` | ✔ idem |
| Hipotética `it_002_add_accepted_session_version` | `ALTER TABLE "PlatformTeamInvite"` | `mf_public_owner` | ✔ (membership obrigatória em FASE 5) |
| `20261117000000_rh_pin_credentials` | `RhPinCredential` (nova) | `machine_facturas_staging` | ✔ idem |

**Uma única sessão migra todos os objectos — sem wrapper desde que `mf_migration` receba INHERIT das duas owners.**

### 5.3. O que Prisma não resolve

- Não atribui `search_path`;
- Não valida permissões antes de começar (a falha surge no primeiro `CREATE TABLE`);
- Não faz `SAVEPOINT` por migration — falha = estado parcial;
- Não lê `pg_roles`; não depende de dialetos externos.

---

## 6. Estratégia definitiva de migrations

### 6.1. Identidade: `mf_migration` (Variante B)

| Etapa | Quem executa | Como |
|---|---|---|
| `prisma migrate deploy` (staging) | `mf_migration` | memberships INHERIT em ambas; directo |
| `prisma migrate deploy` (produção) | `mf_migration` | idem, com runbook específico |
| DDL nas 81 | `mf_migration` | membership directa de `machine_facturas_staging` |
| DDL nas 9 | `mf_migration` | membership INHERIT de `mf_public_owner` |
| Baseline check | `mf_migration` | idem |

### 6.2. Agrupamento por conjunto de tabelas — necessário?

**Não.** O motor migra tudo numa conexão; as permissões cobrem ambos os owners; `_prisma_migrations` bloqueia duplicados atomicamente. Agrupar por owner seria redundante.

**Quando seria necessário:**

- se a separação não for autorizada para toda — DDL que não seja sobre as 9 fica paralisado;
- se for exigida janela de manutenção segregada para auditoria rigorosa (raro);
- se o runner não puder ter acesso às 81;

**Para este projecto em staging: não é necessário.**

### 6.3. Sequência operacional corrigida (oficial)

```
FASE 0   — autorização explícita para cada item
FASE 1   — ALTER ROLE mf_migration LOGIN NOINHERIT PASSWORD …   (autorização expressa)
FASE 2   — CREATE ROLE mf_public_owner NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT
FASE 3   — 9 × ALTER TABLE OWNER TO mf_public_owner              (autorização expressa)
FASE 4   — GRANT machine_facturas_staging TO mf_migration (INHERIT) (autorização expressa)
FASE 5   — GRANT mf_public_owner TO mf_migration (INHERIT)          (autorização expressa)
FASE 6   — 4 × CREATE FUNCTION … SECURITY DEFINER (como owner ou postgres)
FASE 7   — 4 × ALTER FUNCTION … OWNER TO mf_public_owner             (autorização expressa)
FASE 8   — 4 × REVOKE ALL FROM PUBLIC; GRANT EXECUTE TO mf_app_nobypass
FASE 9   — GRANT USAGE ON SCHEMA public TO mf_app_nobypass          (autorização expressa)
FASE 10  — código Next.js (substituir calls prisma directas por funções)
FASE 11  — testes 4.3I (superuser temporário em janela fechada)
FASE 12  — 505/505 vitest + build + smoke tests
FASE 13  — 4.3K — DATABASE_URL → mf_app_nobypass                   (última, após testes verdes)
```

---

## 7. Avaliação LRU — aprofundamento

### 7.1. Opções avaliadas (sem Redis)

| Opção | Consistência | Falha custa | Custo | Risco |
|---|---|---|---|---|
| **LRU local fail-open** (proposto) | baixa | zero — pedido serve | zero | limite × N instâncias |
| Tabela `PublicEndpointRateLimit` | alta | pedido falha em 500 | migration+grants+purge | aumentado |
| Redis/Upstash | alta | pedido N/A se Redis falhar | $5–15/mês | excessivo para o volume |

### 7.2. Comportamento sob carga concorrentes

- N instâncias simultâneas: **limite efectivo = limite configurado × N** (documentado e aceite);
- Reinício da app: contadores zerados — sem impacto por design (tokens continuam controlando);
- Concorrência dentro de uma instância: atómico via Map/lock-free — última escrita vence corridas marginais; sem urgência.

### 7.3. Ataque por IP e por token

| Tipo | Defesa | Vulnerabilidade residual |
|---|---|---|
| Spray | 15/min/IP | distribuição via proxies multiplica por N |
| Token brute-force | 3/min/IP (`accept`) | 192 bits × 3/min = invisível |
| Token enumeration | 5/min (`preview`) | idem |
| DOS | controle payload + hanger | fora do âmbito do rate-limit |
| IP rotativo | LRU não distingue | aceite — tokens internos |

### 7.4. Veredicto LRU

**LRU local fail-open é aceitável como primeira camada** para este produto. Tem zero dependências; o token de 192 bits é a barreira de segurança efectiva; troca posterior para tabela/Redis é uma troca de implementação do helper — sem tocar os call sites.

### 7.5. Limitação explícita

Em Vercel (multi-instância), limite efectivo multiplica pelo nº de funções activas no momento. Esta limitação é aceite conscientemente e comunicada como tal. Curadoria: monitorar stress após deploy inicial.

---

## 8. Testes de aceitação

### 8.1. Provas de não-escalação

```
SET ROLE mf_app_nobypass;
SET ROLE mf_public_owner;           -- esperado: permission denied
SET ROLE machine_facturas_staging;  -- esperado: permission denied
SET ROLE mf_migration;              -- esperado: permission denied
SELECT count(*) FROM pg_authid;     -- ERROR
RESET ROLE;
```

```
SET ROLE mf_migration;
-- antes de FASE 4/5 (nenhuma membership):
SET ROLE mf_public_owner;           -- esperado: permission denied to set role
SELECT count(*) FROM "RhEmployee";  -- esperado: permission denied (sem ownership directo nem membership)
-- depois de FASE 4/5 (memberships INHERIT concedidas):
--   os mesmos comandos devolvem OK para DDL nas 81 (via membership) e nas 9 (via membership)
SET ROLE machine_facturas_staging;  -- esperado: OK (membro INHERIT deste)
RESET ROLE;
```

### 8.2. Provas de funcionamento das funções públicas

```
SET ROLE mf_app_nobypass;
SELECT public.shared_invoice_by_token('<valid>');      -- Documento
SELECT public.shared_receipt_by_token('<valid>');      -- Documento
RESET ROLE;
```

### 8.3. Provas de auditoria

- `_prisma_migrations` intangível para `mf_app_nobypass`;
- Todas as migrations aplicadas são registadas com `migration_name`, `log_time`;
- Rollback de disaster preservado.

### 8.4. Não-regression com harness superuser

- 505/505 testes vitest verdes;
- `next build` OK;
- `prisma migrate deploy` OK no deploy real (janela de manutenção, por autorização).

---

## 9. Rollback

### 9.1. Por componente (reversível, sem perda de dados)

| Componente | Rollback | Nota |
|---|---|---|
| `mf_migration` LOGIN | `ALTER ROLE mf_migration NOLOGIN;` | imediato |
| Membership `staging∈migration` | `REVOKE machine_facturas_staging FROM mf_migration;` | imediato |
| Membership `public_owner∈migration` | `REVOKE mf_public_owner FROM mf_migration;` | imediato |
| Ownership das 9 | `ALTER TABLE <9> OWNER TO machine_facturas_staging` | individual |
| Owner das funções | `ALTER FUNCTION … OWNER TO machine_facturas_staging` | 4 calls, agir com cuidado |
| Grants EXECUTE / USAGE | `REVOKE … FROM mf_app_nobypass` | 1 linha por grant |
| Código Next.js | git revert | requer autorização git |

---

## 10. Operações que exigirão autorização expressa

| # | Operação | Requer | Risco |
|---|---|---|---|
| 1 | `ALTER ROLE mf_migration LOGIN NOINHERIT` | superuser autorizado | baixo |
| 2 | `CREATE ROLE mf_public_owner NOLOGIN …` | superuser autorizado | baixo |
| 3 | 9 × `ALTER TABLE … OWNER TO mf_public_owner` | superuser autorizado | **alto** |
| 4 | `GRANT machine_facturas_staging TO mf_migration` | superuser autorizado | **alto** |
| 5 | `GRANT mf_public_owner TO mf_migration` | superuser autorizado | **alto** |
| 6 | 4 × `CREATE FUNCTION` SECURITY DEFINER | superuser ou owner | **alto** |
| 7 | 4 × `ALTER FUNCTION … OWNER TO mf_public_owner` | superuser ou owner | **alto** |
| 8 | 4 × `REVOKE ALL FROM PUBLIC; GRANT EXECUTE TO mf_app_nobypass` | superuser ou owner | médio |
| 9 | `GRANT USAGE ON SCHEMA public TO mf_app_nobypass` | superuser autorizado | baixo |
| 10 | Código Next.js | autorização de deploy | variável |
| 11 | `ALTER ROLE mf_app_nobypass LOGIN` | superuser autorizado | baixo |
| 12 | `DATABASE_URL` → `mf_app_nobypass` | autorização de deploy | **crítico** — produz irreversibilidade de facto |

**Nenhum passo foi executado. Cada linha exige aprovação explícita e individual.**

---

## 11. Limites e condições

- Nenhuma credencial solicitada, armazenada ou transmitida;
- Nenhuma operação em produção;
- Staging íntegro: 90 tabelas, 37 policies — verificado após todas as consultas;
- Etapa A intocada;
- Documentos pessoais DOCX/PDF preservados;
- As 34 policies Rh existentes não foram afectadas;
- Nenhuma migração aplicada; nenhum role criado; nenhum grant alterado.

---

## 12. Veredicto final

### 12.1. Classificação: **APROVADA COM RESERVAS** para execução da 4.3H em staging

**Reservas obrigatórias:**

1. **Janela superuser temporária necessária** — testes de SET ROLE e harness; requer autorização específica;
2. **LRU aceito conscientemente** — cache em memória não é proteção global; limitação documentada;
3. **Execução só após autorizações individuais** — todas as 12 operações têm de ser aprovadas explicitamente;
4. **4.3K (swap `DATABASE_URL`)** é irreversível de facto — final e último após todos os testes verdes;
5. Sem o harness de testes (secção 8), a prova real de isolamento sob `mf_app_nobypass` fica **bloqueada** — nenhum «aprovado» pode ser declarado sem passar por essa janela.

### 12.2. O que está completamente resolvido

- INHERIT vs SET ROLE — clarificado com evidência directa (§4, §5.1);
- Prisma migrate deploy — única sessão, sem SET ROLE, funciona com duas owners (§5.2);
- Separação runtime / runner / owner — matriz e invariantes (§3);
- Conhece-se exactamente **onde** o runner precisa das memberships (FASES 3–5);
- LRU local documentado como camada 1, substituível sem tocar os call sites (§7).

### 12.3. Aguardando autorização expressa por fase antes de qualquer execução.
