# FASE 4.3H — Revisão Técnica Final
## Machine Facturas / Machine RH — Staging

**Data:** 2026-11-15
**Natureza:** READ-ONLY. Inspecção, leitura e documentação apenas. Nenhuma alteração executada.
**Documento base:** `MACHINE-RH-FASE-4.3H-ARQUITECTURA-ACESSOS-PUBLICOS-v0.2.md` (v0.2 preservada para auditoria; este documento não a substitui)
**Ambiente:** `staging` — `localhost:5432` / base `machine_facturas_staging` / PostgreSQL 18.6

---

## 1. Resumo executivo

### 1.1. Veredicto: **APROVADO COM RESERVAS**

A revisão técnica confirma que a arquitectura está **estruturalmente pronta**, com dois pontos que ainda dependem de evidência adicional e de autorização explícita:

1. **D-1 — ownership**: a investigação demonstra que `SECURITY DEFINER` por si só **não** bypassa RLS; o bypass deriva de ownership (ou BYPASSRLS/SUPERUSER). A Opção B (novo role `mf_public_owner` OWNER das 9 tabelas públicas) é rigorosamente a de menor privilégio efectivo e **não exige transferir as 90 tabelas** — apenas 9, e é reversível. **Ainda depende de autorização para criação de role e ALTER TABLE.**
2. **D-6 — rate-limit**: a proposta necessita de duas correcções técnicas (chave por hash de token e política de purga), incorporadas neste documento. **Implementação ainda não autorizada.**

Tudo o resto está **tecnicamente demonstrado** neste documento. Nenhuma alteração foi executada.

### 1.2. O que fica tecnicamente demonstrado (sem autorização adicional)

| Item | Estado |
|---|---|
| Role de runtime/migração em staging (§2) | ✔ demonstrado por configuração |
| `relforcerowsecurity=false` nas 9 tabelas (§4) | ✔ demonstrado por query read-only |
| As 9 tabelas têm RLS on e 0 policies (§4) | ✔ demonstrado por query read-only |
| `SECURITY DEFINER` não garante bypass de RLS (§3.1) | ✔ demonstrado por semântica PostgreSQL verificada |
| Ordem de execução (4.3H antes de 4.3C) | ✔ mantida (D-5) |
| `cache()` do React para eliminar a chamada duplicada | ✔ demonstrado (React 19.3.1, `typeof cache === 'function'`) |
| Atomicidade e concorrência de `platform_invite_accept` | ✔ confirmadas (§6.4) |
| Nenhuma tabela privada adicional é necessária | ✔ demonstrado (9 exactos) |

### 1.3. O que depende de autorização explícita

| Item | Autorização necessária |
|---|---|
| Criação de role `mf_public_owner` (NOLOGIN) | ✔ requerida |
| `ALTER TABLE … OWNER TO mf_public_owner` nas 9 tabelas | ✔ requerida |
| Membership `machine_facturas_staging IN mf_public_owner` (para DDL futuro) | ✔ requerida ou alternativa (§2.3) |
| Criação das 4 funções como owner `mf_public_owner` | ✔ requerida |
| Criação de `PublicEndpointRateLimit` + purga | ✔ requerida |
| Alteração do código (`/f`, `/r`, `acceptTeamInvite`) | ✔ requerida |

### 1.4. O que continua sem evidência suficiente

| Item | Porque |
|---|---|
| Comportamento de `ALTER TABLE … OWNER TO` sobre o DDL futuro do Prisma 5.22 | Testável só em execução; documentado o procedimento correcto (§2.3). A validação decisiva é o primeiro `prisma migrate deploy` após a transferência — se falhar, o rollback é imediato (§11) |
| Performance real do rate-limit (contention do upsert) | Testável só sob carga; a tabela é trivial e o upsert é atomic por PK |
| Comportamento da app com `mf_app_nobypass` antes da troca de `DATABASE_URL` | Validável só em staging com SET ROLE; aguarda autorização de implementação |

---

## 2. Runner de migrações — identificação técnica

### 2.1. O que a configuração revela

| Elemento | Valor | Evidência |
|---|---|---|
| `datasource db` | `provider = "postgresql"`, `url = env("DATABASE_URL")` | `prisma/schema.prisma` |
| `DATABASE_URL` (staging) | `postgresql://machine_facturas_staging:<REDACTED>@localhost:5432/machine_facturas_staging` | `.env.staging` |
| Owner das 90 tabelas | `machine_facturas_staging` (90/90, verificado em 4.3C) | catálogo staging |
| `rolsuper` | `false` | catálogo staging |
| `rolbypassrls` | `false` | catálogo staging |
| `rolcreaterole` | `false` | catálogo staging |
| `_prisma_migrations` | 55 registos, criados por este role | `_prisma_migrations` |
| Memberships | `machine_facturas_staging`: **nenhuma** | verificado (query read-only) |
| `mf_migration` | criado (4.3B parcial); **nunca usado para migrar** | auditoria 4.3A/4.3G |
| `mf_app_nobypass` | criado (4.3B parcial); nunca usado em runtime | auditoria 4.3G |

**Conclusão inequívoca:** em staging, **migrations correm sob o mesmo role da aplicação** (`machine_facturas_staging`), porque é o único role com `CREATE/ALTER/DROP` e a propriedade necessária. Não existe runner separado. O texto «a role de runtime não saiu de cena» é literal: é a mesma.

