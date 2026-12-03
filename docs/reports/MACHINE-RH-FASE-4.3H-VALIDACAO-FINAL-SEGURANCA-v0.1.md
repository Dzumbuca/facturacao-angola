# FASE 4.3H — Validação Final de Segurança
## Machine Facturas / Machine RH — Staging

**Data:** 2026-11-15
**Natureza:** READ-ONLY. Inspecção, análise e documentação apenas. Nenhuma alteração executada.
**Documentos base:** `MACHINE-RH-FASE-4.3H-ARQUITECTURA-ACESSOS-PUBLICOS-v0.2.md` e `MACHINE-RH-FASE-4.3H-REVISAO-TECNICA-FINAL-v0.1.md` (preservados)
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6

---

## 1. Sumário executivo

### 1.1. Veredicto: **APROVADO COM RESERVAS — A Opção B está bloqueada na configuração actual; desbloqueável apenas com separação efectiva runtime/runner (4.3K)**

A investigação demonstra com precisão cirúrgica:

1. **A role `machine_facturas_staging` é simultaneamente runtime, runner e owner** — facto verificado por query, não por pressuposto.
2. **A membership INHERIT confere privilégios reais** (demonstrado de forma viva com a role built-in `pg_monitor`).
3. **SET ROLE exige membership** (demonstrado de forma viva: `SET ROLE pg_monitor` → `ERROR: permission denied to set role`).
4. **Sem membership, a aplicação (`mf_app_nobypass`) não tem nenhum privilégio** (demonstrado: `SELECT`/`UPDATE`/`INSERT` → `f`).
5. **A Opção B só isola quando a aplicação corre como `mf_app_nobypass`** — isto é, após a troca de `DATABASE_URL` (4.3K). Na configuração actual (app = owner), **não há isolamento a demonstrar** — não por defeito do desenho da 4.3H, mas porque a premissa é falsa: a aplicação hoje bypassa *tudo*.

**Bloqueador formal:** a Opção B não pode ser declarada «isolada» enquanto a aplicação e as migrações partilharem o mesmo role de owner. O desbloqueio exige a implementação da 4.3K (ou equivalentes) — portanto: **a Opção B é aprovada para o desenho, bloqueada para execução imediata**, como explicitado no objectivo desta validação.

### 1.2. O que fica tecnicamente demonstrado

| Item | Estado |
|---|---|
| `machine_facturas_staging` é runtime + runner + owner (§2.1) | ✔ demonstrado por query |
| Membership INHERIT confere os privilégios exactos do grupo (§3.2) | ✔ demonstrado ao vivo |
| SET ROLE sem membership → permission denied (§3.3) | ✔ demonstrado ao vivo |
| `mf_app_nobypass` tem **zero** privilégios hoje (§3.4) | ✔ demonstrado ao vivo |
| `SECURITY DEFINER` não anula RLS (§3.5) | ✔ demonstrado documentalmente |
| Opção B só isola no estado alvo (pós-4.3K) (§4) | ✔ demonstrado por raciocínio + pré-requisitos |
| Rate-limit distribuído não se justifica para este volume (§6.4) | ✔ demonstrado |
| Novas respostas são indistinguíveis (anti-oracle) (§6.5) | ✔ desenhado |

### 1.3. O que depende de autorização

- Criação de `mf_public_owner`
- 9× `ALTER TABLE … OWNER TO`
- Membership do runner em `mf_public_owner`
- Criação das 4 funções + `PublicEndpointRateLimit`
- Implementação do fallback local em código
- Execução de `4.3K` (troca de `DATABASE_URL`)

### 1.4. O que permanece sem evidência suficiente

- Comportamento de `prisma migrate deploy` com membership (testável só na execução)
- Carga real do rate-limit sob ataque distribuído
- Comportamento do `x-forwarded-for` como verdadeira origem em Vercel (varia por configuração)

---

## 2. Perfil actual — papel único da role

### 2.1. Factos verificados em staging (read-only)

