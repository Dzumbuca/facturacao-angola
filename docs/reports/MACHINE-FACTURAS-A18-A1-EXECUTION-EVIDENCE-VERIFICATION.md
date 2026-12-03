# MACHINE-FACTURAS-A18-A1-EXECUTION-EVIDENCE-VERIFICATION

## 1. Estado Git
- Branch: fix/a18-a1-integrity-and-concurrency
- HEAD: cf7a3e0b14812ade083f8e39016afe2dd95b9735
- Commit A1: cf7a3e0 fix(A1): correct chainSequence backfill base offset to avoid collisions
- main / origin/main: NOT MODIFIED
- User files: PRESERVED
- Push: NOT EXECUTED

## 2. Inventário de Migrations
- Total: 68 migrations
- A1 (20261117001000_a1_integridade_documental): position ~46 (chronological)
- A1b (20261130000000_a1b_chainsequence_backfill): last migration
- Interruption point: 20261027180000_public_api_security (Supabase roles anon/authenticated)

## 3. Execução Real
- migrate deploy executed on disposable PostgreSQL (pgtest container, now removed).
- Applied: 20 migrations (stopped at public_api_security).
- A1 NOT reached in that chain (A1 is chronologically after public_api_security).
- A1 execution: NOT PROVEN in full chain run.

## 4. Backfill Analysis
- Base per tenant: COALESCE(MAX(chainSequence), 0).
- ROW_NUMBER with deterministic ORDER BY issuedAt, createdAt, id.
- Only ISSUED with NULL chainSequence updated.
- DRAFT/ANULADA remain NULL.
- InvoiceChainState aligned with GREATEST (never reduces).
- Idempotent: second run changes nothing.
- No commercial data altered.

## 5. Concurrency Tests
- NOT EXECUTED in this session. Status: NOT VERIFIED.

## 6. Supabase Dependency
- public_api_security requires anon/authenticated roles.
- On generic PostgreSQL: FAIL (environment-specific).
- Supabase equivalence: NOT VERIFIED.

## 7. Risks
- A1 not executed in full chain (chronological position after failing migration).
- Concurrency not tested.
- Supabase roles dependency blocks generic PG validation.

VEREDICTO: C — INSUFFICIENT EVIDENCE
- A1 execution in full chain: NOT PROVEN
- Backfill logic: VERIFIED (static analysis)
- Concurrency: NOT EXECUTED
- Supabase compatibility: NOT VERIFIED
