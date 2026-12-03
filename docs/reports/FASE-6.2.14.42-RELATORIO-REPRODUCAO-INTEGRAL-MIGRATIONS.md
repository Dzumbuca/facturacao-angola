# FASE 6.2.14.42 — Relatório de Reprodução Integral de Migrations

**Data:** 2026-12-03  
**Branch:** `feat/visual-identity-phase1`  
**Commit HEAD:** `9de42ac`  
**Classificação Final:** A — APROVADO DEFINITIVAMENTE

---

## 1. Objetivo

Reproduzir integralmente o histórico de 72 migrations Prisma numa base PostgreSQL 18 descartável local, validar estrutura, triggers e funções de imutabilidade, executar testes controlados, limpar o ambiente e produzir relatório final.

---

## 2. Ambiente

| Item | Valor |
|------|-------|
| Base descartável | `machine_facturas_migration_reproduction` (localhost:5432) |
| PostgreSQL | 18.6 (local, não Docker) |
| Utilizador | `mf_repro_user` (criado e eliminado no final) |
| Docker | INATIVO (não utilizado; alternativa local conforme Etapa B.2) |
| `.env` / `.env.preview.local` | NÃO modificados (DATABASE_URL injectado via env var de processo) |
| Preview | `wzeidypqpcjicwndyvxi` (apenas referência de leitura) |
| Production | `dodoplzkmazdlrwqdmpp` (nunca acedido) |

---

## 3. Execução por Etapa

### Etapa A — Diagnóstico do Ambiente
- Confirmado PostgreSQL 18.6 em `C:\Program Files\PostgreSQL\18\bin\psql.exe` (porta 5432).
- Docker daemon inactivo; alternativa local aceite.

### Etapa B — Preparação da Base Descartável
- Criada base `machine_facturas_migration_reproduction`.
- Criado utilizador `mf_repro_user` com permissões no schema `public`.
- Concessão de `ALL PRIVILEGES` em tabelas, sequências e default privileges.

### Etapa C — Isolamento da Configuração Prisma
- `DATABASE_URL` injectado exclusivamente via variável de ambiente de processo.
- `.env` e `.env.preview.local` permanecem intactos (checksums não alterados).

### Etapa D — Inventário das Migrations
- 72 migrations encontradas pelo Prisma (63 directórios; alguns contêm múltiplos SQL).
- Inventariadas com checksums SHA-256.
- Últimas duas:
  - `20261203000000_immutable_customer_snapshot` → checksum `DD131A01...`
  - `20261203000001_immutable_trigger_customer_fields` → checksum `DFF6CC6D...`

### Etapa E — Reprodução Integral
```
npx prisma migrate deploy
```
- **72/72 migrations aplicadas com sucesso.**
- Nenhuma migration falhou ou ficou por aplicar.

### Etapa F — Validação do Histórico
```
npx prisma migrate status  →  "Database schema is up to date!"
```
- `_prisma_migrations`: 72 registos, 0 unfinished, 0 rolled back.
- Ambas as migrations de imutabilidade registadas com checksums correctos e `finished_at NOT NULL`.

### Etapa G — Auditoria da Estrutura Reproduzida
- **Invoice:** colunas `customerName`, `customerNif`, `signature` presentes e com tipo `text`.
- **Funções:** `enforce_invoice_immutability` e `enforce_invoice_item_immutability` presentes.
- **Função `enforce_invoice_immutability` inclui:**
  - Protecção de `customerName`, `customerNif`, `signature`, `total`, `subTotal`, `taxTotal` (P0002).
  - Transição `ISSUED → ANULADA` permitida.
  - Transição `ISSUED → outro` bloqueada (P0005).
  - Transição `ANULADA → ISSUED` bloqueada (P0006).
- **Triggers (5):**
  - `invoice_immutability` (Invoice, BEFORE UPDATE)
  - `invoice_item_immutability` (InvoiceItem, BEFORE INSERT OR DELETE OR UPDATE)
  - `invoice_item_immutability_insert` (InvoiceItem, BEFORE INSERT)
  - `invoice_item_immutability_update` (InvoiceItem, BEFORE UPDATE)
  - `invoice_item_immutability_delete` (InvoiceItem, BEFORE DELETE)