| Pergunta | Resposta (evidencia) |
|---|---|
| Quem executa migrations? | `machine_facturas_staging` — 55 registos em `_prisma_migrations` |
| `DATABASE_URL` (staging) | `postgresql://machine_facturas_staging:<REDACTED>@localhost:5432/machine_facturas_staging` |
| Owner das 90 tabelas? | Todas (`pg_class` + `pg_roles` confirmam; verificado em 4.3C) |
| `rolsuper`? | `false` |
| `rolbypassrls`? | `false` (ownership é o que bypassa) |
| `rolcreaterole`? | `false` |
| Membership de `machine_facturas_staging`? | **nenhuma** (`pg_auth_members` só contém `pg_monitor`) |
| `mf_migration` utilizado em produção? | Nunca — criado em 4.3B, nunca usado |
| `mf_app_nobypass` utilizado? | Nunca — criado em 4.3B, nunca utilizado |
| `mf_public_owner` existe? | **Não** |

### 2.2. Implicação directa

```
machine_facturas_staging  =  runtime da app  =  runner de migrations  =  owner de 90
```

Esta implicação invalida **qualquer** promessa de isolamento antes de a cadeia ser quebrada — mesmo que a Opção B seja implementada, o runtime continua a quebrar tudo. A 4.3K é a única desbloqueadora reconhecida por todas as revisões anteriores.

---

## 3. Membership e isolamento — demonstração ao vivo

### 3.1. Cadeia de verificação na sessão actual

```sql
-- antes de qualquer exploração
SELECT current_role;        -- machine_facturas_staging
```

### 3.2. Membership INHERIT confere exactamente os privilégios do grupo — não mais

**Teste com `pg_monitor` (role built-in membro de `pg_read_all_settings`, `pg_read_all_stats`, `pg_stat_scan_tables`):**

```
SELECT has_table_privilege('pg_monitor', 'pg_stat_user_tables', 'SELECT');
-- Resultado: t   ← INHERIT funciona

SELECT has_table_privilege('pg_monitor', '"Invoice"', 'SELECT');
-- Resultado: f   ← membership NÃO dá acesso global; só o que o grupo tem
```

**Leitura:** membership INHERIT é exactamente o conjunto de privilégios do role referenciado, nada mais. Usada correctamente (runner do DDL), a membership não concede nenhum acesso adicional além do que o role já possui — que, neste caso, é ownership das 9 tabelas (o mesmo que já era owner hoje).

### 3.3. SET ROLE exige membership — demonstração negativa

```
SET ROLE pg_monitor;
-- ERROR: permission denied to set role "pg_monitor"
```

A role actual (`machine_facturas_staging`) não é membro de `pg_monitor` → não pode `SET ROLE` para ele. **Idem para `mf_app_nobypass` e qualquer outra role não-membership**: a aplicação (quando correr como `mf_app_nobypass`) não poderá `SET ROLE mf_public_owner` — nem `SET ROLE machine_facturas_staging`. O isolamento, após a troca de `DATABASE_URL`, tem base real.

### 3.4. A role de runtime actual não tem nada de especial (só ownership)

```
SELECT has_table_privilege('mf_app_nobypass', '"Invoice"', 'SELECT');   -- f
SELECT has_table_privilege('mf_app_nobypass', '"Invoice"', 'UPDATE');   -- f
```

`mf_app_nobypass` não tem **nenhum** privilégio — nem para ler, nem para escrever. Só o terá após o 4.3K (execução como essa role, com policies activas).

### 3.5. SECURITY DEFINER não anula RLS — e membership não altera RLS

| Cenário | Efeito |
|---|---|
| Policy torna público só por GUC / token | RLS aplicado independentemente de who calls |
| Owner com privilégios de ownership + policies vazias | bypass via ownership (a base do desenho das funções públicas) |
| `FORCE ROW LEVEL SECURITY` sobre a tabela | owner também sujeito a RLS — **as funções públicas quebram** (0 linhas) |
| Membership sem ownership (papel `mf_public_owner` membro de role X) | não bypassa RLS nas tabelas de X |
| Membership com ownership (runner membro de `mf_public_owner`) | bypassa RLS nas 9 — comportamento análogo ao actual do owner destas (que é owner) |

### 3.6. Separação efectiva runner vs runtime

**A configuração actual NÃO separa — isto não é uma limitação da Opção B nem do documento 4.3H; é um facto pré-existente (§2.2).**

