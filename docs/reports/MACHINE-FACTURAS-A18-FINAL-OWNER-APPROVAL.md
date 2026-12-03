# MACHINE FACTURAS — A18 — Final Owner Approval & Publication Package

**Projecto:** `Dzumbuca/facturacao-angola`
**Branch de publicação:** `main`
**HEAD local `main`:** `9d7ae6540772be60036061db152f7a29398db50f`
**HEAD remoto `origin/main`:** `15bb189d316f23b630cc4cf23703077a0da07a1d`
**HEAD A18:** `4159dc7fea8488c67eae603c1a192f72c9c5e79b`
**Produção:** `https://machinefaturas.shop`
**Data:** 2026-11-20

---

## 1. Estado Git

```
Branch actual:     feat/machine-facturas-a18-operational-evolution
main (local):      9d7ae6540772be60036061db152f7a29398db50f
origin/main:       15bb189d316f23b630cc4cf23703077a0da07a1d
commits à frente:  149
commits atrás:     0
ficheiros locais:  26 modificados (tracked) + untracked — preservados
```

Nenhum checkout, stash, reset ou clean foi executado.

## 2. Análise dos 149 commits

### Por tipo (conventional commits)

| Tipo | Quantidade | Significado |
|---|---|---|
| `docs` | 62 | Relatórios de fase, decisões, auditorias |
| `feat` | 46 | Funcionalidade nova |
| `test` | 19 | Testes unitários/integração/E2E |
| `fix` | 18 | Correcções |
| `chore` | 2 | Manutenção |
| `build` | 1 | Scripts de build |
| `merge` | 1 | Merge de PR histórico |

**64 commits alteram comportamento** (`feat` + `fix`). Os restantes são documentação e testes.

### Por fase

| Fase | Commits |
|---|---|
| A18 | 11 |
| A17 | 8 |
| A16 | 4 |
| A15 | 2 |
| A14 | 4 |
| A13 | 6 |
| A12 | 7 |
| A11 | 5 |
| A10 | 7 |
| A9 | 3 |
| A8 | 3 |
| A7 | 3 |
| A6 | 4 |
| A5 | 6 |
| A4 | 4 |
- A3 | 5 |
| A2 | 8 |

### Por área (213 ficheiros: 171 adicionados, 42 modificados)

| Área | Ficheiros |
|---|---|
| `src/lib` (serviços) | 78 |
| Documentação | 63 |
| Dashboard (UI) | 27 |
| `src/app/api` (endpoints) | 17 |
| Migrations | 12 |
| Testes | 7 |
| `src/components` | 1 |
| Config/`package.json` | 3 |

### Funcionalidades novas incluídas

| Domínio | Entrega |
|---|---|
| Vendas | Dívida por cliente, recebíveis vencidos vs pendentes, relatório Contas a Pagar |
| Financeiro | Contas a receber/pagar, pagamentos, ledger, reconciliação |
| Contabilidade | Diário, razão, balancete, plano de contas, exercícios, balanço/DRE, auditoria |
| Stock | Armazéns, entradas, saídas, transferências, reservas, valorização |
| RH | Funcionários, recrutamento, payroll, formação, avaliações, deduções |
| Segurança | RLS multi-tenant, hash chain de auditoria, idempotência, leases distribuídos |

## 3. Alterações sensíveis para produção

### Dependências

| Ficheiro | Alteração |
|---|---|
| `package.json` | `bcrypt` (nativo) → `bcryptjs` (JS puro); `@types/bcrypt` → `@types/bcryptjs` |
| `package-lock.json` | Regenerado |

**Impacto:** `bcryptjs` é compatível com hashes `bcrypt` existentes — **os utilizadores actuais conseguem autenticar-se**. Não requer reset de passwords.

### Schema

| Ficheiro | Alterações |
|---|---|
| `prisma/schema.prisma` | **+459 linhas, 17 modelos novos** |

