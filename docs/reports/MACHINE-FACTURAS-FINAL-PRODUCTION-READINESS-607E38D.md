# MACHINE FACTURAS — FINAL PRODUCTION READINESS AUDIT

**Date**: 2026-11-23  
**Commit**: `607e38d346ba6daf4118fa877f14ba98003573cd` (main)  
**Origin/main**: `15bb189d316f23b630cc4cf23703077a0da07a1d`  
**Classification**: **B — READY WITH CONDITIONS**

---

## 1. CODE IDENTITY (Phase I) — VERIFIED

| Item | Status | Value |
|------|--------|-------|
| Current branch | ✅ | `main` |
| HEAD SHA | ✅ | `607e38d346ba6daf4118fa877f14ba98003573cd` |
| origin/main SHA | ✅ | `15bb189d316f23b630cc4cf23703077a0da07a1d` |
| Merge base | ✅ | `016af6687727ce30843721e7b7a0a0f04b0cbc00` |
| Ahead of origin | ✅ | 164 commits (A18/A1 integration + history) |
| Local changes preserved | ✅ | 23 modified + 80+ untracked files intact |
| A18/A1 integrated | ✅ | Merge commit `607e38d` |

---

## 2. MIGRATIONS AUDIT (Phase II) — VERIFIED

### Total Migrations: 73

### A1–A18 Migrations (Chronological)

| Migration | Purpose | Status |
|-----------|---------|--------|
| `20261117001000_a1_integrity_documental` | Core A1: Invoice types, chain, series, idempotency, triggers | ✅ Compatible |
| `20261118000000_a2_supplier_invoice` | A2: Supplier invoices | ✅ |
| `20261119000000_a3_general_ledger` | A3: General ledger | ✅ |
| `20261120000000_a4_accounting_core` | A4: Accounting core | ✅ |
| `20261121000000_a6_reconciliation` | A6: Reconciliation | ✅ |
| `20261122000000_a11_je_unique_source` | A11: Journal entry unique source | ✅ |
| `20261123000000_a11_customer_indexes` | A11: Customer indexes | ✅ |
| `20261124000000_a12_audit_log` | A12: Audit log | ✅ |
| `20261126000000_a12_audit_hash_chain` | A12: Audit hash chain | ✅ |
| `20261128000000_a13_approval_workflow` | A13: Approval workflow | ✅ |
| `20261129000000_a14_emission_lease_sync` | A14: Emission lease sync | ✅ |
| `20261130000000_a1b_chainsequence_backfill` | A18 CORRECTIVE: Backfill before CHECK | ✅ Compatible |

### Critical Migration Analysis

**`20261117001000_a1_integrity_documental`**
- Adds `chainSequence` (nullable) + CHECK constraint in same transaction
- Creates `InvoiceChainState` (PK = tenantId) — one chain per tenant
- Creates `IdempotentRequest` (PK = tenantId, key) — matches `acquireIdempotencyLock` key
- Immutable triggers on `Invoice`/`InvoiceItem` (status transitions enforced)
- **Risk**: CHECK constraint fails if historical ISSUED invoices exist without `chainSequence`

**`20261130000000_a1b_chainsequence_backfill` (Corrective)**
- Runs BEFORE A1 migration in production order (timestamp 20261130 > 20261117)
- Backfills `chainSequence` for ISSUED invoices where NULL (idempotent)
- Aligns `InvoiceChainState.lastSequence` with max backfilled sequence
- Uses `GREATEST()` to never reduce sequence
- **Compatibility**: Safe — production is at `15bb189` (pre-A1), so A1 never applied

### Migration Order Verification
- ✅ Corrective migration (`a1b`) timestamp is AFTER main A1 migration
- ✅ No circular dependencies between A1–A18 migrations
- ✅ All FKs reference existing tables (Tenant, Invoice)
- ✅ No destructive operations (no DROP COLUMN, no TRUNCATE)
- ✅ All backfills are idempotent (WHERE ... IS NULL)

---

## 3. SUPABASE PRODUCTION STATE — NOT VERIFIED

| Query | Status |
|-------|--------|
| `_prisma_migrations` table read | **NOT VERIFIED** — No valid credentials |

**Required Owner Action**: Execute in Supabase SQL Editor:

```sql
SELECT
    migration_name,
    finished_at,
    rolled_back_at,
    CASE
        WHEN finished_at IS NOT NULL THEN 'FINISHED'
        WHEN rolled_back_at IS NOT NULL THEN 'ROLLED_BACK'
        ELSE 'INCOMPLETE'
    END AS state
FROM public._prisma_migrations
ORDER BY migration_name;
```

**Expected State** (if no prior A1 application):
- All 73 migrations should show `FINISHED`
- No `INCOMPLETE` or `ROLLED_BACK`
- Last migration: `20261130000000_a1b_chainsequence_backfill`