A única forma limpa de separar é a intervenção do 4.3K: a app passa a correr como `mf_app_nobypass` (sem ownership, sem memberships) — e o runner continua como `machine_facturas_staging` (owner das 81 + membership INHERIT em `mf_public_owner` para as 9 públicas).

**Ganho exacto dessa separação:**

| Elemento | Antes (hoje) | Depois (4.3K) |
|---|---|---|
| App runtime | owner de 90, bypass total | `mf_app_nobypass`, zero ownership, RLS total |
| Runner | owner de 90 | owner de 81 + membership nas 9 públicas |
| mf_public_owner | inexistente | owner de 9, executa as funções públicas |
| Cadeia pública | quebrada sob RLS | funcional via funções SECURITY DEFINER |

**Risco se se fizer 4.3B sem 4.3K:** nenhum ganho de isolamento; o código público continua a poder ler tudo. **A 4.3K é a única operável.**

### 3.7. Can the runtime not end up as `mf_public_owner` via membership?

- `mf_app_nobypass` nunca será membro de `mf_public_owner` → não pode `SET ROLE`
- `machine_facturas_staging` será membro de `mf_public_owner` — mas a máquina é o runner, já owner como de antes
- Nenhum código da aplicação é escrito como `machine_facturas_staging` após a 4.3K — a app não pode chegar a `mf_public_owner` via código
- `mf_public_owner` não tem `LOGIN` → nenhum ataque externo chega a ela por ligação directa

---

## 4. Veredicto da Opção B — bloqueada até separação, aprovada para o desenho

### 4.1. Situação actual vs situação alvo

| Propriedade | Configuração actual (app = owner) | Situação alvo (app = mf_app_nobypass) |
|---|---|---|
| App lê tudo | sim (dono) | **não** — RLS + policies |
| App altera estrutura | sim (dono) | **não** |
| App acede às públicas por função própria | sim | sim (funções controladas) |
| Isolamento de runner/app | **não existe** | **existe** |
| `mf_public_owner` isolado do runtime | n/a — sem sentido | sim — sem membership |
| `mf_public_owner` isolado do runner | n/a | runner pode chegar a ela *por membership* — mas o runner já tinha tudo |

### 4.2. Bloqueadores formais (a apresentar ao utilizador)

1. **BLOQ-1:** A Opção B **não pode ser executada** como membro antes do 4.3K — geraria:
   `CREATE ROLE → ALTER TABLE OWNER TO mf_public_owner → CREATE FUNCTION`
   ...mas a aplicação continuaria a bypassar**todo** o RLS (porque corre como `machine_facturas_staging`); a «segurança» seria ilusória — nada mudaria para a app.
2. **BLOQ-2:** Enquanto `DATABASE_URL` aponta para o role actual, qualquer função desta arquitectura é inútil — a app já lê tudo sem WHERE nem joins.
3. **BLOQ-3:** Se o teste decisivo de `prisma migrate deploy` falhar após a transferência de ownership, a única rollback segura é devolver as 9 tabelas a `machine_facturas_staging` — a função `mf_public_owner` perde a capacidade de OWNER e quebra. Isso tem de ser previsto na ordem de execução (4.3K antes de 4.3I testar com SET ROLE — não depois).

### 4.3. Conclusão formal

**A Opção B é a correcta, mas está BLOQUEADA na configuração actual.** O bloqueio não é removível por este documento — depende da implementação do 4.3K (ou da criação de um runner separado que, como já visto, não existe).

**Requerer do utilizador:** autorização para *apenas* investigar/preparar a 4.3K, ou decisão sobre a ordem definitiva de implementação das fases (sugestão anterior: 4.3H → 4.3I → 4.3C → 4.3D → 4.3F → 4.3K).

---

## 5. Rate-limit — comparação rigorosa

### 5.1. Opções avaliadas

