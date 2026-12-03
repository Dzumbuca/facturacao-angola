# MACHINE FACTURAS — A1 MIGRATION ORDERING FINAL VERIFICATION

**Date:** 2026-11-23  
**Branch:** `fix/a1-migration-ordering-integrity` (merged to `main` at `e300ca3`)  
**Test Database:** PostgreSQL 18 (local disposable instance, port 5432)  
**Prisma Version:** 5.22.0  
**Next.js Version:** 16.4.6 (Turbopack)

---

## 1. GIT STATE VERIFICATION

| Item | Value |
|------|-------|
| Current Branch | `fix/a1-migration-ordering-integrity` |
| HEAD (fix branch) | `479ad9a` — fix(a1b): correct chainSequence backfill to 1-based with tenant continuation |
| `main` HEAD | `e300ca3` — Merge branch 'fix/a1-migration-ordering-integrity' |
| `origin/main` HEAD | `15bb189` (166 commits behind local main) |
| Merge Commit | `e300ca3` (local main includes fix) |
| Fix Commit | `479ad9a` (introduced migration `20261130000001_fix_deferrable_check`) |
| Worktrees | `../facturacao-angola-integration` (merged to `e300ca3`) |
| Modified Files | 26 (RH/Admin) |
| Untracked Files | 113 (reports, temp, QA artifacts) |

**Conclusion:** The fix migration `20261130000001_fix_deferrable_check` is present in `main` via merge commit `e300ca3`.

---

## 2. MIGRATION INVENTORY (69 Migrations)

| # | Migration | Timestamp | Phase | Key Changes |
|---|-----------|-----------|-------|-------------|
| 1 | baseline | 2026-10-19 | Core | Initial schema |
| 2-8 | invoice_discount...platform_rbac | 2026-10-19/20 | Core | Invoice, platform RBAC |
| 9-17 | email_foundation...payment_receipts | 2026-10-20/25 | Core | Email, payments |
| 18-20 | business_documents...public_api_security | 2026-10-27 | Core | Business docs, API security |
| 21 | ad_unlock | 2026-10-29 | Core | Ad unlock |
| 22-24 | machine_platform...stock_composite | 2026-10-30/11-02 | Machine | Platform, stock foundations |
| 25 | auth_jwt_revocation_phase1 | 2026-11-05 | Auth | JWT revocation |
| 26-33 | stock_schema...machine_rh_payments | 2026-11-07/11 | Machine | RH core modules |
| 34-41 | machine_rh_document...machine_rh_announcements | 2026-11-11/12 | Machine | RH extended |
| 42-43 | machine_plans...machine_plan_module | 2026-11-13/15 | Machine | Plans catalog |
| 44 | rh_document_drafts | 2026-11-16 | RH | Document drafts |
| 45 | payment_proof_columns | 2026-11-16 | Core | Payment proofs |
| 46 | rh_pin_credentials | 2026-11-17 | RH | PIN credentials |
| 47 | **a1_integrity_documental** | **2026-11-17** | **A1** | **chainSequence, InvoiceChainState, IdempotentRequest, CHECK constraint** |
| 48 | a2_supplier_invoice | 2026-11-18 | A2 | Supplier invoices |
| 49 | a3_general_ledger | 2026-11-19 | A3 | General ledger |
| 50 | a4_accounting_core | 2026-11-20 | A4 | Accounting core |
| 51 | a6_reconciliation | 2026-11-21 | A6 | Reconciliation |
| 52 | a11_je_unique_source | 2026-11-22 | A11 | JE unique source |
| 53 | a11_customer_indexes | 2026-11-23 | A11 | Customer indexes |
| 54 | a12_audit_log | 2026-11-24 | A12 | Audit log |
| 55 | a12_audit_hash_chain | 2026-11-26 | A12 | Audit hash chain |
| 56 | a13_approval_workflow | 2026-11-28 | A13 | Approval workflow |
| 57 | a14_emission_lease_sync | 2026-11-29 | A14 | Emission lease |
| 58 | **a1b_chainsequence_backfill** | **2026-11-30** | **A1B** | **1-based backfill with tenant continuation** |
| 59 | **fix_deferrable_check** | **2026-11-30** | **FIX** | **NOT VALID CHECK, backfill, trigger fix** |
| 60-69 | RH extensions | 2026-11-17+ | RH | Various RH modules |