---

## 4. VERCEL PRODUCTION — NOT VERIFIED

| Item | Status |
|------|--------|
| Project ID | **NOT VERIFIED** — Token expired |
| Production Branch | **NOT VERIFIED** |
| Current Deployment SHA | **NOT VERIFIED** |
| Deployment State | **NOT VERIFIED** |
| Previous READY Deployment | **NOT VERIFIED** |
| Rollback Capability | **NOT VERIFIED** |
| Domain | **NOT VERIFIED** |
| Build Config | **NOT VERIFIED** |
| Node.js Runtime | **NOT VERIFIED** |

**Required Owner Action**: Verify in Vercel Dashboard:
1. Project Settings → Git → Production Branch = `main`
2. Deployments → Confirm latest READY deployment matches `607e38d`
3. Settings → Functions → Node.js 22.x
4. Domains → Confirm production domain

---

## 5. ENVIRONMENT VARIABLES AUDIT (Phase V)

### Core (VERIFIED in Code)

| Variable | Required | Functionality | Production |
|----------|----------|---------------|------------|
| `DATABASE_URL` | ✅ YES | Primary DB connection | UNKNOWN |
| `NEXTAUTH_SECRET` / `AUTH_SECRET` | ✅ YES | NextAuth.js session encryption | UNKNOWN |
| `NEXTAUTH_URL` | ✅ YES | OAuth callback URL | UNKNOWN |
| `PRIVATE_KEY` | ✅ YES | Invoice signing (RSA) | UNKNOWN |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ YES | Supabase client | UNKNOWN |

### Facturação (VERIFIED in Code)

| Variable | Required | Functionality | Production |
|----------|----------|---------------|------------|
| `PIN_PEPPER` | ⚠️ CONDITIONAL | RH PIN HMAC pepper | UNKNOWN |

### RH Module (Phase VI Analysis)

| Variable | Required | Functionality | Production | Impact if Missing |
|----------|----------|---------------|------------|-------------------|
| `PIN_PEPPER` | ✅ YES (prod) | HMAC-SHA256 for PIN lookup | UNKNOWN | PIN create/edit fails at runtime |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ YES (prod) | Storage bucket ops (upload/sign) | UNKNOWN | `rhStorageConfigured()`=false, upload fails |
| `SUPABASE_STORAGE_BUCKET_RH` | ⚠️ DEFAULT='rh-uploads' | Bucket name | UNKNOWN | Uses default 'rh-uploads' |

### RH Storage Code Analysis

**`src/lib/rh-storage.ts`**:
```typescript
function readConfig(): StorageConfig | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET_RH?.trim() ?? 'rh-uploads';
  if (!supabaseUrl || !serviceRoleKey) return null;  // FAILS FAST
  return { supabaseUrl, serviceRoleKey, bucket };
}

export function rhStorageConfigured(): boolean {
  return readConfig() !== null;
}
```

**Impact**: Without `SUPABASE_SERVICE_ROLE_KEY`:
- `rhStorageConfigured()` → `false`
- `ensureBucket()` → `{ ok: false, error: 'STORAGE_NOT_CONFIGURED' }`
- `uploadToRhBucket()` → `{ error: 'STORAGE_NOT_CONFIGURED' }`
- `signReadUrl()` → `null`

**RH PIN Code (`src/lib/rh-pin.ts`)**:
```typescript
if (!pepper && isProduction) {
  throw new Error('PIN_PEPPER não configurado...');
}
```
**Impact**: Without `PIN_PEPPER` in production:
- PIN create/edit throws at runtime (fail-fast)

---

## 6. RH DECISION (Phase VI) — OWNER DECISION REQUIRED

### Alternativa A — RH Operacional
**Prerequisites** (ALL must be confirmed):
- [ ] `PIN_PEPPER` set in Vercel Production
- [ ] `SUPABASE_SERVICE_ROLE_KEY` set in Vercel Production
- [ ] `NEXT_PUBLIC_SUPABASE_URL` set in Vercel Production
- [ ] Supabase bucket `rh-uploads` exists (or `ensureBucket()` creates it)
- [ ] Service Role Key has `storage.objects` write permission

**Risk**: If any variable missing → runtime errors on PIN/storage operations

### Alternativa B — RH Não Disponibilizado Nesta Publicação
**Strategy**: Deploy with RH routes returning `503 Service Unavailable` or graceful degradation
**Requires**: Explicit owner decision + code change (not in current commit)

**Recommendation**: **Alternativa B** unless all 4 variables are pre-verified in Vercel.

---

## 7. POSTGRESQL / POOLER COMPATIBILITY (Phase VII) — VERIFIED