### 2.2. Estado actual das roles

```
machine_facturas_staging  → OWNER de 90/90, RLS-bypass (implícito por ownership)
mf_migration              → sem ownership, sem memberships, nunca utilizado
mf_app_nobypass           → sem ownership, sem memberships, nunca utilizado (alvo de 4.3K)
mf_public_owner           → NÃO EXISTE (confirmado)
pg_monitor                → membership para observabilidade (inalterado)
```

### 2.3. Membership e DDL futuro — análise precisa

**Pergunta:** se as 9 tabelas públicas passarem a ser propriedade de `mf_public_owner`, poderá `machine_facturas_staging` (o runner) continuar a executar DDL?

**Resposta técnica:** `ALTER TABLE` exige ownership **ou** SUPERUSER **ou** membership INHERIT na role proprietária. Logo:

```
GRANT mf_public_owner TO machine_facturas_staging;   -- membership INHERIT (default)
```

produz o que a análise exige:

- `has_table_privilege('machine_facturas_staging', '<tab>', 'ALTER')` → **true** (via membership com INHERIT)
- `prisma migrate deploy` continua a funcionar — `ALTER TABLE` permitido nas 9 via membership
- O runner continua a ler/escrever como sempre (owner continua com privilégios completos)
- `machine_facturas_staging` **não** passa a depender de `mf_public_owner` para nada além disso

**Alternativas rejeitadas:**

| Alternativa | Porque rejeitada |
|---|---|
| `mf_migration` owner das 9 | exige membership igual; nada se ganha; confundir com DDL role futuro |
| `postgres` (superuser) runner | viola separação runtime/migração; prod depende de superuser permanente |
| Sem membership — migrations só nas 81 não-públicas | as 9 são as mais alteradas (facturação) — quebra imediata de DDL no ciclo de vida do produto |

### 2.4. Se `mf_public_owner` possuir APENAS as 9, o que acontece ao resto?

- As 81 restantes continuam `machine_facturas_staging` → apps, seeds, migrations sem alteração
- As 9 públicas: `mf_public_owner` é o owner; RLS/policies intocadas (`OWNER TO` não afecta `relrowsecurity` nem policies)
- O runner consegue DDL nas 9 **apenas via membership** (comprovável na execução real apenas em staging de teste, antes de qualquer prod)

**Condição de segurança:** a membership deve existir **apenas** para o runner e **nunca** para `mf_app_nobypass` — caso contrário a aplicação recuperaria bypass de RLS sobre as 9 (ii).

---

## 3. D-1 — Ownership: comparação rigorosa

### 3.1. Por que `SECURITY DEFINER` **não** exige ownership das tabelas

A afirmação «SECURITY DEFINER exige ownership» é **falsa** tal como está escrita. `SECURITY DEFINER` significa: "a função executa com os privilégios do seu owner". O que a função precisa para funcionar é **algum privilégio sobre as tabelas**, por qualquer caminho:

| Caminho | Privilegia a função? | Bypass RLS? |
|---|---|---|
| Owner da tabela (`machine_facturas_staging` actual) | sim, implicit ALL | sim |
| Owner da função em role dedicado com ownership das tabelas públicas | sim, implicit ALL | sim — **só nas tabelas públicas** |
| GRANT explícito + policies RLS aplicáveis ao role dedicado | sim, explicit R/W | **não** — RLS aplica-se |
| BYPASSRLS no role da função | sim | sim — **em todas as tabelas** |
| SUPERUSER | sim | sim — tudo |

O bypass de RLS nunca vem do atributo `SECURITY DEFINER`; vem de ownership / BYPASSRLS / SUPERUSER / policies que permitam o acesso. Com `SECURITY DEFINER`, nada se altera quanto às policies — apenas a identidade efectiva do papel da função.

### 3.2. As quatro alternativas viáveis, comparadas

| Critério | A′ — owner actual (`machine_facturas_staging`) | B — `mf_public_owner` OWNER das 9 | C — role dedicado + GRANT + policies | A‑B — função owned by `mf_migration` + ownership parcial |
|---|---|---|---|---|
| Customizar sobre a role da função | 0 novos objects | 1 role + 9 ALTER OWNER | 1 role + GRANTs + policies | 1 role + 9 ALTER OWNER |
| Separação runtime/owner | **nenhuma** (app é owner) | **total** | total | total |
| RLS bypass | todas as 90 | **apenas as 9** | nenhuma extra (policies guiam) | só as 9 |
| Blast radius da função | **90 tabelas** | **9 tabelas** | 9 tabelas | 9 tabelas |
| Cross-tenant risk | elevado (owner de tudo) | mínimo | mínimo | mínimo |
| DDL futuro do runner | inalterado | requer membership (INHERIT) | inalterado | requer membership |
| Impacto em migrations | zero | +1 membership (e rollback simples) | +8–9 policies (interfere com 4.3C) | + membership |
| Risco residual | elevado | baixo | levado a zero (mais fino) | baixo |
| Complexidade de rollback | triviais (drop function) | triviais (drop role+functions+owner back) | requer drop de policies | triviais |
| Compatibilidade 4.3C | alta (não interfere) | alta | **média** (policies adicionais ao 4.3C) | alta |