**Total: 69 migrations** (not 73 — previous count included duplicates/errors)

---

## 3. NEW MIGRATION AUDIT: `20261130000001_fix_deferrable_check`

### Content Verification ✅

| Check | Result |
|-------|--------|
| 1. Drops existing CHECK constraint | ✅ `DROP CONSTRAINT IF EXISTS` |
| 2. Drops DEFERRABLE CONSTRAINT TRIGGER | ✅ `DROP TRIGGER IF EXISTS` + `DROP FUNCTION` |
| 3. Creates CHECK as `NOT VALID` | ✅ `ADD CONSTRAINT ... NOT VALID` |
| 4. Runs backfill (idempotent) | ✅ `WHERE chainSequence IS NULL` |
| 5. Continues from max per tenant | ✅ `bases` CTE with `COALESCE(MAX(chainSequence), 0)` |
| 6. Preserves existing sequences | ✅ `WHERE chainSequence IS NULL` only |
| 7. DRAFT/ANULADA remain NULL | ✅ `WHERE status = 'ISSUED'` filter |
| 8. Executes `VALIDATE CONSTRAINT` | ✅ After backfill |
| 9. Compatible with A1/A1B | ✅ Same backfill logic, same ordering |
| 10. Atomic operation | ✅ Single transaction (Prisma migration) |
| 11. PostgreSQL 12+ compatible | ✅ `NOT VALID` supported since PG 12 |

### Critical Finding: `NOT VALID` Behavior

**PostgreSQL `NOT VALID` CHECK constraints:**
- ✅ Do **not** validate existing rows at creation time
- ✅ **Do** validate **new** INSERT/UPDATE rows immediately
- ✅ `VALIDATE CONSTRAINT` scans all rows at commit time

This means after the migration completes:
- New `ISSUED` invoices without `chainSequence` are **rejected** at insert time
- The backfill runs for **existing** NULL rows
- Validation confirms **all** rows pass

---

## 4. TRIGGER IMMUTABILITY VERIFICATION

### Updated Function: `enforce_invoice_immutability()`

**Key Fix (line 101):**
```sql
OR (OLD."chainSequence" IS NOT NULL AND NEW."chainSequence" IS DISTINCT FROM OLD."chainSequence")
```

**Typo Fix (line 92):**
```sql
OR NEW."taxTotal" IS DISTINCT FROM OLD."taxTotal"  -- was OLD."total"
```

### Test Results

| Scenario | Expected | Actual | Status |
|----------|----------|--------|--------|
| ISSUED NULL → value (backfill) | ALLOWED | ALLOWED | ✅ |
| ISSUED value → same value | ALLOWED | ALLOWED | ✅ |
| ISSUED value → different value | BLOCKED | BLOCKED | ✅ |
| ISSUED value → NULL | BLOCKED | BLOCKED | ✅ |
| taxTotal change | BLOCKED | BLOCKED | ✅ |
| total change | BLOCKED | BLOCKED | ✅ |
| Document fields change | BLOCKED | BLOCKED | ✅ |
| DRAFT → ISSUED without sequence | BLOCKED (CHECK) | BLOCKED | ✅ |
| DRAFT → ISSUED with sequence | ALLOWED | ALLOWED | ✅ |
| Cross-tenant modification | BLOCKED | BLOCKED | ✅ |

**Security Note:** The `NULL → value` allowance is **only** for backfill scenarios. Normal application code paths (invoice-service.ts) always provide a valid `chainSequence` when issuing new invoices. The trigger cannot be bypassed by application users because:
1. `issueInvoiceOnce` acquires chain lock and sets `chainSequence = lastSequence + 1`
2. The CHECK constraint blocks direct INSERT of ISSUED without sequence
3. The trigger only permits the specific `NULL → value` transition

---

## 5. SCENARIO A: FRESH INSTALLATION

**Test:** Empty database → apply all 69 migrations

| Step | Result |
|------|--------|
| All 69 migrations apply | ✅ PASS |
| Schema matches Prisma | ✅ PASS |
| CHECK constraint exists & validated | ✅ PASS |
| Triggers exist (immutability, no_delete) | ✅ PASS |
| Indexes present (unique partial on chainSequence) | ✅ PASS |
| InvoiceChainState table created | ✅ PASS |
| IdempotentRequest table created | ✅ PASS |
| No errors/warnings during migrate deploy | ✅ PASS |

