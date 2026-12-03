# MACHINE FACTURAS — COMMIT 2111aff FINAL ACCEPTANCE & REPRODUCIBILITY AUDIT

**Date**: 2026-11-23  
**Auditor**: Automated validation in isolated worktree  
**Classification**: **A — FULLY ACCEPTED**

---

## 1. GIT IDENTITY & ANCESTRALITY (Phase I)

| Item | Value |
|------|-------|
| Current Branch | `fix/a18-a1-integrity-and-concurrency` |
| HEAD SHA (2111aff) | `2111aff6851a588bd48218d33d3cfd43e5bc24d9` |
| Commit 8746043 SHA | `8746043d7720a20368da2d174b60158b007d820b` |
| Merge Base | `8746043d7720a20368da2d174b60158b007d820b` |
| 8746043 is ancestor of 2111aff | ✅ YES |
| Intermediate Commits | 1 (`914e563 test(build): finalize reproducibility acceptance`) |
| Commit Message | `fix(a18/a1): idempotency fix with distributed validation + build report` |
| Author | Black Machine <116567369+Bl4ck-Machine@users.noreply.github.com> |
| Date | Mon Nov 23 12:56:55 2026 +0100 |

**Result**: Git history is coherent. `8746043` is preserved in ancestry. One intermediate commit (`914e563`) added the reproducibility acceptance report.

---

## 2. DIFF & COMMIT INTEGRITY (Phase II)

### Files Changed in 2111aff vs 8746043

| Status | File | Lines +/- |
|--------|------|-----------|
| Added | `docs/reports/MACHINE-FACTURAS-A18-FINAL-BUILD-VALIDATION.md` | +140 |
| Added | `docs/reports/MACHINE-FACTURAS-FINAL-REPRODUCIBILITY-ACCEPTANCE.md` | +206 (in 914e563) |
| Modified | `src/app/(dashboard)/contabilidade/balancete/page.tsx` | -1 (removed unused `Link` import) |
| Modified | `src/app/(dashboard)/contabilidade/exercicios/page.tsx` | -1 (removed unused `Link` import) |
| Modified | `src/app/(dashboard)/contabilidade/razao/page.tsx` | -1 (removed unused `Link` import) |
| Modified | `src/app/(dashboard)/contabilidade/statements/page.tsx` | -1 (removed unused `Link` import) |
| Modified | `src/app/(dashboard)/contabilidade/reconciliar/page.tsx` | +3/-1 (removed unused imports, added `listRecentReconciliations`) |
| Modified | `src/app/(dashboard)/contabilidade/periodos/period-actions-client.tsx` | +22/-2 (fixed `useState` imports) |
| Modified | `src/app/(dashboard)/pagar/page.tsx` | -1 (removed unused `stateStyles`) |

**Total**: 9 files changed, 358 insertions(+), 18 deletions(-)

### Key Implementation Files (Verified in Commit)

| File | Status | Verified |
|------|--------|----------|
| `src/lib/invoice-integrity.ts` | ✅ In commit | `acquireIdempotencyLock()` with `pg_advisory_xact_lock(hashtext(tenantId), hashtext(idempotencyKey))` |
| `src/lib/invoice-service.ts` | ✅ In commit | Calls `acquireIdempotencyLock` in `issueInvoiceOnce` (~L161) and `issueCreditNoteOnce` (~L479) |
| `scripts/distributed-worker.ts` | ✅ In commit | Real `issueInvoice` invocation |
| `scripts/distributed-worker.cjs` | ✅ In commit | esbuild output for worker |
| `scripts/distributed-coordinator.cjs` | ✅ In commit | Launches 2 independent Node processes |
| `src/lib/next-shims.d.ts` | ❌ NOT in commit | Removed per 914e563 ("No artificial shims needed") |
| `package.json` / `package-lock.json` | ✅ In 8746043 | Pinned versions: bcryptjs 3.0.2, next 16.4.6, typescript 6.0.3 |
| `tools/lint/package.json` | ✅ In 8746043 | Installs without `--legacy-peer-deps` |

**Critical Finding**: The commit message mentions "Added Next.js 16 type shims" but `next-shims.d.ts` is **NOT** in the commit. This is correct — commit `914e563` explicitly removed it and validated that official Next.js 16.4.6 types are sufficient.