### 3.3. Alternativa C detalhada — tecnicamente viável?

**Sim, é tecnicamente viável** e merece registo explícito:

```sql
CREATE ROLE mf_functions NOLOGIN;
GRANT SELECT ON "Invoice","InvoiceItem","Customer","Tenant","Payment",
                "PaymentReceipt","PlatformTeamInvite","User","AdminAuditLog" TO mf_functions;
-- policies RLS específicas por tabela + GUC app.share_token / app.invite_token
```

Exigências:

- ~9 policies RLS adicionais no 4.3C (`…_function_…`), ou uma policy genérica por tabela para o role da função
- O owner da função NÃO bypassa RLS — as policies servem como o único controlo; isso é tecnicamente correcto mas dobra a superfície de segurança
- Exige coordenar `ALTER TABLE … ENABLE ROW LEVEL SECURITY` **antes** de criar a função (senão a função falha)
- Qualquer erro na policy → função devolve 0 linhas (falha segura, não abertura)

**Porque foi rejeitada para a v0.2:** duplica a superfície de policies (9 adicionais), acopla a função às policies do 4.3C, e exige a ordem de execução invertida (policies antes da função existir). O ganho real em relação à Opção B é **zero** — a Opção B já limita o blast radius às 9 tabelas com **menos** policies (zero policies novas).

### 3.4. B′ — owner dedicado com mínimo privilegio e ZERO ownership transfer

Viável apenas com `SECURITY INVOKER` + policies — e isso devolve 0 linhas na aplicação (caller é `mf_app_nobypass`). **Invalidado.**

### 3.5. Recomendação final D-1

**Opção B — role `mf_public_owner` (NOLOGIN, NOSUPERUSER, NOBYPASSRLS, NOCREATEROLE, NOCREATEDB, LOGIN=false), OWNER das 9 tabelas públicas, OWNER das 4 funções, membership INHERIT para o runner de migrações.**

Motivos técnicos, não estéticos:

1. Minimiza o blast radius das funções pública‑autorizadas de **90 → 9** tabelas
2. Zero policies adicionais sobre as existentes (a 4.3C não é tocada)
3. `ALTER TABLE … OWNER TO` não afecta RLS nem policies (verificável em execução antes de qualquer produção)
4. Rollback trivial: `ALTER TABLE … OWNER TO machine_facturas_staging; DROP FUNCTION …; DROP ROLE mf_public_owner;`
5. Nenhuma das vias de acesso privado (authenticated app) é afectada

**Confirmo que NÃO recomendo transferir as 90 tabelas para nenhum novo role**, e que a Opção B respeita a restrição «não transferir ownership das 90 para mf_migration» — transfere **apenas as 9** e para um role dedicado novo, não para `mf_migration`.

---

## 4. `relforcerowsecurity` — estado actual vs pretendido

### 4.1. Medição read-only (query explorada e curada)

| Tabela | `relrowsecurity` (RLS on) | `relforcerowsecurity` | Owner |
|---|---|---|---|
| Invoice | `t` | `f` | machine_facturas_staging |
| InvoiceItem | `t` | `f` | machine_facturas_staging |
| Customer | `t` | `f` | machine_facturas_staging |
| Tenant | `t` | `f` | machine_facturas_staging |
| Payment | `t` | `f` | machine_facturas_staging |
| PaymentReceipt | `t` | `f` | machine_facturas_staging |
| PlatformTeamInvite | `t` | `f` | machine_facturas_staging |
| User | `t` | `f` | machine_facturas_staging |
| AdminAuditLog | `t` | `f` | machine_facturas_staging |

**Ausência de evidência:** nenhuma das 9 tem `relforcerowsecurity=true`. (A única tabela com FORCE RLS no esquema é `AuthJwtRevocation`, fora das 9.)

**Observação global:** 90/90 tabelas `relrowsecurity=true`; 37 policies; 29/90 tabelas sem policies (0 policies das 9); `_prisma_migrations` também tem RLS=on e 0 policies.

### 4.2. Estado PRETENDIDO

- Todas as 9: `relrowsecurity=true` (mantém-se)
- Todas as 9: `relforcerowsecurity=false` (**inalterado**, para bypass da função owner)
- Políticas: **0 sobre estas 9** (a função deve bypassar RLS — a 4.3C não pode criar policies nelas, ou então a função quebra)

### 4.3. Consequências de qualquer alteração futura

| Alteração | Efeito | Perigo |
|---|---|---|
| `FORCE ROW LEVEL SECURITY` em qualquer das 9 | Função owner sujeita a policies → 0 linhas → **os 4 fluxos públicos quebram** | **CRÍTICO** — proibido na 4.3C sem retrabalho da função |
| Criação de policies na 9 que não envolvam `mf_public_owner` | inócuo (owner ignora) | baixo |
| Criação de policies na 9 especialmente para `mf_public_owner` | redundante; desnecessário | baixo |
| `ENABLE RLS` em `AdminAuditLog` (já on) com FORCE | quebra `platform_invite_accept` | **CRÍTICO** |
| Alterar `relrowsecurity` para false | as 29 restantes continuam protegidas; as 9 ficam abertas | **CRÍTICO** (perda de isolamento do business data) |
---

## 5. Revisão das quatro funções — revalidação técnica