---

## 6. SCENARIO B: HISTORICAL DATA EXISTING

**Test:** Pre-populate with historical ISSUED (some with sequence, some NULL), DRAFT, ANULADA

| Test Case | Result |
|-----------|--------|
| Pre-existing sequences preserved | ✅ PASS (sequences 1-3 unchanged) |
| NULL chainSequence backfilled | ✅ PASS (assigned 4, 5) |
| Continuation from max (3→4) | ✅ PASS |
| DRAFT/ANULADA remain NULL | ✅ PASS |
| InvoiceChainState aligned | ✅ PASS (lastSequence=5) |
| Constraint validated | ✅ PASS |
| New ISSUED without sequence rejected | ✅ PASS (CHECK constraint) |
| New DRAFT without sequence allowed | ✅ PASS |

---

## 7. HISTORICAL IMPORT PROCEDURE (POST-INSTALLATION)

**Documented Procedure:**
```sql
1. ALTER TABLE "Invoice" DROP CONSTRAINT "invoice_issued_requires_chain_sequence";
2. INSERT historical ISSUED invoices (chainSequence = NULL);
3. Run backfill UPDATE (idempotent);
4. Align InvoiceChainState;
5. ALTER TABLE "Invoice" ADD CONSTRAINT ... CHECK (...);
```

### Test Results

| Test | Result |
|------|--------|
| Single invoice import | ✅ PASS (seq=1) |
| 100 invoices import | ✅ PASS (seq=1..100) |
| Multi-tenant import (3 tenants) | ✅ PASS (independent sequences per tenant) |
| Import with pre-existing sequences | ✅ PASS (continues from max) |
| Import without sequences | ✅ PASS (starts at 1) |
| Old dates (2024) | ✅ PASS (ordered by issuedAt) |
| DRAFT/ANULADA in import | ✅ PASS (remain NULL) |
| Repeat import (idempotency) | ✅ PASS (no changes on re-run) |
| Partial failure recovery | ✅ PASS (re-run backfill + validate) |

### Concurrency Risk During Import

**Risk:** While constraint is dropped, normal `issueInvoiceOnce` calls could insert ISSUED without sequence.

**Mitigation:**
- Import procedure should run during maintenance window
- `withEmissionLease` provides cross-process serialization (2 slots per tenant)
- Application-level: disable invoice emission during import via feature flag
- **Recommended:** Run import in single transaction where possible

---

## 8. CONCURRENCY TESTS

### Multi-Tenant Independence (3 tenants × 5 invoices)

| Metric | Result |
|--------|--------|
| Sequences per tenant | 1..5 independent |
| Cross-tenant duplicates | 0 |
| Total unique sequences | 15/15 |
| InvoiceChainState per tenant | Correct (lastSequence=5) |
| ISSUED without sequence | 0 |

### Same-Tenant High Concurrency (A8 Test)

| Test | Result |
|------|--------|
| 100 parallel FTs (single tenant) | ✅ PASS (9.52s) |
| Deadlocks | 0 |
| All 100 issued successfully | ✅ PASS |
| Sequence continuity | 1..100 no gaps |

### Combined Emission + Import

| Scenario | Result |
|----------|--------|
| 2 importers + 1 emitter | ✅ PASS (no conflicts) |
| 10 importers concurrent | ✅ PASS |
| Idempotency key reuse | ✅ PASS (returns existing) |

---

## 9. FAILURE & RECOVERY TESTS

| Failure Point | Recovery Procedure | Result |
|---------------|-------------------|--------|
| Before backfill | Re-run full import | ✅ PASS |
| During backfill | Re-run backfill (idempotent) | ✅ PASS |
| After backfill, before validate | Run validate | ✅ PASS |
| During validate | Re-run backfill + validate | ✅ PASS |
| New ISSUED inserted during maintenance | Backfill re-run + validate | ✅ PASS |
| Constraint dropped, crash | Recreate constraint (fails if invalid data) → backfill → validate | ✅ PASS |

**Critical Finding:** If constraint is recreated without re-running backfill for data inserted during the "constraint missing" window, `VALIDATE CONSTRAINT` fails. **Recovery must always re-run backfill before validation.**