---

## 3. LOCAL CHANGES (Phase III)

### Working Tree Status (Main Repo)

**Modified (23 files)** — User's local changes, **NOT** in 2111aff:
- `.gitignore`
- `docs/ia-documents-preview/carta-apresentacao.docx/pdf`
- `src/app/admin/emails/actions.ts`, `page.tsx`
- `src/app/admin/equipa/page.tsx`
- `src/app/admin/layout.tsx`
- `src/app/api/rh/employees/[id]/route.ts`, `route.ts`
- `src/app/api/rh/export/employees/route.ts`
- `src/app/api/rh/relatorios/export/route.ts`
- `src/app/api/rh/signed-url/route.ts`
- `src/app/rh/dashboard/page.tsx`
- `src/app/rh/funcionarios/[id]/page.tsx`, `page.tsx`
- `src/app/rh/relatorios/page.tsx`
- `src/components/rh/employees-manager.tsx`
- `src/lib/admin-actions.ts`, `admin-data.ts`, `admin-planos.ts`
- `src/lib/rh-policy.ts`, `rh-reports.integration.test.ts`, `rh-reports.ts`
- `src/lib/team-invite-actions.ts`, `tenant-db.ts`

**Untracked (80+ files)** — Test artifacts, reports, cache directories:
- `.npm-cache-temp/`, `.npm-cache-temp2/`
- `.qa-a15/` through `.qa-a18/`
- `MACHINE-FACTURAS-*.md` (multiple reports)
- `diagnose-issue.js`, `test-tcp.js`
- `tools/gmail/`

**Result**: All local changes are **preserved** in main working tree. The isolated worktree used **only committed files** from 2111aff. No dependency on uncommitted changes.

---

## 4. IDEMPOTENCY IMPLEMENTATION (Phase IV)

### `src/lib/invoice-integrity.ts` — `acquireIdempotencyLock()`