Modelos novos: `InvoiceSeries`, `InvoiceChainState`, `IdempotentRequest`, `SupplierInvoice`, `GlAccount`, `JournalEntry`, `JournalEntryLine`, `GlAccountHistory`, `AccountingExercise`, `AccountingPeriod`, `AccountingSequence`, `ReconciliationRun`, `ReconciliationIssue`, `ApprovalRequest`, `EmissionLease`, `AuditEvent`, `DistributedSlot`.

### Segurança

- **Nenhum `.env` foi commitado** — `.gitignore` exclui `.env*`
- Nenhuma credencial no histórico

## 4. Migrations — inventário e pendências

| Métrica | Valor |
|---|---|
| Migrations em `origin/main` | **55** |
| Migrations em `main` (após merge) | **67** |
| **Migrations novas no push** | **12** |
| Introduzidas pela A18 | **0** |

### As 12 migrations que serão publicadas

| # | Migration | Fase |
|---|---|---|
| 1 | `20261116100000_payment_proof_columns` | pré-A1 |
| 2 | `20261117001000_a1_integrity_documental` | A1 |
| 3 | `20261118000000_a2_supplier_invoice` | A2 |
| 4 | `20261119000000_a3_general_ledger` | A3 |
| 5 | `20261120000000_a4_accounting_core` | A4 |
| 6 | `20261121000000_a6_reconciliation` | A6 |
| 7 | `20261122000000_a11_je_unique_source` | A11 |
| 8 | `20261123000000_a11_customer_indexes` | A11 |
| 9 | `20261124000000_a12_audit_log` | A12 |
| 10 | `20261126000000_a12_audit_hash_chain` | A12 |
| 11 | `20261128000000_a13_approval_workflow` | A13 |
| 12 | `20261129000000_a14_emission_lease_sync` | A14 |

## 5. 🔴 RISCO CRÍTICO — versão em produção é ANTERIOR ao merge

### Evidência por sondagem HTTP read-only

| Rota | Existe em `origin/main`? | Existe em `main`? | HTTP produção |
|---|---|---|---|
| `/reports` | SIM | SIM | **307** (existe) |
| `/invoices` | SIM | SIM | **307** (existe) |
| `/customers` | SIM | SIM | **307** (existe) |
| `/produtos` | SIM | SIM | **307** (existe) |
| `/stock` | SIM | SIM | **307** (existe) |
| `/documentos` | SIM | SIM | **307** (existe) |
| `/empresa` | SIM | SIM | **307** (existe) |
| `/contabilidade` | **NÃO** | SIM | **404** (não existe) |
| `/recebiveis` | **NÃO** | SIM | **404** (não existe) |
| `/pagar` | **NÃO** | SIM | **404** (não existe) |

### Interpretação

**A produção está a executar a versão `origin/main` (`15bb189`), anterior a A1–A18.** Correlação perfeita: todas as rotas de `origin/main` respondem 307 e todas as rotas exclusivas de `main` respondem 404.

### Consequência

As **12 migrations novas e os 17 modelos Prisma não estão aplicados** na base de dados de produção. O código que será publicado por `git push origin main` **requer esse schema**.

Sem `prisma migrate deploy`, a aplicação falhará em runtime — logo no arranque ou na primeira consulta às novas tabelas.

### Sequência correcta de publicação

```
1. Backup da base de dados de produção
2. prisma migrate deploy   (com DIRECT_URL, porta 5432/session mode)
3. Verificar _prisma_migrations = 67/67
4. git push origin main    (deploy Vercel)
5. Verificação pós-deploy
```

**A ordem importa:** migration antes do push. Fazer o push primeiro cria uma janela em que o código novo corre contra schema antigo.

## 6. Confirmações pendentes do proprietário