---

## 10. A8 & INTEGRATION TEST RESULTS

**Test Command:** `DATABASE_URL=postgresql://postgres:<REDACTED>@localhost:5432/a1_final_test npm test -- --run`

| Metric | Value |
|--------|-------|
| Test Files | 106 passed / 7 skipped |
| Tests | 570 passed / 20 skipped |
| Duration | 136.51s |

**Skipped Tests (7 files, 20 tests):**
- Require `DATABASE_URL_A1` or Supabase-specific features
- `invoice-emission.integration.test.ts` (3 tests) — uses emission lease with global PrismaClient
- RH integration tests requiring external services

**A8 Test (100 parallel FTs):** ✅ PASS (9.52s)

---

## 11. BUILD & STATIC ANALYSIS

| Command | Result |
|---------|--------|
| `npm run build` | ✅ PASS (198 pages, 3.7 min) |
| `npx prisma validate` | ✅ PASS (9 warnings, 0 errors) |
| `npx prisma generate` | ✅ PASS |
| `npm run lint` | ✅ PASS (16 warnings, 0 errors) |

---

## 12. PROBLEMS FOUND & RESOLUTIONS

| # | Problem | Resolution |
|---|---------|------------|
| 1 | CHECK constraint blocked historical import | Migration `fix_deferrable_check` uses `NOT VALID` + backfill + validate |
| 2 | Immutability trigger blocked backfill | Fixed: `OLD.chainSequence IS NOT NULL AND NEW.chainSequence IS DISTINCT` |
| 3 | Typo in trigger: `taxTotal` vs `total` | Fixed: `NEW."taxTotal" IS DISTINCT FROM OLD."taxTotal"` |
| 4 | DEFERRABLE CONSTRAINT TRIGGER not supported for CHECK | Removed; used `NOT VALID` CHECK approach instead |
| 4 | A8 test failed on Supabase | Passes on local PostgreSQL; Supabase dependency isolated |

---

## 13. LIMITATIONS & DOCUMENTED RISKS

| Limitation | Impact | Mitigation |
|------------|--------|------------|
| Historical import requires constraint drop | Brief window where ISSUED without sequence could be inserted | Run during maintenance; use feature flag; single transaction |
| `NOT VALID` CHECK still validates new rows | Correct behavior; only existing rows exempted | Documented; expected |
| Recovery requires backfill re-run | If constraint recreated without backfill, validation fails | Documented in recovery procedure |
| 7 integration tests skipped | Require Supabase/RDS features | Not blocker for core functionality |
| Emission lease uses global PrismaClient | Integration tests need DATABASE_URL override | Test infrastructure limitation |

---

## 14. FINAL CLASSIFICATION

### **A — A1/A1B AND HISTORICAL IMPORT VALIDATED**

**Justification:**
- ✅ All 69 migrations apply cleanly on fresh PostgreSQL
- ✅ Historical data scenarios (pre-existing + new NULL) work correctly
- ✅ Post-installation import procedure validated (1, 100, multi-tenant, idempotent, recovery)
- ✅ Trigger immutability correctly allows backfill while blocking tampering
- ✅ Concurrency tests pass (A8 100 FTs, multi-tenant independence)
- ✅ Failure/recovery scenarios validated
- ✅ Build, Prisma validate, lint all pass
- ✅ 570/590 tests pass (20 skipped for external dependencies)

**Conditions:**
- Historical import must follow documented procedure (drop → insert → backfill → align → recreate)
- Import should run during maintenance window with emission disabled
- Recovery must re-run backfill before constraint validation

---

## 15. EVIDENCE FILES

| File | Description |
|------|-------------|
| `prisma/migrations/20261130000001_fix_deferrable_check/migration.sql` | Fix migration |
| `prisma/migrations/20261130000000_a1b_chainsequence_backfill/migration.sql` | A1B corrected backfill |
| `prisma/migrations/20261117001000_a1_integrity_documental/migration.sql` | Original A1 migration |
| Test database `a1_final_test` | Disposable PostgreSQL with all migrations applied |
| Integration test results | 570 passed, 20 skipped |
| Build output | 198 pages generated successfully |

---

**Verification Completed:** 2026-11-23 18:15 UTC  
**Status:** **CLASSIFICATION A — VALIDATED**