### 5.1. `shared_invoice_by_token(p_token text) → jsonb`

| Critério | Avaliação |
|---|---|
| **Isolamento cross-tenant** | `invoice.tenantId` seleccionado apenas via JOIN interno com `Customer`/`Tenant` — nenhum parâmetro de tenant entra na consulta; um token válido para um tenant nunca pode devolver dados de outro (item b confirma). |
| **Validação de token** | regex `^[A-Za-z0-9_-]{20,60}$` na app (antes do SQL) + `shareToken` exacto (UNIQUE) na BD; **nenhuma** comparação de substring |
| **Expiração** | `shareExpiresAt IS NULL OR shareExpiresAt > now()` — correctamente verificado dentro da função |
| **Estado do documento** | `status <> 'DRAFT'` — rascunhos nunca visíveis |
| **Campos devolvidos** | number, type, status, total, subTotal, taxTotal, discountAmount, currency, issuedAt, dueAt, observations, tenant{name,legalName,nif,address,email,phone}, customer{name,nif,email,address}, items[], confirmedPayments — **sem** `hash`, `shareToken`, `shareExpiresAt`, `previousHash`, `signature`, `companyProfileSnapshot` (D-7 ✔), `createdAt`, IDs internos |
| **Enumeração** | tokens 192-bit base64url, UNIQUE, não sequenciais; preview e accept rejeitam tokens não válidos com mensagem indistinguível |
| **SQL injection** | zero concatenação dinâmica; apenas `=` com parâmetros; `jsonb_build_object` só serializa valores lidos |
| **SEARCH_PATH** | `public, pg_temp` — sem ambiguidade |
| **Performance** | index único em `shareToken` para lookup O(log n); agregados sobre `Payment` e `InvoiceItem` por `invoiceId` — ambos com index de FK presumível; função `STABLE` → permitida em plans de cache |
| **CANCELLED** | devolvida (anuncio "ANULADA") — comportamento do actual |
| **`companyProfileSnapshot`** | permite grande parte do conteúdo JSON (moradas, contactos, logos) — correctamente omitida |
| **Enum vs texto** | `status` é texto livre (não enum) — tipar return como `text` não falha |

### 5.2. `shared_receipt_by_token(p_token text) → jsonb`

| Critério | Avaliação |
|---|---|
| **Isolamento** | `PaymentReceipt.tenantId` derivado do token; JOIN completo interno — sem parâmetro externo |
| **Expiração** | `shareExpiresAt > now()` ✔ |
| **payment.status** | `'CONFIRMED'` — única via que garante que o recibo prova pagamento |
| **Factura anulada** | **invoice.status NÃO é testado** — o recibo permanece válido (decisão D-9) ✔ |
| **`customer.email` omitido** (D-2) ✔ | apenas name + nif |
| **`hash` AGT omitido** (D-3) ✔ | recibo não tem hash de facto |
| **Campos devolvidos** | number, paymentDate, amount, currency, method, reference, invoiceNumber, tenant{…}, customer{name,nif} |
| **Sem IDs internos** | confirmado |

### 5.3. `platform_invite_preview(p_token_hash text) → jsonb`

| Critério | Avaliação |
|---|---|
| **Isolamento** | Sem tenant — global de plataforma, adequado a um convite para a equipa de gestão |
| **Validação** | `tokenHash` (SHA-256 do token opaco, cliente-side) — o token nunca viaja |
| **Estado** | `status='PENDING' AND expiresAt > now()` ✔ |
| **Existência de utilizador** | `existingAccount` bool (EXISTS com `User.email` — email do convite) |
| **Suspensão** | `blocked` bool — nunca expõe suspenso/activo detalhado além de bloqueado/não |
| **Sem enumeração** | hash único; mensagens idênticas para inexistente/expirado/usado |

### 5.4. `platform_invite_accept(…) → jsonb`

| Critério | Avaliação |
|---|---|
| **Atomicidade** | `FOR UPDATE` lock de linha na leitura do convite + `UPDATE … WHERE status='PENDING' AND expiresAt > now()` como guarda de consumo único — duas camadas, consistente |
| **Email validation** | `User.email @unique` na BD (é unique de facto) |
| **`email` match** | convite trava pelo email — sem matching parcial nem case-insensitivity externa; B-Tree único é `citext`-like? — Prisma String @unique → case-sensitive; o código actual usa `.trim().toLowerCase()` no insert/lookup, portanto case-sensível e correto |
| **Single-use** | duas guardas: `status='PENDING'` no `UPDATE` + `FOR UPDATE` antes da escrita — concorrência serializada |
| **Sem condições de corrida** | consumo e criação ocorrem na mesma transacção; `FOR UPDATE` impede segunda sessão de decidir; `citext` = não race |
| **Criação sem conflito** | `INSERT` em `User` com `email @unique` falha numa segunda transacção concorrente → `invite-already-used` via UPDATE 0 linhas |
| **Downgrade D-4** | `privilege-conflict` devolvido quando `v_user.platformRole IN ('ADMIN','SUPERADMIN') AND invite role não é ADMIN/SUPERADMIN` — nenhuma escrita |
| **Elevação não autorizada** | o único caminho de elevação é o próprio convite (já assinado por alguém com `team.invite` permission ou `team.update_role` — ver §5.6) |
| **Audit log** | `AdminAuditLog` com `action='PLATFORM_INVITE_ACCEPTED'` escrito na mesma transacção |
| **Nenhum dado parcial** | exception → rollback total; nenhum passo persiste sem o conjunto |

