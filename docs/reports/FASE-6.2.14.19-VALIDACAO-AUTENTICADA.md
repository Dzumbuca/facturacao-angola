# FASE 6.2.14.19 — VALIDAÇÃO AUTENTICADA (LOGIN / SESSÃO / CADASTRO)

**Data:** 2026-12-03
**Branch:** `feat/visual-identity-phase1`
**HEAD:** `9de42ac1238094ccfe0a9bce4e35b2654634571b`
**Deployment:** `https://facturacao-angola-d0mb0tprm-dzumbucas-projects.vercel.app` (Preview, **Ready**)
**Operação:** apenas leitura/HTTP. Sem criar utilizadores, sem alterar código/variáveis, sem commits.

## 1. Preparação

| Item | Estado |
|---|---|
| Deployment Ready | Confirmado (`target=preview`, `status=● Ready`) |
| Conta de teste autorizada | **INDISPONÍVEL** (ver secção 4) |

## 2. Autenticação

| Teste | Resultado |
|---|---|
| Login | **NÃO TESTADO** — sem credenciais |
| Sessão após refresh | **NÃO TESTADO** |
| Tenant associado | **NÃO TESTADO** |

## 3. Cadastro de cliente

| Teste | Resultado |
|---|---|
| POST /api/customers | **NÃO TESTADO** (requer sessão) |
| Persistência na Customer | **NÃO TESTADO** |
| Interface | **NÃO TESTADO** |

## 4. Causa exacta do bloqueio

Não existe uma conta de teste autorizada utilizável no Preview:

1. O seed e2e `scripts/e2e/seed-staging.cjs` cria `e2e-test@machinefacturas.test`, mas **esse utilizador não existe** no Preview DB (contagem 0).
2. Existem 6 utilizadores no Preview, mas **não há passwords em claro disponíveis** para nenhum (as passwords estão hasheadas; o seed não foi aplicado).
3. As regras proíbem: criar utilizadores, guardar credenciais em ficheiros, imprimir passwords, usar contas reais.

Sem uma password conhecida de uma conta existente, o login é impossível de executar legitimamente.

## 5. Evidências read-only recolhidas

- `GET /` → 307 → `/inicio` (200).
- `GET /api/customers` sem sessão → **401** `{"error":"Não autenticado"}` (camada de auth operacional; não 500).
- Preview DB: 6 utilizadores ACTIVE (5 com verificação de email exigida; 1 em `machinefacturas.test` sem verificação exigida — password desconhecida).
- `e2e-test@machinefacturas.test`: ausente.

## 6. Segurança

- Nenhuma password, cookie ou token impresso.
- Nenhuma credencial guardada em ficheiro.
- Production não tocada; sem migrations; sem commits.
- 464 ficheiros não rastreados preservados.

## 7. Relatório final

| Critério | Estado |
|---|---|
| Login | **REPROVADO (não testável)** — sem credenciais |
| Sessão | **NÃO TESTADA** |
| Tenant | **NÃO CONFIRMADO** |
| POST /api/customers | **NÃO TESTADO** |
| Persistência Customer | **NÃO CONFIRMADA** |
| Interface | **NÃO TESTADA** |
| Causa | Ausência de conta de teste com password conhecida no Preview |

**FASE NÃO CONCLUÍDA.** Para desbloquear, é necessário fornecer credenciais de uma conta de teste existente e autorizada (ou autorização explícita para semear o utilizador e2e no Preview).