| Item | Informação necessária |
|---|---|
| Vercel Production Branch | Confirmar `main` ou indicar outra |
| Deployment actual | SHA e estado |
| Deployment anterior READY | SHA e disponibilidade |
| DATABASE_URL | Confirmar existência em Production |
| Connection Pooling | Transaction (6543) ou Session (5432) |
| **Migrations** | **Resultado SQL exacto (ver §7)** |
| PIN_PEPPER | Presente ou ausente |
| SUPABASE_SERVICE_ROLE_KEY | Presente ou ausente |
| SUPABASE_STORAGE_BUCKET_RH | Presente ou ausente |
| RH | Activo ou não disponibilizado |
| DIRECT_URL | Presente (necessária para `migrate deploy`) |

Nenhuma password, token ou connection string é solicitada.

## 7. Verificação obrigatória antes do push

### Vercel → Settings → Git

Registar a **Production Branch**. Se não for `main`, o push não publicará.

### Supabase → SQL Editor

```sql
SELECT
    COUNT(*) AS total_migrations,
    COUNT(*) FILTER (WHERE finished_at IS NOT NULL) AS finished,
    COUNT(*) FILTER (WHERE rolled_back_at IS NOT NULL) AS rolled_back,
    COUNT(*) FILTER (WHERE finished_at IS NULL AND rolled_back_at IS NULL) AS incomplete
FROM public._prisma_migrations;
```

**Interpretação do resultado:**

| Resultado | Significado | Acção |
|---|---|---|
| `67 \| 67 \| 0 \| 0` | Schema completo | Push seguro |
| `55 \| 55 \| 0 \| 0` | Produção pré-A1 (esperado) | **Executar `migrate deploy` antes do push** |
| Outro | Divergência | Investigar antes de publicar |

## 8. Decisão RH

### OPÇÃO A — RH activo na publicação

Exige confirmar e definir no Vercel Production:

- `PIN_PEPPER`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET_RH`

### OPÇÃO B — RH não disponibilizado

Degradação confirmada por análise de código:

| Ausência | Efeito | Âmbito |
|---|---|---|
| `PIN_PEPPER` | `getPepper()` lança erro em produção → payroll/PIN bloqueia | `/api/rh/*` |
| `SUPABASE_SERVICE_ROLE_KEY` | `readConfig()` → `null` → uploads RH = 503 | `/api/rh/uploads` |
| `SUPABASE_STORAGE_BUCKET_RH` | idem | `/api/rh/uploads` |

**ERP independente:** as falhas confinam-se a `src/lib/rh-pin.ts` e 
`src/lib/rh-storage.ts`, invocados apenas por rotas `/api/rh/*`. Facturação, stock, compras, finanças, contabilidade e relatórios não dependem destas variáveis.

A decisão não foi tomada pelo agente.

## 9. Procedimento de publicação

### Pré-condições

```
□ Production Branch = main confirmada
□ Backup da BD de produção
□ _prisma_migrations verificado (67/67 ou migrate deploy executado)
□ DIRECT_URL disponível para migrate deploy
□ Deployment anterior READY identificado (rollback)
□ Decisão RH tomada (A ou B)
```

### Passo 1 — Migrations (se necessário)

```bash
export DATABASE_URL="<connection string directa — porta 5432, session mode>"
npx prisma migrate deploy
npx prisma migrate status
```

### Passo 2 — Publicação

```bash
git checkout main
git push origin main
```

**Efeitos:**
- Publica **149 commits** (todo o trabalho A1–A18)
- Se `main` for a Production Branch, o deployment inicia **imediatamente**

### Passo 3 — Verificação

```bash
git fetch origin
git rev-parse origin/main
# Esperado: 9d7ae6540772be60036061db152f7a29398db50f
```

| Endpoint | Esperado |
|---|---|
| `GET /inicio` | 200 |
| `GET /login` | 200 |
| `GET /api/auth/csrf` | 200 |
| `GET /api/cron/reminders` | 401 |
| `GET /contabilidade` | 307 (passa a existir) |

Confirmar login administrativo, dashboard e Runtime Logs sem 500 durante 15 min.

## 10. Plano de rollback

### Identificação

1. Vercel → Project → Deployments
2. Localizar o deployment **Production** actual → registar SHA e data
3. Localizar o deployment **READY** imediatamente anterior → registar SHA
4. Confirmar que continua disponível (não expirado)

### Execução

```
Vercel → Deployments → deployment anterior READY → "Promote to Production"
```

### Validação

| Verificação | Esperado |
|---|---|
| `GET /inicio` | 200 em ~30 s |
| `GET /login` | 200 |
| Login admin | funciona |
| Rotas antigas (`/reports`, `/stock`) | 307 |

### Risco de schema

⚠️ A18 não introduz migrations, mas o histórico A1–A14 sim. Se o rollback for para `15bb189` (pré-A1), o código antigo corre contra o schema novo.

**Mitigação:** as 12 migrations são **aditivas** (novas tabelas, novos índices, colunas nullable). Não removem nem alteram tabelas existentes. O código antigo não referencia os novos modelos, pelo que deverá continuar funcional.

**Não assumir ausência de risco:** validar o rollback em ambiente de teste antes de o executar em produção, se possível.

## 11. Riscos concretos

| # | Risco | Severidade | Mitigação |
|---|---|---|---|
| 1 | **Schema não aplicado** — 12 migrations por executar | **CRÍTICA** | `migrate deploy` antes do push |
| 2 | Production Branch não confirmada | Alta | Verificar dashboard |
| 3 | Rollback não identificado | Média | Registar SHA anterior |
| 4 | `bcrypt` → `bcryptjs` | Baixa | Compatível com hashes existentes |
| 5 | 149 commits de uma só vez | Média | Monitorização reforçada 15 min |
| 6 | RH sem variáveis | Média | Decisão A ou B |
| 7 | Pooling 5432 sob carga | Média | Confirmar modo; código compatível com 6543 |
| 8 | Cron envia emails reais às 08:00 UTC | Baixa | Comportamento esperado; 20/dia máx. |

## 12. Decisão operacional final

### **NOT READY**

**Justificação:** existe um bloqueio técnico real e confirmado — **a produção executa a versão anterior ao merge e as 12 migrations não estão aplicadas**. Publicar o código sem aplicar o schema provocará falhas em runtime.

Este bloqueio **não é um defeito do código**, mas uma dependência de deployment por resolver: a publicação requer uma operação de migration na base de dados de produção, fora do âmbito autorizado desta sessão.

### Condições para avançar

| # | Condição | Resolve |
|---|---|---|
| 1 | Aplicar as 12 migrations em produção | `prisma migrate deploy` (requer autorização) |
| 2 | Confirmar `_prisma_migrations` = 67/67 | Verificação SQL |
| 3 | Confirmar Production Branch = `main` | 1 visita ao dashboard |
| 4 | Identificar deployment anterior READY | 1 visita a Deployments |
| 5 | Decidir RH (A ou B) | Decisão do proprietário |

Cumpridas as cinco, a decisão passa a **READY FOR OWNER APPROVAL**.

## 13. Resultado final

```text
A18 MERGE: COMPLETE
LOCAL MAIN: 9d7ae654
COMMITS TO PUSH: 149
COMMIT 4159dc7: DOCUMENTATION ONLY
A18 FUNCTIONAL CHANGES: INTEGRATED
MIGRATIONS: INVENTORIED / PRODUCTION NOT VERIFIED
VERCEL: NOT VERIFIED
SUPABASE: NOT VERIFIED
RH: OWNER DECISION REQUIRED
ROLLBACK: NOT VERIFIED

GIT MODIFIED: NO
SUPABASE MODIFIED: NO
VERCEL MODIFIED: NO
PUSH EXECUTED: NO
DEPLOY EXECUTED: NO

FINAL DECISION: NOT READY
```