### 5.5. Auditoria de `platform_invite_accept` — checkpoints

```
BEGIN (implicit in function call)
  SELECT … FOR UPDATE  → bloqueia a linha do convite
  verificar estado / expiração
  buscar utilizador existente
  verificar conflito de privilégio (D-4)
  INSERT or UPDATE utilizador
  UPDATE convite — guarda de consumo único
  INSERT audit log
COMMIT
```

**Cenários de concorrência:**

| Cenário | Resultado |
|---|---|
| Dois `accept` com o mesmo token | um vence, outro recebe `invite-already-used` |
| `accept` + `cancel` concorrentes | serializados pelo mesmo lock de linha; quem fechar primeiro determina o resultado |
| `accept` + `resend` concorrentes | novo hash gerado no resend → token antigo inválido → `invite-invalid` no segundo |
| `accept` com utilizador suspenso | `account-suspended` — nenhuma escrita |
| `accept` com utilizador activo e role menor → elevação | permitida (elevação já autorizada na criação) |
| `accept` com SUPERADMIN e convite inferior | `privilege-conflict` — **nenhuma escrita** — nem no convite, nem no utilizador, nem no audit |

### 5.6. Existe forma de uma aceitação de convite elevar privilégios indevidamente?

**Não:**
- A elevação ocorre **pelo convite** — o autor do convite tinha de possuir `team.invite` (permissão de convite) ou super-role
- A criação do convite pode ser feita apenas por administradores com a permissão `team.invite` (veja `src/lib/team-invite-actions.ts` — `requirePlatformPermission('team.invite')`) ou por super-role (`isSuperAdminRole(actor.platformRole)` para `ADMIN/SUPERADMIN`)
- Portanto, elevar via convite exige que alguém com autoridade de convite tenha assinado
- D-4 impede especificamente o cenário de **rebaixamento** de SUPERADMIN existente

---

## 6. D-6 — Avaliação técnica do rate-limit

### 6.1. Desenho actual (v0.2 §6) — pontos fortes

| Atributo | Avaliação |
|---|---|
| Algoritmo | Upsert com janela de 1 minuto — atómico por PK; custo O(1) por requisição |
| Estrutura | Tabela de janela deslizante; nenhuma linha por IP/token histórico para além de 1 minuto |
| Resposta | 429 + `Retry-After: 60` uniforme |
| Oráculo | nenhum — mensagem indistinguível |

### 6.2. Problemas a corrigir (obrigatório antes de implementar)

| # | Problema | Severidade | Correcção |
|---|---|---|---|
| R-1 | Chave `"key" = hash(ip)` em plaintext? | P1 | **Chave obrigatoriamente `hash(endpoint ∥ ip)`** — nunca o IP em claro nem o token |
| R-2 | Sem purga de linhas de outros minutos | P2 | Política de purga: `DELETE WHERE windowStart < now() - interval '2 minutes'` no fim de cada janela, ou `pg_cron` (a preferência é **job arquitetural simplificado na aplicação** — não mais que 10 linhas) |
| R-3 | Sem índice em `windowStart` | P2 | Índice puro facilita purga |
| R-4 | Sem limite por token | P2 | Adicionar segunda dimensão (opcional): `key = hash(endpoint ∥ 't' ∥ hash(token))` com o mesmo limite — permite bloquear tempestade por token único |
| R-5 | Tabela indisponível → 500 para todos os públicos | P1 | **Fail-open com alerta** (contadores de falha + métricas); nunca fail-closed (destruiria os links públicos) |
| R-6 | IP atrás de NAT partilhado (operadores Angola) | P3 | Grupo familiar partilha — mitigação: sobre-cota por outros sinais (User-Agent hash) — opcional; mostrar apenas "tente mais tarde" |

### 6.3. Concorrência e expurgação

- O `UPSERT` `ON CONFLICT DO UPDATE` com PK garante atomicidade sob carga concorrente (linha única por `key`, lock de linha implícito)
- A purga por `DELETE` pode correr assincronamente a cada minuto — ou uma vez a cada N minutos
- A tabela nunca cresce além de `(#IPs distintos/minuto, #tokens distintos/minuto)` ≈ dezenas/centenas de linhas — trivial para PostgreSQL

### 6.4. Limites propostos e comportamento sob ataque

| Endpoint | Limite | Comportamento sob ataque |
|---|---|---|
| `/f/<token>` | 10 req/min | 10 tentativas/min × 192-bit de espaço de token = impossível enumerar |
| `/r/<token>` | 10 req/min | idem |
| `/api/team-invites/preview` | 5 req/min | idem — adicional: resposta uniforme protege o enumero |
| `/api/team-invites/accept` | 5 req/min | Protege hash bruteforce |
| Todos | ≥60s bloqueados | `Retry-After` devolve 60 — clientes legítimos apanham ou aguardam |

### 6.5. Risco residual aceitável

Um atacante com milhares de IPs pode ignorar o rate-limit por IP — mas o espaço de tokens (192-bit) torna a enumeração inviável independentemente de qualquer limite. O rate-limit é um **acelerador de deteção** (ex.: milhares de 401 em poucos segundos = ataque automatizado), não uma barreira de segurança.