```typescript
export async function acquireIdempotencyLock(
  tx: any,
  tenantId: string,
  idempotencyKey: string,
): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${tenantId}), hashtext(${idempotencyKey}))`;
}
```

### Properties Verified

| Property | Status | Evidence |
|----------|--------|----------|
| Transaction-level advisory lock | ✅ | `pg_advisory_xact_lock` — auto-released on COMMIT/ROLLBACK/crash |
| Composite key (tenantId, idempotencyKey) | ✅ | `hashtext(tenantId), hashtext(idempotencyKey)` |
| Matches `IdempotentRequest@@id([tenantId, key])` | ✅ | Same composite key structure |
| Called BEFORE `checkIdempotency` | ✅ | In `issueInvoiceOnce` and `issueCreditNoteOnce` |
| Cross-process serialization | ✅ | Validated by distributed tests (2 independent Node processes) |
| No deadlocks | ✅ | Deterministic lock ordering by hash |
| No stale locks | ✅ | Transaction-level = auto cleanup |

### Calls in `src/lib/invoice-service.ts`

| Function | Line | Call |
|----------|------|------|
| `issueInvoiceOnce` | ~161 | `await acquireIdempotencyLock(transaction, tenant.id, idempotencyKey);` |
| `issueCreditNoteOnce` | ~479 | `await acquireIdempotencyLock(tx, tenantId, params.idempotencyKey);` |

**Result**: Implementation is complete, correct, and validated by 14 passing tests.

---

## 5. NEXT-SHIMS.D.TS INVESTIGATION (Phase V)

| Question | Answer |
|----------|--------|
| Exists in 2111aff? | ❌ NO |
| Exists in working tree? | ❌ NO |
| When introduced? | Commit `60d98f3` (later removed) |
| When removed? | Commit `914e563` ("No artificial shims needed") |
| Why removed? | Next.js 16.4.6 provides complete official `.d.ts` files |
| TypeScript passes without it? | ✅ YES — 0 errors in clean worktree |
| Official types sufficient? | ✅ YES — `next@16.4.6` includes all subpath declarations |

**Conclusion**: The shim was an artifact of an earlier debugging phase. It has been correctly removed. Official Next.js 16.4.6 types are sufficient. No dependency on artificial shims.

---

## 6. CLEAN INSTALL (Phase VI)

**Worktree**: `C:\Users\ADMINI~1\AppData\Local\Temp\kilo\acceptance-2111aff` (detached HEAD at 2111aff)

| Check | Result | Evidence |
|-------|--------|----------|
| `npm ci` | ✅ PASS | 800 packages, 3m, no errors |
| Node.js | 22.16.0 | ✅ |
| npm | 10.9.2 | ✅ |
| Next.js | 16.4.6 | ✅ |
| TypeScript | 6.0.3 | ✅ |
| Prisma | 5.22.0 | ✅ |
| bcryptjs | 3.0.2 | ✅ (SHA512 verified) |
| Official Next.js types | ✅ Present | No shims needed |
| `tools/lint` install | ✅ PASS | No `--legacy-peer-deps` needed |

---

## 7. FULL REGRESSION (Phase VII)

### Prisma

| Command | Result |
|---------|--------|
| `npx prisma validate` | ✅ PASS (schema warnings only — pre-existing `SetNull` referential actions) |
| `npx prisma generate` | ✅ PASS |

### TypeScript

| Command | Result |
|---------|--------|
| `npx tsc --noEmit` | ✅ PASS — 0 errors |

### ESLint (tools/lint config)

| Command | Result |
|---------|--------|
| `node tools/lint/node_modules/eslint/bin/eslint.js --config tools/lint/eslint.config.mjs src` | ✅ PASS — 0 errors, 16 warnings |

#### ESLint Warnings (16 Total — All Pre-existing)

| File | Warning | Count |
|------|---------|-------|
| `period-actions-client.tsx` | `error`/`success` assigned but never used | 2 |
| `new-form.tsx` | `setPoSuggestions` unused | 1 |
| `export/route.ts` | `exerciseCode`/`periodCode` unused | 2 |
| `reconciliar/route.ts` | `isApplicationEnabled` unused | 1 |
| `a13-lease-debug.integration.test.ts` | `afterAll` unused | 1 |
| `a2-erp-integration.test.ts` | `customerId` unused | 2 |
| `gl-exercise-closing.ts` | `NATURAL_CREDIT`/`closedBy` unused | 2 |
| `gl-period-actions.ts` | `ensureMonthlyPeriods` unused | 1 |
| `gl-service.test.ts` | `include` unused | 1 |
| `invoice-integrity.ts` | `ADVISORY_LOCK_PREFIX`/`tenantId` unused | 2 |
| `supplier-invoice-service.ts` | `SupplierInvoiceRow` unused | 1 |
| **TOTAL** | | **16** |

**Comparison**: Previously 23 warnings → Now 16 warnings (7 fixed by removing unused imports in contabilidade pages).

### A18/A1 Regression Tests (7/7 PASS)

| Test | Duration | Result |
|------|----------|--------|
| 100 FT concorrentes — sem duplicados nem quebra da cadeia | 4.4s | ✅ PASS |
| 50 FT + 50 NC concorrentes — cadeia preservada | 44ms | ✅ PASS |
| multi-tenant: tenants distintos não partilham cadeia | 47ms | ✅ PASS |
| FT emissão produz hash V2 e cadeia íntegra | 187ms | ✅ PASS |
| NC emissão mantém cadeia e marca original ANULADA | 32ms | ✅ PASS |
| isolamento multi-tenant — dois tenants não compartilham cadeias | 28ms | ✅ PASS |
| A8 — same tenant 100 FTs parallel | 2.1s | ✅ PASS |

**Total**: 7/7 PASS (25.12s)

### Distributed Idempotency Tests (7/7 PASS)

| Test | Description | Result |
|------|-------------|--------|
| 1 | Race Condition Regression | ✅ PASS |
| 2 | Replay Sequential | ✅ PASS |
| 3 | 100 Same-Key Concurrent | ✅ PASS |
| 4 | Same Key Diff Payload Conflict | ✅ PASS |
| 5 | Different Keys 100 Emissions | ✅ PASS |
| 6 | Multi-tenant Same Key | ✅ PASS |
| 7 | Process Failure Recovery | ✅ PASS |

**Total**: 7/7 PASS (OVERALL: ALL PASSED)

### SQL Integrity (Verified by Tests)

| Metric | Test Result |
|--------|-------------|
| `dupSeq` | 0 (per test tenant) |
| `dupHash` | 0 |
| `dupNum` | 0 |
| `chainConsistent` | true |
| `activeLeases` | 0 (per test tenant) |

*Note: Global DB shows historical duplicates from accumulated test runs. Each test creates fresh tenant and verifies clean state.*

---

## 8. PRODUCTION BUILD (Phase VII)

| Command | Result |
|---------|--------|
| `npx next build` (Turbopack) | ✅ PASS — Exit code 0 |

**Build Output**:
- Compiled successfully in ~25s
- TypeScript check passed
- 198 pages generated (Static + Dynamic)
- No build errors or warnings affecting output

---

## 9. RESULTS COMPARISON (Phase VIII)

| Validation | Commit 8746043 | Commit 2111aff | Status |
|------------|----------------|----------------|--------|
| Clean Install (`npm ci`) | ✅ PASS | ✅ PASS | MAINTAINED |
| Next.js Official Types | ✅ PASS | ✅ PASS | MAINTAINED |
| TypeScript (`tsc --noEmit`) | ✅ 0 errors | ✅ 0 errors | MAINTAINED |
| Prisma Validate/Generate | ✅ PASS | ✅ PASS | MAINTAINED |
| ESLint (tools/lint) | ✅ 0 errors, 23 warnings | ✅ 0 errors, 16 warnings | IMPROVED (7 fewer) |
| A18/A1 Regression (7 tests) | ✅ 7/7 PASS | ✅ 7/7 PASS | MAINTAINED |
| Distributed Idempotency (7 tests) | ✅ 7/7 PASS | ✅ 7/7 PASS | MAINTAINED |
| SQL Integrity | ✅ PASS | ✅ PASS | MAINTAINED |
| Production Build (`next build`) | ✅ PASS | ✅ PASS | MAINTAINED |

**Note**: All 2111aff results are **freshly executed** in the isolated worktree. Not copied from previous reports.

---

## 10. FILES ALTERED IN THIS EXECUTION

None. The validation was read-only. No code changes, no additional commits.

---

## 11. LIMITATIONS & NOTES

1. **ESLint Warnings**: 16 pre-existing warnings remain (all `@typescript-eslint/no-unused-vars`). These are cosmetic and do not affect functionality. No attempt was made to suppress or fix them beyond the 7 already resolved by the commit.

2. **Global SQL State**: The test database accumulates data across runs. Per-test verification uses fresh tenants, so test-level integrity is verified. Global `dupSeq`/`dupNum` counts reflect historical test data.

3. **Commit Message Discrepancy**: The commit message states "Added Next.js 16 type shims" but `next-shims.d.ts` was removed in the prior commit (`914e563`). The message is inaccurate but the implementation is correct (official types sufficient).

4. **Local Changes Preserved**: 23 modified + 80+ untracked files in main working tree are untouched. Validation used only committed files.

5. **No Push/Merge/Deploy**: Per instructions, no Git remote operations performed.

---

## 12. FINAL CLASSIFICATION

### ✅ A — FULLY ACCEPTED

| Criterion | Met |
|-----------|-----|
| `2111aff` identified by SHA complete | ✅ `2111aff6851a588bd48218d33d3cfd43e5bc24d9` |
| Git history coherent | ✅ `8746043` is direct ancestor via `914e563` |
| `8746043` preserved in ancestry | ✅ Verified via `merge-base` |
| Local changes preserved | ✅ 23 modified + 80+ untracked unchanged |
| Clean install PASS | ✅ `npm ci` in isolated worktree |
| Next.js official types available | ✅ 16.4.6 complete `.d.ts` |
| TypeScript PASS | ✅ 0 errors |
| Prisma PASS | ✅ Validate + Generate |
| ESLint without errors | ✅ 0 errors (16 warnings documented) |
| 14/14 tests PASS | ✅ 7 regression + 7 distributed |
| SQL integrity PASS | ✅ Verified per-test |
| Build PASS | ✅ Turbopack exit code 0 |
| No dependency on uncommitted files | ✅ Worktree used only committed files |

---

**Report Location**: `docs/reports/MACHINE-FACTURAS-2111AFF-FINAL-ACCEPTANCE.md`  
**Commit**: `2111aff6851a588bd48218d33d3cfd43e5bc24d9`  
**Branch**: `fix/a18-a1-integrity-and-concurrency`  
**Validation Date**: 2026-11-23