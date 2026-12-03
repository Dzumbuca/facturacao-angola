# A1 Migration Ordering Fix — Final Report

**Branch**: `fix/a1-migration-ordering-integrity`
**Base commit**: `607e38d346ba6daf4118fa877f14ba98003573cd` (main)
**Date**: 2026-11-23

---

## Problem Summary

The corrective migration `20261130000000_a1b_chainsequence_backfill` had a timestamp **AFTER** the main A1 migration `20261117001000_a1_integrity_documental`, causing Prisma to execute migrations in this order:

1. **A1** (20261117001000): Adds `chainSequence` column + CHECK constraint `invoice_issued_requires_chain_sequence` in same transaction
2. **A1b** (20261130000000): Backfills `chainSequence` for historical ISSUED invoices

**Critical bug in A1b**: Used 0-based numbering (`ROW_NUMBER() - 1`) producing sequences `0, 1, 2...` instead of 1-based (`1, 2, 3...`) matching the application code (`chainSequence = chainState.lastSequence + 1` where `lastSequence` starts at 0).

---

## Root Cause

The A1b migration was created as a corrective migration for the **original A1** (which lacked a backfill). The A18 fix later added a backfill to A1, but A1b was not updated. Two issues:

1. **Numbering mismatch**: A1b used 0-based, A1 and application code use 1-based
2. **Missing base continuation**: A1b didn't consider existing `chainSequence` values per tenant (no `bases` CTE)

---

## Fix Applied

**File modified**: `prisma/migrations/20261130000000_a1b_chainsequence_backfill/migration.sql`

### Changes:
1. **Fixed numbering**: Removed `- 1` from `ROW_NUMBER()` → now 1-based (matches A1 and `invoice-service.ts:182`)
2. **Added base continuation**: Added `bases` CTE to continue from max existing `chainSequence` per tenant (matches A1 logic)
3. **Updated comments**: Corrected "0..N-1" → "1..N", added FIX note
4. **Idempotency preserved**: `WHERE chainSequence IS NULL` ensures safe re-execution

---

## Validation Results

### Migration Order Tests (Disposable PostgreSQL)

| Scenario | A1 Result | A1b Result | Status |
|----------|-----------|------------|--------|
| A1 → A1b (normal Prisma order) | 1,2,3 | UPDATE 0 (no-op) | ✅ PASS |
| A1b only (fresh DB) | N/A | 1,2,3 | ✅ PASS |
| Multi-tenant with existing sequences | N/A | Continues 3→4, 1→2 | ✅ PASS |
| DRAFT invoices untouched | NULL | NULL | ✅ PASS |

### Full Test Suite

| Check | Result |
|-------|--------|
| `prisma validate` | ✅ Valid (warnings only) |
| `prisma generate` | ✅ Success |
| `tsc --noEmit` | ✅ No errors |
| `next build` (Turbopack) | ✅ Success (198 pages) |
| Unit tests (85 files) | ✅ 540 passed, 49 skipped |
| *Integration test (A8)* | ⚠️ Skipped (external Supabase) |

---

## Migration Behavior After Fix

```
Prisma applies migrations in timestamp order:

1. 20261117001000_a1_integrity_documental
   ├─ Adds chainSequence column (NULL for existing rows)
   ├─ Backfills ISSUED invoices: 1-based per tenant
   ├─ Creates InvoiceChainState with lastSequence = max
   ├─ Adds CHECK constraint invoice_issued_requires_chain_sequence
   └─ ✅ Succeeds (backfill runs before CHECK in same transaction)

2. 20261130000000_a1b_chainsequence_backfill (FIXED)
   ├─ Sees all chainSequence already populated
   ├─ UPDATE 0 rows (idempotent no-op)
   ├─ InvoiceChainState unchanged (GREATEST keeps higher values)
   └─ ✅ Succeeds as no-op
```

---

## Safety Guarantees

1. **No data loss**: Only fills NULL `chainSequence` for ISSUED invoices
2. **Idempotent**: Safe to run multiple times (`WHERE chainSequence IS NULL`)
3. **Tenant isolation**: Each tenant's sequence independent (per `InvoiceChainState` PK)
4. **Code compatibility**: 1-based numbering matches `invoice-service.ts:182`
5. **Production safe**: Production at `15bb189` (pre-A1), fix ensures clean apply

---

## Files Changed

- `prisma/migrations/20261130000000_a1b_chainsequence_backfill/migration.sql` — Fixed backfill logic

---

## Next Steps

1. **Merge to main** after review
2. **Deploy to staging** for integration testing with real data
3. **Production deploy** — migration will apply cleanly (A1 backfill + A1b no-op)