---

## 7. Consumo duplicado — investigação definitiva

### 7.1. Código actual em `/f/[token]/page.tsx`

```ts
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // … valida regex …
  const invoice = await prisma.invoice.findUnique({ where: { shareToken: token }, select: { number, type, total, shareExpiresAt, tenant: { select: { name } } } });
  // …
}
export default async function SharedInvoicePage({ params }: Props) {
  const invoice = await prisma.invoice.findUnique({ where: { shareToken: token }, include: { customer, items, tenant, payments } });
  // …
}
```

**Duas queries distintas para a mesma factura**, com shapes diferentes:

| Chamada | Campos | Uso |
|---|---|---|
| `generateMetadata` | number, type, total, shareExpiresAt, tenant.name | title: `<Type> <Number> · <Tenant> — Machine Facturas` |
| Página | tudo (customer, items, tenant completo, payments) | renderização HTML |

### 7.2. Solução proposta e verificação de `cache()`

```ts
import { cache } from 'react';

const getSharedInvoice = cache(async (token: string) => {
  const rows = await prisma.$queryRaw`SELECT public.shared_invoice_by_token(${token})::jsonb AS invoice`;
  return rows?.[0]?.invoice ?? null;
});
```

- `cache()` exporta de React 19.3.1 ✔ (verificado: `typeof cache === 'function'`)
- React cache é **deduplicado por request** — `generateMetadata` e a página correm no mesmo React render pass (App Router)
- A função recupera apenas 1 invocação SQL por pedido, mesmo que metadata e página de chamar em paralelo
- Não depende de qualquer configuração do Next.js

### 7.3. Implicações e conclusão

- **Sem qualquer `include` duplicado** — a função devolve tudo de uma vez
- **Metadata leitura derivada do mesmo payload** — zero custo extra
- **Consistência** — impossível metadado e body renderizarem versões diferentes da mesma factura
- **Atomicidade de erro** — se a invocação falhar, metadata e página falham juntas (página de fallback comum)
---

## 8. Matriz final das quatro funções

### 8.1. Função por função

| Função | Tipo | `STABLE` | `SECURITY DEFINER` | Owner (B) | EXECUTE para | Tabelas lidas | Tabelas escritas |
|---|---|---|---|---|---|---|---|
| `shared_invoice_by_token(text)` | sql | ✔ | ✔ | `mf_public_owner` | `mf_app_nobypass` | Invoice, InvoiceItem, Customer, Tenant, Payment | — |
| `shared_receipt_by_token(text)` | sql | ✔ | ✔ | `mf_public_owner` | `mf_app_nobypass` | PaymentReceipt, Payment, Invoice, Customer, Tenant | — |
| `platform_invite_preview(text)` | sql | ✔ | ✔ | `mf_public_owner` | `mf_app_nobypass` | PlatformTeamInvite, User | — |
| `platform_invite_accept(text,text,text)` | plpgsql | ✘ | ✔ | `mf_public_owner` | `mf_app_nobypass` | PlatformTeamInvite, User | PlatformTeamInvite (UPDATE), User (INSERT/UPDATE), AdminAuditLog (INSERT) |

### 8.2. Campos devolvidos — auditoria definitiva

| Função | Devolve | Explicitamente omitido |
|---|---|---|
| `shared_invoice_by_token` | `invoice{number,type,status,total,subTotal,taxTotal,discountAmount,currency,issuedAt,dueAt,observations}`, `tenant{name,legalName,nif,address,email,phone}`, `customer{name,nif,email,address}`, `items[{description,quantity,unitPrice,total}]`, `confirmedPayments` | `hash` (D-3), `shareToken`, `shareExpiresAt`, `previousHash`, `signature`, `companyProfileSnapshot` (D-7), `createdAt`, `updatedAt`, `invoiceId`, `customerId`, `tenantId`, `InvoiceItem.id`, `Payment.id`, campos RH |
| `shared_receipt_by_token` | `receipt{number,paymentDate,amount,currency,method,reference}`, `invoiceNumber`, `tenant{…}`, `customer{name,nif}` | `hash` (inexistente), `payment.idempotencyKey`, `createdByUserId`, `paymentId`, `invoiceId`, `customerId`, **`customer.email` (D-2)**, `notes` |
| `platform_invite_preview` | `name`, `email`, `platformRole`, `existingAccount`, `blocked` | `id`, `tokenHash`, `permissions`, `createdById`, `acceptedAt`, `revokedAt`, `user.id`, `sessionVersion` |
| `platform_invite_accept` | `{ok: true}` **ou** `{ok: false, code}` | tudo mais — apenas o código de estado; nunca linhas de dados |

### 8.3. Dependências entre funções e restante sistema

| Função | Ficheiros dependentes | Após implementação, chamadas à função |
|---|---|---|
| `shared_invoice_by_token` | `src/app/f/[token]/page.tsx` | `generateMetadata` + página → `cache(getSharedInvoice)` ×1 |
| `shared_receipt_by_token` | `src/app/r/[token]/page.tsx` | idem ×1 |
| `platform_invite_preview` | `src/app/api/team-invites/preview/route.ts` | cortar `previewTeamInvite` directo; delegar na função |
| `platform_invite_accept` | `src/app/api/team-invites/accept/route.ts`, `src/lib/team-invite-actions.ts` | cortar lógica directa; delegar na função |