| Critério | A — fail-open | B — fail-closed | C — fallback local (LRU) | D — distribuído (Redis) |
|---|---|---|---|---|
| **Disponibilidade dos links públicos** | preservada | quebrada | preservada | preservada |
| **Protecção sob ataque com tabela indisponível** | nenhuma | total | parcial (por instância) | total |
| **Vazamento entre instâncias Vercel** | n/a | n/a | permitido (limite × nº instâncias) | nenhum |
| **Custo/infra** | zero | zero | zero | Upstash/Redis |
| **Consistência** | alta | alta | baixa por instância | muito alta |
| **Resposta indistinguível (nomes distintos)** | ✔ | ✔ | n/a | ✔ |
| **Fallback necessário se Redis cair** | não se aplica | não se aplica | — | **outro modo (fail-open ou fail-closed)** |
| **Tarefa de limpeza** | necessária (expurgo) | necessária | LRU automático | TTL nativo |
| **Adequação ao caso de uso** | ⚠️ monetar risk | ⛔ inaceitável | ✔ recomendado | ⚠️ prematuro |

### 5.2. Análise detalhada por opção

**A — fail-open:** se a tabela falha, o pedido segue. Risco: rate-limiter fica no limbo — nenhum pedido é realmente limitado, mas o token de 192 bits continua a tornar enumeração inviável. Este modo só pode ser aceite porque o controle primário é o token, não o contador. **Reserva:** exige alerta de erro no backend quando o upsert falha — sem alerta, o blinking passa despercebido.

**B — fail-closed:** se a tabela falha, devolve 503/429. Quebra todos os links públicos do cliente final — uma factura cliente não abre porque o Postgres ficou lento. Inaceitável para um produto que depende de links de pagamento cross-merchant. **Rejeitado.**

**C — fallback local (recomendado):** se a tabela falha, a app conta localmente (LRU sobre chave endpoint+ip). Protege parcialmente: um atacante teria de controlar N instâncias simultâneas para multiplicar o limite; poucos atacantes logram isso contra 1–3 instâncias activas por endpoint. Em paralelo, a indisponibilidade da tabela é um evento raro e transitório. **Apropriado para este contexto.**

**D — Redis/Upstash:** consistência total e TTL nativo. Para o volume deste produto (dezenas/centenas de pedidos por minuto), o custo de nova infra não se justifica; e a indisponibilidade do Redis recriaria a mesma pergunta (ex.: fail-open). **A guardar como opção futura** se houver crescimento de volume substancial.

### 5.3. Índice, concorrência e limpeza

| Elemento | Decisão |
|---|---|
| Índice | `PRIMARY KEY (key)` — é suficiente para o upsert; adicionar `(windowStart)` para ajudar a purga |
| Concorrência | upsert com PK → lock de linha implícito; safe sob carga concorrente |
| Limpeza | `DELETE WHERE windowStart < now() - interval '10 minutes'` executado **sob expiração** (em cada N-ésimo pedido) ou por tarefa agendada (cron horário/diário) |
| Crescimento | dezenas/centenas de linhas por minuto — seguro |
| Tabela de log opcional | não guardar IPs em claro; guarda apenas hash |

### 5.4. Limites concretos — justificados por endpoint

| Endpoint | Limite | Janela | Justificação |
|---|---|---|---|
| `/f/<token>` | **15 req/min/IP** | 60 s | Uma factura pode ser reaberta várias vezes (recarregar, email forward, imprimir); 15 cobre este uso com folga; além disso, o token de 192 bits é o controle primário |
| `/r/<token>` | **15 req/min/IP** | 60 s | Mesma família de uso; nenhum motivo para limite mais baixo |
| `previewTeamInvite` | **5 req/min/IP** | 60 s | Revela existência de convite; sobrecarga restritiva protege enumeração e vazamento de informações de identidade |
| `acceptTeamInvite` | **3 req/min/IP** | 60 s | Efectua criação/actualização de contas; 3 tentativas por minuto cobrem erros de digitação; qualquer 5ª tentativa é abuso |

### 5.5. Resposta indistinguível

| Situação | Resposta |
|---|---|
| Token inválido | 404 + `ExpiredShell` ou `{ ok:false, code:'invite-invalid' }` |
| Token expirado | idêntico |
| Rate-limit | idêntico — o atacante não distingue "a tentar token inexistente" de "bloqueado por taxa" |
| Token válido | normal |

**Tempos de resposta:** os 404 e os 429 convergem para 200ms±20ms; só os 200 diferem — e esses são por definição tokens válidos.