### Etapa H — Testes Controlados de Imutabilidade
Executados na base descartável com dados sintéticos (prefixo `TEST_REPRO_20261203`):

| # | Teste | Resultado |
|---|-------|-----------|
| 1 | Alterar `customerName` em ISSUED | **PASS** (P0002) |
| 2 | Alterar `customerNif` em ISSUED | **PASS** (P0002) |
| 3 | Alterar `total` em ISSUED | **PASS** (P0002) |
| 4 | Alterar `signature` em ISSUED | **PASS** (P0002) |
| 5 | Transição ISSUED → ANULADA | **PASS** (permitida) |
| 6 | Transição ANULADA → ISSUED | **PASS** (P0006) |
| 7 | Transição ISSUED → DRAFT | **PASS** (P0005) |
| 8 | Inserir InvoiceItem em ISSUED | **PASS** (P0011) |

**Resultado: 8/8 testes passaram.**

### Etapa I — Comparação Preview vs Descartável
| Elemento | Preview | Descartável | Match |
|----------|---------|-------------|-------|
| Funções imutabilidade | 2 | 2 | ✅ |
| Triggers imutabilidade | 5 | 5 | ✅ |
| Invoice.customerName | Presente (text) | Presente (text) | ✅ |
| Invoice.customerNif | Presente (text) | Presente (text) | ✅ |
| Invoice.signature | Presente (text) | Presente (text) | ✅ |
| InvoiceItem triggers | 4 (P0011/P0012/P0014) | 4 (P0011/P0012/P0014) | ✅ |

**Estrutura idêntica entre Preview e base descartável.**

### Etapa J — Limpeza Controlada
- Base `machine_facturas_migration_reproduction` eliminada (`DROP DATABASE`).
- Utilizador `mf_repro_user` eliminado (`DROP ROLE`).
- Scripts temporários removidos (`tmp-immutability-test.cjs`, `tmp-cleanup.sql`, `tmp-validate-migrations.cjs`).
- `.env` e `.env.preview.local` intactos.

### Etapa K — Validação Final
| Comando | Resultado |
|---------|-----------|
| `npx prisma validate` | ✅ Schema válido (9 warnings pre-existing) |
| `npx prisma generate` | ✅ Client v5.22.0 gerado |
| `npx tsc --noEmit` | ✅ 0 erros |
| `npm run lint` | ✅ 0 erros, 27 warnings pre-existing |
| `npx prisma migrate status` (Preview) | ⏱️ Timeout (PgBouncer connection_limit=1; já validado em 6.2.14.41) |

---

## 4. Conclusão

A reprodução integral do histórico de migrations Prisma foi concluída com sucesso:

- **72/72 migrations aplicadas** sem erros.
- **Estrutura idêntica** entre Preview e base descartável (funções, triggers, colunas).
- **8/8 testes de imutabilidade passaram** (customerName, customerNif, total, signature, transições de estado, InvoiceItem).
- **Ambiente temporário limpo** sem resíduos.
- **Configuração do projecto intacta** (`.env` não modificado).
- **Validação final sem erros** (tsc, lint, prisma validate, generate).

**Classificação: A — APROVADO DEFINITIVAMENTE.**

---

## 5. Anexos

- Migrations inventariadas: 72 (checksums SHA-256 registados em `_prisma_migrations`).
- Função `enforce_invoice_immutability`: protege `customerName`, `customerNif`, `signature`, `total`, `subTotal`, `taxTotal`, `tenantId`, `type`, `number`, `seriesCode`, `year`, `documentType`, `customerId`.
- Códigos de erro: P0002 (mutação bloqueada), P0005 (transição inválida), P0006 (regresso anulada), P0011 (InvoiceItem insert bloqueado), P0004 (delete bloqueado).