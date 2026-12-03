# FASE 6.2.14.45 — Auditoria Forense de Redundância dos Triggers e Histórico Prisma

**Data:** 2026-12-03  
**Branch:** `feat/visual-identity-phase1`  
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`  
**Última fase aprovada:** 6.2.14.44  
**Classificação anterior:** A — APROVADO DEFINITIVAMENTE  
**Classificação final desta fase:** B — ARQUITECTURA FUNCIONAL COM REDUNDÂNCIA

---

## 1. Identificação do Projecto

| Item | Valor |
|------|-------|
| Projecto | Machine Facturas |
| Repositório | Dzumbuca/facturacao-angola |
| Branch | `feat/visual-identity-phase1` |
| HEAD | `9de42ac1238094ccfe0a9bce4e35b2654634571b` |
| Fase | 6.2.14.45 (auditoria forense, exclusivamente de leitura) |
| Natureza | Auditoria técnica sem alterações |

---

## 2. Estado Git Inicial e Final

### Inicial

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` ✅ (esperado) |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` ✅ (referência) |
| `git status --short` | ~534 linhas de alterações preexistentes (M, D, ??) — preservadas |
| `git diff --check` | 1 warning preexistente: `src/app/globals.css:1252: new blank line at EOF` — não corrigido |

### Final

| Comando | Resultado |
|---------|-----------|
| `git branch --show-current` | `feat/visual-identity-phase1` ✅ (inalterado) |
| `git rev-parse HEAD` | `9de42ac1238094ccfe0a9bce4e35b2654634571b` ✅ (inalterado) |

**Confirmado:** Working tree preservado. Nenhuma alteração funcional. HEAD e branch inalterados.

---

## 3. Inventário dos Quatro Triggers InvoiceItem

### Origem de cada trigger

| Trigger | Migration de origem | Linha | Evento | Momento | Função |
|---------|---------------------|-------|--------|---------|--------|
| `invoice_item_immutability` | `20261117001000_a1_integrity_documental` | 272–274 | INSERT OR UPDATE OR DELETE | BEFORE | `enforce_invoice_item_immutability()` |
| `invoice_item_immutability_insert` | `20261203000001_immutable_trigger_customer_fields` | 111–115 | INSERT | BEFORE | `enforce_invoice_item_immutability()` |
| `invoice_item_immutability_update` | `20261203000001_immutable_trigger_customer_fields` | 117–121 | UPDATE | BEFORE | `enforce_invoice_item_immutability()` |
| `invoice_item_immutability_delete` | `20261203000001_immutable_trigger_customer_fields` | 123–127 | DELETE | BEFORE | `enforce_invoice_item_immutability()` |

### Verificação de cobertura

- **Migrations anteriores a `20261117001000`:** Nenhuma cria triggers em InvoiceItem (confirmado por grep exaustivo em todas as 72 migrations).
- **Migrations posteriores a `20261203000001`:** Nenhuma (é a última migration, #72/72).
- **Migrations que substituem ou removem estes triggers:** Nenhuma. A migration `20261130000001_fix_deferrable_check` remove apenas `invoice_issued_requires_chain_sequence` na tabela Invoice (trigger diferente).
- **Função associada:** Todas as 4 triggers executam `enforce_invoice_item_immutability()`. Confirmado no inventário de triggers da base (`triggers-inventory.txt`) e nas definições de função (`function-definitions.txt`).
- **Condições de disparo:** A função verifica `TG_OP` e executa lógica distinta para INSERT (P0011), UPDATE (P0012/P0013), DELETE (P0014). Todas as verificações consultam a tabela `Invoice` para determinar se o `invoiceId` está em estado ISSUED ou ANULADA.
- **Ordem de execução:** PostgreSQL executa triggers BEFORE por ordem alfabética do nome do trigger. A ordem é:
  1. `invoice_item_immutability` (combinado)
  2. `invoice_item_immutability_delete` / `_insert` / `_update` (específico)
  
  O trigger combinado dispara primeiro em qualquer operação.

### Confirmação da evidência de base

O ficheiro `triggers-inventory.txt` contém a saída da query:

```sql
SELECT trigger_name, table_name, definition
FROM information_schema.triggers
WHERE event_object_table = 'InvoiceItem'
ORDER BY trigger_name;
```

Resultado: **5 triggers** no total (1 na tabela Invoice + 4 na tabela InvoiceItem), todos confirmados como `FOR EACH ROW EXECUTE FUNCTION`.

---

## 4. Análise da Execução Duplicada

### Comportamento por operação

#### INSERT

| Trigger | Executa? | Efeito se bloqueado | Efeito se permitido |
|---------|----------|---------------------|---------------------|
| `invoice_item_immutability` (1º) | Sim | P0011 → excepção → operação aborta | Retorna NEW |
| `invoice_item_immutability_insert` (2º) | Não (operação abortou) | — | Retorna NEW (redundante) |

#### UPDATE

| Trigger | Executa? | Efeito se bloqueado | Efeito se permitido |
|---------|----------|---------------------|---------------------|
| `invoice_item_immutability` (1º) | Sim | P0012 ou P0013 → excepção → operação aborta | Retorna NEW |
| `invoice_item_immutability_update` (2º) | Não (operação abortou) | — | Retorna NEW (redundante) |

#### DELETE

| Trigger | Executa? | Efeito se bloqueado | Efeito se permitido |
|---------|----------|---------------------|---------------------|
| `invoice_item_immutability` (1º) | Sim | P0014 → excepção → operação aborta | Retorna OLD |
| `invoice_item_immutability_delete` (2º) | Não (operação abortou) | — | Retorna OLD (redundante) |

### Respostas às 7 questões de análise

1. **Ambos os triggers são executados em operações permitidas?**  
   Sim. Em operações permitidas (ex: INSERT/UPDATE/DELETE em factura DRAFT), o primeiro trigger retorna NEW/OLD e o segundo trigger também executa e retorna o mesmo valor.

2. **A mesma função é chamada duas vezes?**  
   Sim, em operações permitidas. Em operações bloqueadas, apenas uma vez (a primeira excepção interrompe a cadeia).

3. **Existem efeitos secundários na função?**  
   Não. A função `enforce_invoice_item_immutability()` não contém operações de escrita (INSERT, UPDATE, DELETE), não modifica variáveis de sessão, não chama funções externas, e não tem efeitos colaterais observáveis. Contém apenas SELECTs de verificação e RETURN/RAISE EXCEPTION.

4. **Existe possibilidade de inconsistência entre OLD e NEW?**  
   Não. OLD e NEW são os mesmos registos em ambos os triggers (mesmo row-level context). A função não modifica OLD ou NEW.

5. **A ordem de execução influencia a protecção?**  
   Não. Como ambos os triggers executam a mesma função com a mesma lógica, a ordem é irrelevante para o resultado. Se o primeiro bloqueia, o segundo nunca executa. Se o primeiro permite, o segundo também permitiria (mesma lógica, mesmos dados).

6. **Uma excepção interrompe correctamente a operação?**  
   Sim. PostgreSQL BEFORE triggers que lançam excepção abortam a operação DML. Confirmado nos 69 testes de 6.2.14.44 (todos os cenários bloqueados resultaram em excepção com o SQLSTATE esperado).

7. **A duplicação afecta desempenho ou previsibilidade?**  
   - **Desempenho:** Custo adicional de uma chamada de função extra por operação permitida. A função executa 1–2 SELECTs contra a tabela Invoice. Em operações bloqueadas, não há custo duplicado (segundo trigger não executa). O impacto é mínimo (microssegundos) e não mensurável em carga normal.
   - **Previsibilidade:** Não afecta. O comportamento é determinístico e consistente.

### Distinção entre tipos de duplicação

| Tipo | Presente? | Justificação |
|------|-----------|-------------|
| Execução duplicada | Sim (em operações permitidas) | Ambos os triggers executam a mesma função |
| Efeito duplicado | Não | A função não tem efeitos colaterais; retorna NEW/OLD |
| Resultado funcional duplicado | Sim (mas inócuo) | Ambos retornam o mesmo valor; o segundo RETURN é ignorado |
| Bloqueio correcto | Sim | Primeira excepção aborta; código de erro consistente |
| Custo adicional de execução | Sim (mínimo) | 1 SELECT extra por operação permitida; microssegundos |

---

## 5. Avaliação das Duas Arquitecturas

### Arquitectura actual (4 triggers, 1 função)

| Critério | Avaliação |
|----------|-----------|
| Segurança fiscal | ✅ Preservada. Todos os eventos (INSERT, UPDATE, DELETE) estão cobertos. Nenhum bypass identificado. |
| Cobertura de eventos | ✅ Completa. INSERT, UPDATE, DELETE todos protegidos (via trigger combinado + específicos). |
| Compatibilidade PostgreSQL | ✅ Nativa. Triggers BEFORE FOR EACH ROW são padrão PostgreSQL. |
| Previsibilidade | ✅ Determinística. Ordem alfabética garante comportamento consistente. |
| Facilidade de manutenção | ⚠️ Moderada. 4 triggers para gerir vs. 3 na alternativa. Mais superfície para erro humano em manutenções futuras. |
| Desempenho | ⚠️ Custo adicional mínimo (1 chamada extra em operações permitidas). Não mensurável em carga normal. |
| Risco de regressão | ✅ Baixo. Qualquer alteração futura que remova o trigger combinado mantém cobertura via os 3 específicos (e vice-versa). |
| Compatibilidade com migrations históricas | ✅ Total. O trigger combinado veio da migration #63 (`20261117001000`), os específicos da #72 (`20261203000001`). Ambas estão aplicadas e consistentes. |

### Arquitectura alternativa (3 triggers específicos, 1 função)

| Critério | Avaliação |
|----------|-----------|
| Segurança fiscal | ✅ Preservada (mesma função, mesma lógica). |
| Cobertura de eventos | ✅ Completa (INSERT, UPDATE, DELETE). |
| Compatibilidade PostgreSQL | ✅ Nativa. |
| Previsibilidade | ✅ Determinística. |
| Facilidade de manutenção | ✅ Superior. 3 triggers, 1 por evento, mapeamento directo. |
| Desempenho | ✅ Sem custo duplicado. |
| Risco de regressão | ⚠️ Requer nova migration para remover o trigger combinado. Qualquer erro nessa migration pode criar gap de cobertura. |
| Compatibilidade com migrations históricas | ⚠️ Requer migration adicional. A migration `20261117001000` continuaria a criar o trigger combinado em bases limpas; seria necessário DROP TRIGGER numa migration posterior. |

### Conclusão comparativa

A arquitectura alternativa é conceitualmente mais limpa, mas a migração para ela introduz risco de regressão (nova migration, possibilidade de erro). A arquitectura actual é redundante mas funcionalmente correcta e estável. **Não se recomenda a alteração nesta fase.**

---

## 6. Auditoria Cronológica do Erro P3009

### Reconstrução a partir das evidências

| # | Evento | Evidência | Base de dados |
|---|--------|-----------|---------------|
| 1 | Primeira tentativa de `migrate deploy` | `migrate-deploy.txt` | `machine_facturas_immutability_validation` (recém-criada, utilizador `mf_immutability_test` sem CREATE privilege) |
| 2 | Falha na migration `20261123590000_ensure_pgcrypto_extension` | `migrate-deploy.txt` linhas 71–94: `P3018`, `permission denied to create extension "pgcrypto"`, `42501` | Base contém 69 migrations aplicadas + 1 falhada (`_prisma_migrations` com `finished_at = NULL`) |
| 3 | Segunda tentativa de `migrate deploy` | `migrate-deploy-retry.txt` | **Mesma base** (não recriada) |
| 4 | Erro P3009 | `migrate-deploy-retry.txt` linhas 7–18: `migrate found failed migrations in the target database` | Base contém migration `20261123590000_ensure_pgcrypto_extension` marcada como falhada |
| 5 | Recriação da base | Inferido do sucesso da terceira tentativa (ver abaixo) | Base DROP + CREATE com utilizador `mf_immutability_test` como OWNER |
| 6 | Terceira tentativa de `migrate deploy` | `migrate-deploy-final.txt` | Base vazia (recém-criada) |
| 7 | Aplicação das 72 migrations | `migrate-deploy-final.txt` linhas 7–78: todas as 72 migrations aplicadas sequencialmente | 72/72 sucesso |
| 8 | Validação final | `migrate-status.txt`: `Database schema is up to date!` | 72 total, 0 unfinished, 0 rolled_back (`prisma-migrations-count.txt`) |

### Análise crítica

**A segunda tentativa ocorreu numa base que ainda continha uma migration marcada como falhada?**  
**Sim.** O erro P3009 (`migrate found failed migrations in the target database`) só ocorre quando `_prisma_migrations` contém registos com `finished_at IS NULL`. A segunda tentativa não recriou a base — limitou-se a repetir `migrate deploy` sobre o mesmo estado.

**A terceira tentativa foi realizada numa base realmente vazia?**  
**Sim.** O output `migrate-deploy-final.txt` mostra `Applying migration 20261019000100_baseline` como primeira migration (linha 7), o que só é possível se `_prisma_migrations` estivesse vazio. Se a base tivesse histórico parcial, as primeiras 69 migrations não seriam reaplicadas. A sequência completa de 72 `Applying migration` confirma base vazia.

**Recriação vs. Reutilização vs. Recuperação:**

| Conceito | Aplicável? | Justificação |
|----------|-----------|-------------|
| Recriação da base | Sim (entre tentativa 2 e 3) | Terceira tentativa parte de base vazia (72 migrations aplicadas do zero) |
| Reutilização da base | Sim (entre tentativa 1 e 2) | Segunda tentativa usou a mesma base com migration falhada |
| Recuperação de migration falhada | Não | Não foi executado `migrate resolve` |
| Aplicação de migrations pendentes | Não (na 3ª tentativa) | Todas as 72 foram aplicadas, não apenas as pendentes |
| Manipulação manual de histórico | Não | Não há evidência de UPDATE/DELETE manual em `_prisma_migrations` |

**Limitação:** A evidência não contém o output do comando `DROP DATABASE` + `CREATE DATABASE` que ocorreu entre a 2ª e 3ª tentativas. A conclusão de recriação é inferida do output da 3ª tentativa (base vazia), não de evidência directa do DROP/CREATE.

---

## 7. Integridade das Duas Migrations de Imutabilidade

### `20261203000000_immutable_customer_snapshot`

| Propriedade | Valor |
|-------------|-------|
| Conteúdo | `ALTER TABLE "Invoice" ADD COLUMN "customerName" TEXT;` + `ALTER TABLE "Invoice" ADD COLUMN "customerNif" TEXT;` |
| SHA-256 actual | `DD131A016EC481F5225460C9A1F0434BF2B35C9BF1E7E6A2FA1FD74528FE6F09` |
| SHA-256 documentado (6.2.14.44) | `dd131a016ec481f5225460c9a1f0434bf2b35c9bf1e7e6a2fa1fd74528fe6f09` |
| Correspondência | ✅ Exacta |
| Alterações posteriores | Nenhuma |
| Triggers duplicados introduzidos | Nenhum (apenas ADD COLUMN) |
| Migrations que substituem/recriam | Nenhuma |

### `20261203000001_immutable_trigger_customer_fields`

| Propriedade | Valor |
|-------------|-------|
| Conteúdo | `CREATE OR REPLACE FUNCTION enforce_invoice_immutability()` + `CREATE OR REPLACE FUNCTION enforce_invoice_item_immutability()` + 1 trigger Invoice (`invoice_immutability`) + 3 triggers InvoiceItem (`_insert`, `_update`, `_delete`) |
| SHA-256 actual | `DFF6CC6DD673D18933F2241A27B3D937237F72F72D7D72AD9DC912C6A9EA9FFB` |
| SHA-256 documentado (6.2.14.44) | `dff6cc6dd673d18933f2241a27b3d937237f72f72d7d72ad9dc912c6a9ea9ffb` |
| Correspondência | ✅ Exacta |
| Alterações posteriores | Nenhuma (é a última migration, #72/72) |
| Triggers duplicados introduzidos | 3 triggers específicos que coexistem com o trigger combinado de `20261117001000` (ver secção 4) |
| Migrations que substituem/recriam | Nenhuma |

### Verificação de funções

A função `enforce_invoice_item_immutability()` é definida em duas migrations:
1. `20261117001000_a1_integrity_documental` (linha 242) — `CREATE OR REPLACE FUNCTION`
2. `20261203000001_immutable_trigger_customer_fields` (linha 80) — `CREATE OR REPLACE FUNCTION`

Ambas as definições são **idênticas** (confirmado por comparação directa e pelo output `function-definitions.txt` da base). A segunda substitui a primeira com conteúdo igual — operação idempotente.

A função `enforce_invoice_immutability()` é também definida em ambas as migrations, com a diferença de que a versão de `20261203000001` adiciona `customerName` e `customerNif` à lista de campos protegidos (linhas 32–33). Esta é uma **expansão de cobertura**, não uma regressão.

---

## 8. Matriz de Risco

| Área | Classificação | Justificação |
|------|---------------|-------------|
| Integridade fiscal | **SEM RISCO IDENTIFICADO** | 69/69 testes PASS em 6.2.14.44. 23 campos protegidos (16+7). 5 transições validadas. 6 verificações de integridade. Nenhum bypass. |
| InvoiceItem INSERT | **SEM RISCO IDENTIFICADO** | P0011 bloqueia INSERT em ISSUED/ANULADA. Testado (F1, F8, F12). Trigger combinado + específico garantem cobertura dupla. |
| InvoiceItem UPDATE | **SEM RISCO IDENTIFICADO** | P0012/P0013 bloqueiam UPDATE e transferência. Testado (F2, F4, F5, F6, F7, F10). Cobertura dupla. |
| InvoiceItem DELETE | **SEM RISCO IDENTIFICADO** | P0014 bloqueia DELETE em ISSUED/ANULADA. Testado (F3, F9, F11). Cobertura dupla. |
| Transferência de itens | **SEM RISCO IDENTIFICADO** | P0012 (origem ISSUED) + P0013 (destino ISSUED). Ambas direcções testadas (F4, F5). |
| Performance | **RISCO BAIXO** | Custo adicional de 1 chamada de função por operação permitida (1–2 SELECTs). Impacto em microssegundos. Não mensurável em carga normal. |
| Manutenção | **RISCO BAIXO** | 4 triggers em vez de 3. Complexidade marginal. Risco de confusão futura se alguém remover o trigger errado. |
| Histórico Prisma | **SEM RISCO IDENTIFICADO** | 72/72 migrations aplicadas. 0 unfinished, 0 rolled_back. Checksums correspondem. P3009 resolvido por recriação de base (não por manipulação). |
| Segurança de migrations | **SEM RISCO IDENTIFICADO** | Migrations idempotentes (DROP IF EXISTS + CREATE, CREATE OR REPLACE). Reexecução segura. |

---

## 9. Conclusão Técnica

### Sobre a redundância de triggers

A coexistência do trigger combinado `invoice_item_immutability` (migration #63) com os 3 triggers específicos `_insert`/`_update`/`_delete` (migration #72) constitui **execução duplicada** em operações permitidas e **execução única** em operações bloqueadas (a primeira excepção interrompe a cadeia). A função `enforce_invoice_item_immutability()` não possui efeitos colaterais, pelo que a duplicação é **funcionalmente inócua**. O custo de desempenho é marginal (1 SELECT extra por operação permitida). A protecção fiscal está integralmente preservada.

### Sobre o histórico P3009

A sequência foi: (1) primeira tentativa falhou na pgcrypto por falta de CREATE privilege; (2) segunda tentativa sobre a mesma base resultou em P3009 (migration falhada em `_prisma_migrations`); (3) base foi recriada (inferido do output da 3ª tentativa); (4) terceira tentativa aplicou 72/72 migrations com sucesso. Não houve manipulação manual de histórico nem `migrate resolve`.

### Sobre a integridade das migrations

Ambas as migrations de imutabilidade têm SHA-256 correspondente ao documentado. Não foram alteradas após 6.2.14.44. As funções são idempotentes e a cobertura fiscal está preservada.

---

## 10. Recomendações

1. **Não remover o trigger combinado nesta fase.** A remoção requer uma nova migration que introduz risco de regressão. A redundância actual é estável e funcionalmente correcta.

2. **Considerar simplificação futura (fase posterior autorizada).** Se se optar pela arquitectura alternativa (apenas 3 triggers específicos), a migration de remoção deve:
   - Usar `DROP TRIGGER IF EXISTS invoice_item_immutability ON "InvoiceItem";`
   - Ser precedida de validação integral (como 6.2.14.44) para confirmar que os 3 específicos mantêm cobertura total.

3. **Documentar a decisão de manter a redundância** no repositório para evitar que futuros maintainers removam o trigger combinado sem análise.

4. **Não recriar bases para resolver P3009 em produção.** Em produção, usar `prisma migrate resolve --applied` ou `--rolled-back` conforme apropriado, nunca recriação.

---

## 11. Limitações e Evidências em Falta

| Limitação | Impacto |
|-----------|---------|
| Não foi guardado output do `DROP DATABASE` + `CREATE DATABASE` entre tentativas 2 e 3 | A recriação da base é inferida, não directamente evidenciada |
| Não foi executada query `SELECT * FROM _prisma_migrations` para confirmar estado após P3009 | O estado da base após P3009 é inferido do comportamento esperado do Prisma |
| Não foi medido o custo de desempenho da chamada duplicada | Classificação de "RISCO BAIXO" baseada em análise teórica, não em benchmark |
| Trigger order não foi testado com `ALTER TRIGGER ... ORDER BY` | A ordem alfabética é o default do PostgreSQL; não foi configurada explicitamente |

---

## 12. Classificação Final

### B — ARQUITECTURA FUNCIONAL COM REDUNDÂNCIA

**Justificação:**

- Os mecanismos de protecção fiscal funcionam integralmente (69/69 testes PASS em 6.2.14.44).
- Existe chamada redundante da mesma função (`enforce_invoice_item_immutability()`) em operações permitidas.
- A redundância não representa defeito fiscal comprovado (sem bypass, sem inconsistência, sem efeitos colaterais).
- Existe oportunidade de simplificação futura (remoção do trigger combinado), mas que introduz risco de regressão e não deve ser executada sem fase autorizada.
- O histórico Prisma é consistente e reprodutível (72/72, 0 unfinished, 0 rolled_back).
- As migrations de imutabilidade não foram alteradas (SHA-256 correspondem).

---

## 13. Condições de Encerramento

| Condição | Estado |
|----------|--------|
| Production nunca foi acedido | ✅ Confirmado |
| Preview não sofreu escritas | ✅ Confirmado |
| Nenhuma migration foi executada | ✅ Confirmado |
| Nenhuma função foi alterada | ✅ Confirmado |
| Nenhum trigger foi alterado | ✅ Confirmado |
| Nenhum dado foi modificado | ✅ Confirmado |
| Nenhuma credencial foi exposta | ✅ Confirmado |
| Working tree preservado | ✅ Confirmado |
| HEAD e branch inalterados | ✅ Confirmado (`9de42ac`, `feat/visual-identity-phase1`) |

---

## 14. Resumo Executivo

A FASE 6.2.14.45 realizou uma auditoria forense exclusivamente de leitura para esclarecer duas questões identificadas em 6.2.14.44: (1) a coexistência de 4 triggers InvoiceItem (1 combinado + 3 específicos) e (2) o histórico do erro P3009 durante a reprodução das migrations.

A auditoria confirmou que a redundância de triggers resulta em execução duplicada da mesma função em operações permitidas, mas é funcionalmente inócua (sem efeitos colaterais, sem bypass, sem inconsistência). O custo de desempenho é marginal. A protecção fiscal está integralmente preservada.

O erro P3009 ocorreu porque a segunda tentativa de `migrate deploy` foi executada sobre uma base que continha uma migration marcada como falhada (pgcrypto permission denied). A terceira tentativa foi bem-sucedida porque a base foi recriada (inferido do output que mostra aplicação de todas as 72 migrations do zero). Não houve manipulação manual de histórico.

As duas migrations de imutabilidade não foram alteradas (SHA-256 correspondem ao documentado). Nenhuma migration, função, trigger ou dado foi modificado nesta fase.

**Classificação: B — ARQUITECTURA FUNCIONAL COM REDUNDÂNCIA.**