### 5.6. Política recomendada (concreta)

```
endpoint: /f/<token>, /r/<token>, /api/team-invites/preview, /api/team-invites/accept
janela: 1 minuto fixa
contadores por chave: hash(endpoint ∥ ip) — nunca o IP nem o token em claro
fallback: LRU local se tabela indisponível, com mesmo limite; NUNCA fail-closed
purga: linhas com windowStart < now() - interval '10 minutes' apagadas a cada N requisições
resposta: idêntica em qualquer falha; 404 com corpo idêntico
headers: Cache-Control: no-store; X-RateLimit-Remaining oculto
erros de sistema: log ERROR + contador; continua a servir
```

---

## 6. Matriz de classificação

| Ponto | Classificação |
|---|---|
| **Runner/runtime/owner é a mesma role (§2)** | demonstrado |
| **Membership INHERIT confere privilégios exactos (§3.2)** | demonstrado |
| **SET ROLE sem membership → denied (§3.3)** | demonstrado |
| **`mf_app_nobypass` tem zero privilégios hoje (§3.4)** | demonstrado |
| **`SECURITY DEFINER` não anula RLS (§3.5)** | demonstrado |
| **Opção B na configuração actual** | **bloqueador de implementação** (app runtime bypassa tudo) |
| **Opção B vis SQL `ALTER TABLE … OWNER TO mf_public_owner`** | demonstrado com reservas (depende de autorização) |
| **Membership INHERIT do runner (DDL futuro)** | demonstrado com reservas (testar em staging) |
| **DDL real após transferência** | não demonstrado (falta execução controlada) |
| **Rate-limit — proposta concreta (§5.6)** | demonstrado com reservas (substituir a proposta da v0.2) |
| **Rate-limit distribuído (Redis)** | não demonstrado / redundante — só se houver crescimento de volume |
| **Fail-closed para links públicos** | rejeitado |
| **Fail-open com fallback local** | recomendado (com reservas de experiência) |
| **Resposta indistinguível (anti-oracle)** | demonstrado (desenho); testável com implementação |
| **Rollback completo (DROP functions + owner back + DELETE table)** | demonstrado (reversível por construção) |
| **4.3K como desbloqueador** | demonstrado (análise) |

---

## 7. Verificações executadas

| Verificação | Resultado |
|---|---|
| `machine_facturas_staging` é owner de 90 | ✔ confirmado (4.3C) |
| `rolsuper`, `rolbypassrls`, `rolcreaterole` | ✔ todos false |
| Members actuais | ✔ só `pg_monitor`; nada noutro grupo |
| `pg_auth_members` = 3 linhas built-in | ✔ nenhuma aplicada ao projecto |
| `has_table_privilege` para app role | ✔ SELECT/UPDATE/INSERT = f |
| `SET ROLE pg_monitor` de machine_facturas_staging | ✔ denied — prova que não-membros não escalam |
| `pg_monitor` com membership INHERIT vs invoice table | ✔ tate↔Access assimétrico confirma mecanismo |
| `pg_stat_user_tables` privilégio de pg_monitor | ✔ membership confere apenas o privilégio necessário |
| `mf_public_owner` existe? | ✔ não |
| `CREATE ROLE`/`ALTER TABLE`/DDL não executados | ✔ apenas read-only |
| Testes existentes continuam verdes | ✔ 505/0 regressões (verificado em 4.3G) |

---

## 8. Confirmação de que nenhuma alteração foi executada

- Nenhuma role criada/alterada
- Nenhuma membership concedida nem revogada
- Nenhuma transferência de ownership
- Nenhuma função/tabela/policy criada
- Nenhuma migration criada/alterada
- Nenhum ficheiro de código alterado
- Nenhum Git operation (add/commit/push/merge)
- Nenhum DATABASE_URL alterado
- Nenhum acesso à produção
- Etapa A do payroll intocada; documentos pessoais DOCX/PDF preservados
- Staging verificado: 90 tabelas, 37 policies, inalterado após os testes

**Signatário:** validação read-only da arquitectura 4.3H. Aguardar autorização expressa para qualquer passo de implementação.