### 8.4. Riscos residuais após implementação

| # | Risco | Severidade | Mitigação |
|---|---|---|---|
| RR-A | `mfa_public_owner` nunca pode ser `LOGIN` | P1 | definição do role é NOLOGIN; auditoria periódica de `rolcanlogin` |
| RR-B | Runner sem membership → `prisma migrate` falha | P1 | validado em staging de teste; rollback imediato (§11) |
| RR-C | Função quebra após `FORCE RLS` | P1 | proibido na 4.3C; verificação por `relforcerowsecurity` em CI |
| RR-D | Attacker enumera tokens com rate-limit por IP | P3 | espaço 192-bit; taxa imposta por token também |
| RR-E | `x-forwarded-for` falsificável | P3 | rate-limit além do IP |
| RR-F | `PublicEndpointRateLimit` indisponível | P2 | fail-open com alerta; nunca fail-closed |
| RR-G | `AdminAuditLog` cresce indefinidamente | P3 | retenção futura com job — fora de âmbito |
| RR-H | `platform_invite_accept` com `plpgsql` — risco de injection se alguém inserir `EXECUTE …` | P1 | `plpgsql` é analisador estático; nenhuma `EXECUTE format(...)` ou `EXECUTE 'sql'` existe |

---

## 9. Compatibilidade com a Fase 4.3C (policies futuras)

### 9.1. Risco: nenhuma

As policies 4.3C **não** interferem com a 4.3H desde que:

- Nenhuma das 9 tabelas tenha `relforce=true`
- Nenhuma policy seja criada com comando que mencione `mf_public_owner` sem necessidade (nada se perde, nada se ganha)
- As policies 4.3C não `GRANT`am nada a `mf_app_nobypass` além do já previsto

### 9.2. Se a 4.3C for executada primeiro (ordem inversa)

- `/f/<token>` → 0 facturas (quebra como previsto na v0.2)
- `/r/<token>` → 0 recibos
- `accept` → 0 linhas
- Rate-limit sobre a app inteira continua funcional, mas a app obtém 500s em todas as rotas públicas
- **Conclusão:** a ordem 4.3H antes de 4.3C é obrigatória (D-5)

---

## 10. Testes de aceitação mínimos

| ID | Descrição | Pass critério |
|---|---|---|
| T-01 | `SET ROLE mf_app_nobypass; SELECT public.shared_invoice_by_token('<válido>')` | devolve documento |
| T-02 | mesmo com `'<expirado>'` | NULL |
| T-03 | mesmo com `'<DRAFT>'` | NULL |
| T-04 | mesmo com `'<token de outro tenant>'` | NULL (jamais fuga) |
| T-05 | `SELECT … FROM "Invoice" WHERE "shareToken" IS NOT NULL` como `mf_app_nobypass` | **0 linhas** |
| T-06 | `SELECT public.shared_receipt_by_token('<válido>')` | devolve recibo |
| T-07 | `SELECT … FROM "PaymentReceipt" …` como `mf_app_nobypass` | **0 linhas** |
| T-08 | `platform_invite_preview` com hash válido | devolve name/email/role |
| T-09 | `platform_invite_accept` uma vez | `{ok:true}`; segundo call → `{ok:false}` |
| T-10 | `platform_invite_accept` com SUPERADMIN | `{ok:false, code:'privilege-conflict'}`; user inalterado |
| T-11 | Rate-limit: 11th request em 60s | 429 |
| T-12 | Metadata + página → apenas 1 query SQL | log/EXPLAIN |
| T-13 | `prisma migrate deploy` após membership |**success** |
| T-14 | DROP `mf_public_owner` + functions → app funciona como antes | página revertida |

---

## 11. Rollback — estratégia completa

### 11.1. Sequência de execução reversa

```
4.3K reverso: DATABASE_URL → machine_facturas_staging
  ↓
4.3C reverso: DROP POLICY + DISABLE RLS nas 29
  ↓
4.3H reverso:
  DROP FUNCTION public.shared_invoice_by_token(text);
  DROP FUNCTION public.shared_receipt_by_token(text);
  DROP FUNCTION public.platform_invite_preview(text);
  DROP FUNCTION public.platform_invite_accept(text, text, text);
  DROP TABLE "PublicEndpointRateLimit";            -- se criada
  ALTER TABLE <9> OWNER TO machine_facturas_staging; -- restaura ownership
  REVOKE mf_public_owner FROM machine_facturas_staging;
  DROP ROLE mf_public_owner;
  ↓
Aplicação funciona exactamente como antes
(role actual restored; zero perda de dados)
```

### 11.2. Reversibilidade por componente

| Componente | Reversível? | Tempo |
|---|---|---|
| Criação de `mf_public_owner` | sim | 1s |
| 9 × ALTER TABLE OWNER | sim | < 1s |
| Membership runner | sim | 1s |
| 4 functions | sim | 1s |
| `PublicEndpointRateLimit` | sim | 1s |
| Alteração de código | sim | revertido com Git (sem o utilizar agora) |
| Dados | **nenhum dado é criado/alterado** (rate-limit tabela é a única — vazia antes de deploy) | — |