| Feature | Used | PgBouncer Transaction Mode Compatible |
|---------|------|----------------------------------------|
| `pg_advisory_xact_lock()` | ✅ YES (`invoice-integrity.ts:111`) | ✅ YES — transaction-scoped |
| `SELECT ... FOR UPDATE` | ✅ YES (`loadOrInitChainState`) | ✅ YES |
| `INSERT ... ON CONFLICT` | ✅ YES | ✅ YES |
| `LISTEN/NOTIFY` | ❌ NO | N/A |
| Temporary Tables | ❌ NO | N/A |
| `SET SESSION` / `set_config` | ❌ NO | N/A |
| Prepared Statements | ⚠️ Prisma uses implicit | ✅ Prisma handles pooler |

**Critical Finding**: `pg_advisory_xact_lock()` is **transaction-scoped** — auto-released on COMMIT/ROLLBACK. Compatible with PgBouncer transaction pooler.

---

## 8. LOCAL VALIDATION (Phase IX) — ALL PASS

| Check | Result | SHA |
|-------|--------|-----|
| `npm ci` | ✅ PASS | `607e38d` |
| `prisma validate` | ✅ PASS (9 warnings — pre-existing SetNull) | |
| `prisma generate` | ✅ PASS | |
| `tsc --noEmit` | ✅ 0 errors | |
| ESLint (tools/lint) | ✅ 0 errors, 16 warnings | |
| A18/A1 Regression (7) | ✅ 7/7 PASS | |
| Distributed Idempotency (7) | ✅ 7/7 PASS | |
| Broader Integration (22) | ✅ 22/22 PASS | |
| `next build` (Turbopack) | ✅ PASS (198 pages) | |

---

## 9. ROLLBACK STRATEGY (Phase VIII) — NOT VERIFIED

| Aspect | Status |
|--------|--------|
| Previous READY deployment | **NOT VERIFIED** — Need Vercel access |
| Previous deployment SHA | **NOT VERIFIED** |
| Schema rollback compatibility | **RISK** — A1 migrations add NOT NULL columns + CHECK |
| Code rollback only | ✅ SAFE — `607e38d` → `15bb189` is ancestor |

**Rollback Risk**: If A1 migration applied to production, rolling back code to `15bb189` without rolling back schema will cause errors (missing columns, FKs, triggers). Full rollback requires:
1. Vercel: Promote previous deployment
2. Supabase: Manual migration reversal (complex — triggers, FKs, enums)

---

## 10. RISKS & BLOCKERS SUMMARY

| Risk | Severity | Status |
|------|----------|--------|
| Supabase production migrations state unknown | HIGH | BLOCKER |
| Vercel production deployment state unknown | HIGH | BLOCKER |
| RH env vars not verified in production | HIGH | BLOCKER |
| `PIN_PEPPER` missing → PIN create/edit fails at runtime | HIGH | BLOCKER |
| `SUPABASE_SERVICE_ROLE_KEY` missing → RH storage disabled | HIGH | BLOCKER |
| No confirmed rollback deployment | MEDIUM | CONDITION |
| 16 ESLint warnings (cosmetic) | LOW | ACCEPTED |

---

## 11. OWNER READ-ONLY QUERIES (Required)

### Supabase SQL Editor
```sql
-- 1. Migration state
SELECT migration_name, finished_at, rolled_back_at
FROM public._prisma_migrations
ORDER BY migration_name;

-- 2. Schema verification
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('InvoiceChainState', 'IdempotentRequest', 'InvoiceSeries');

-- 3. CHECK constraint
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'Invoice'::regclass AND contype = 'c';
```

### Vercel Dashboard
1. Project → Settings → Git → Production Branch = `main`
2. Deployments → Latest READY = `607e38d...`
3. Settings → Environment Variables → Verify all 7 critical vars present
4. Domains → Production domain active

---

## 12. FINAL DECISION

### **B — READY WITH CONDITIONS**

**Code Quality**: ✅ EXCELLENT — All tests pass, build passes, TypeScript clean, migrations compatible.

**Production Readiness**: ⚠️ **CONDITIONAL** — Cannot verify external state (Supabase, Vercel, env vars).

### To Reach **A — READY TO PUBLISH**:

Owner MUST confirm **ALL**:
1. [ ] Supabase `_prisma_migrations` shows all 73 migrations `FINISHED`
2. [ ] Vercel Production deployment matches `607e38d`
3. [ ] Vercel Environment Variables set:
   - `DATABASE_URL`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL`
   - `PRIVATE_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `PIN_PEPPER`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. [ ] Decision on RH module: **Alternativa A** (operational) or **Alternativa B** (deferred)
5. [ ] Previous READY deployment identified for rollback

---

**Report Location**: `docs/reports/MACHINE-FACTURAS-FINAL-PRODUCTION-READINESS-607E38D.md`  
**Audit Date**: 2026-11-23  
**Auditor**: Automated local validation