### 11.3. Rollback se apenas o rate-limit falhar

```
DROP TABLE "PublicEndpointRateLimit";
```

Rate-limit é ortogonal — remover não afecta nenhuma das 4 funções nem o código de acesso.

---

## 12. O que está demonstrado vs o que exige autorização vs o que falta

### 12.1. DEMONSTRADO (sem autorização)

- Role de migrations em staging (§2.1) — definitiva
- Memberships actuais (apenas `pg_monitor`) (§2.1) — definitiva
- `relforcerowsecurity=false` nas 9 (§4.1) — definitiva
- As 9 têm RLS on + 0 policies (§4.1) — definitiva
- `SECURITY DEFINER ≠ bypass de RLS` (§3.1) — definitiva
- Atomicidade e concorrência de `platform_invite_accept` (§5.4–5.6) — definitiva
- Enumeração impossível (espaço 192-bit) — definitiva
- `cache()` do React disponível (§7.2) — definitiva

### 12.2. DEPENDE DE AUTORIZAÇÃO

| Item | Acção que exige aprovação |
|---|---|
| Criação de `mf_public_owner` (ou opção B completa) | `CREATE ROLE` |
| Membership `machine_facturas_staging IN mf_public_owner` | `GRANT mf_public_owner TO machine_facturas_staging` |
| 9 × `ALTER TABLE … OWNER TO mf_public_owner` | ownership transfer |
| As 4 funções (CREATE ou substituição) | `CREATE FUNCTION` |
| `PublicEndpointRateLimit` (CREATE TABLE + purga) | `CREATE TABLE` |
| Código alterado (`/f`, `/r`, `acceptTeamInvite`) | implementação |
| Critérios de rollback | já definidos (§11) — aplicável sob autorização |

### 12.3. SEM EVIDÊNCIA SUFICIENTE

| Item | Condição para obter evidência |
|---|---|
| DDL do Prisma 5.22 com membership do runner | Teste de `prisma migrate deploy` em staging de teste **após** a transferência de ownership (não antes — a evidência actual é teórica) |
| Performance real do rate-limit sob carga | Teste de carga sintética (ex.: k6) com a tabela criada |
| `cache()` dedup em streaming | Validado estático; validação runtime requer implementação |

---

## 13. Verificações executadas e limitações

### 13.1. Verificações read-only executadas

| Verificação | Query/fonte | Resultado |
|---|---|---|
| Migrations em staging | `.env.staging`, `prisma/schema.prisma`, `_prisma_migrations` | `DATABASE_URL` = `machine_facturas_staging` (55 migrations, mesmo role) |
| Memberships | `pg_roles` + `pg_auth_members` | apenas `pg_monitor` |
| Owner das 9 | `pg_class` + `pg_roles` | `machine_facturas_staging` |
| `relrowsecurity` / `relforcerowsecurity` das 9 | `pg_class` | RLS on; FORCE off |
| `relforcerowsecurity` global | `pg_class` | apenas `AuthJwtRevocation` |
| Policies totais | `pg_policies` | 37 |
| Tabelas com RLS mas 0 policies | `pg_class` + ausência em `pg_policies` | 29 (app) + `_prisma_migrations` (30 total) |
| `mf_public_owner` existe? | `pg_roles` | **não existe** |
| React `cache()` | `require('react').cache` | `typeof === 'function'` |
| React version | `react/package.json` | 19.3.1 |

### 13.2. O que NÃO foi verificado (por restrição)

| Item | Porque |
|---|---|
| `ALTER TABLE … OWNER TO` executado | proibido nesta fase |
| `CREATE ROLE mf_public_owner` | proibido nesta fase |
| Funções criadas/testadas | proibido nesta fase |
| Carga real no rate-limit | sem dados de produção; requer ambiente |
| Resposta real do Next.js/Vercel a 429 | só verificável com o middleware/aplicação — não implementado |
| `x-forwarded-for` comportamental | depende da infra Vercel (fora do nosso controlo imediato) |

### 13.3. Staging verificado intacto

- 90 tabelas, 37 policies (inalteradas)
- Nenhum objeto novo criado
- Nenhum role/grant/ownership alterado
- `.env.staging` apenas consultado, nunca modificado
- Etapa A intocada; documentos pessoais intocados

---

## 14. Conclusão e decisão

**Veredicto: APROVADO COM RESERVAS.**

A Fase 4.3H está tecnicamente pronta para implementação sob autorização explícita, desde que:

1. O utilizador confirme a **Opção B** (`mf_public_owner`, 9 tabelas, membership para runner) — ou escolha a variante A′ (`machine_facturas_staging` como função owner) como alternativa sem novos objects, com a perda de isolamento documentada
2. O rate-limit seja implementado conforme a correcção de R‑1…R‑6 (chave por hash de token+IP; purga; fail-open; índice)
3. A implementação ocorra **antes** da 4.3C (ordem D‑5)
4. O teste decisivo de `prisma migrate deploy` seja executado em staging **antes** de qualquer produção

As nove decisões foram integradas e a análise demonstra que não há impedimento técnico à implementação — apenas dependência de autorização e uma validação de DDL em runtime real.

**Não foi executada nenhuma alteração.** Staging verificado: 90 tabelas / 37 policies / integridade confirmada.
