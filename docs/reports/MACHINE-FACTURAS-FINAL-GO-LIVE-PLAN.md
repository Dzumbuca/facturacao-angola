# MACHINE FACTURAS — FINAL GO-LIVE PLAN

**Date:** 2026-11-23  
**Branch:** `fix/a1-migration-ordering-integrity` @ `479ad9a`  
**Local Main:** `e300ca3` (merge: integrate A18/A1 idempotency fix)  
**Origin Main:** `15bb189` (166 commits behind)

---

## 1. GIT STATE & RELEASE INVENTORY

### Branch Status
- **Current HEAD:** `479ad9a` on `fix/a1-migration-ordering-integrity`
- **Local main:** `e300ca3` (includes all A1–A18 merges + fixes)
- **Origin main:** `15bb189` (pre-A1 baseline)
- **Ahead by:** 166 commits on local main vs origin/main

### Commits to be Published (166 on main)
**Key functional merges (most recent first):**
- `e300ca3` — Merge A18/A1 idempotency fix + build stability
- `607e38d` — A18/A1 idempotency fix with distributed validation
- `914e563` — Build reproducibility acceptance
- `8746043` — Clean install + lint stabilization
- `5e602d3` — Complete A1–A18 final integration validation
- `916f526` — Distributed invoice idempotency atomic
- `65c62f8` — Distributed invoice concurrency validation
- `cf7a3e0` — A1 chainSequence backfill base offset fix
- `9d7ae65` — Merge A18 operational evolution
- `6afa4c0` — A17 final closure (SIGKILL crash recovery)
- `65d0c5c` — SIGKILL crash recovery harness
- `abbc4f7` — A16 honest report (NC + crash recovery)
- `caaa3f8` — A15 deterministic audit hash canonicalization
- `7f2917e` — A14 distributed lease emission lock
- `cc236f3` — A13 approval workflow + audit chain verifier
- `22dbb51` — A12 audit log hash chain per tenant
- `fbcedfb` — A11 in-process semaphore for FT issuance
- `be26d04` — A10 exercise apuramento + opening transport
- `e77dbf9` — A9 statements with classification-based equation
- `2a02874` — A8 root-cause: advisory lock removed
- `dcdf180` — A7 resilient FT issue + multi-tenant reconciliation
- `9071c4a` — A6 reconciliation engine + UI + API
- `c3ec896` — A3 general ledger (double-entry) auto-post
- `40a6255` — A2 SupplierInvoice management
- `5ac9774` — A1 NC seal via DRAFT→ISSUED in same transaction
- `e5c6d8b` — A1 create invoice as DRAFT then atomically seal to ISSUED

**Documentation commits:** 40+ docs/ reports (A1–A18 validation, go-live readiness, honest reports)

### Local Changes Preserved (26 modified, 113 untracked)
- RH/Admin UI modifications (not in main)
- QA artifacts, test databases, report documents
- **No destructive operations performed**

### Local Backup & Recovery Status (2026-11-23)
| Metric | Status |
|--------|--------|
| **Valid dumps (pg_restore readable)** | 7 files (4 from 2026-10-27, 3 from 2026-11-23) |
| **Valid backups with SHA-256 + manifest** | 3 files (all from 2026-11-23) |
| **Empty/failed dumps** | 4 files (0 bytes each, from 2026-10-27) |
| **Backup sizes (non-zero)** | 0.36 MB (Nov 23) / 0.44 MB (Oct 27) |
| **Source databases** | Oct 27: `postgres` (Supabase local); Nov 23: `machine_facturas_staging` |
| **Restore Test 1 (Oct 27 backup)** | ✅ PASS — 26 tables, Invoice: 3, Tenant: 12, User: 13, **17 migrations (PRE-A1)** |
| **Restore Test 2 (Nov 23 backup)** | ✅ PASS — 90 tables (incl. RH), Invoice: 0, Tenant: 2, User: 2, 56 migrations |
| **Automated script** | `backup-machine-facturas.ps1` created & tested (v2 with connection string support) |
| **Recovery doc** | `MACHINE-FACTURAS-LOCAL-BACKUP-RECOVERY.md` updated (v2.0) |
| **Prisma validate on restore** | ✅ PASS (both test restores) |

**Backup location:** `C:\Users\Administrador\Desktop\machine-facturas-backups\`

**Critical distinction:** Oct 27 backups are from `postgres` DB (Supabase local, **PRE-A1**, 17 migrations). Nov 23 backups are from `machine_facturas_staging` (**PRE-A1**, 56 migrations, cutoff ~Nov 16). **Neither backup contains A1-A18 migrations.** Production Supabase backup: NOT AVAILABLE — no credentials accessible.

---

## 2. MIGRATIONS INVENTORY (69 Total)

### Core Invoice Integrity (A1/A1B)
| # | Migration | Purpose | Key Operations | Risk |
|---|-----------|---------|----------------|------|
| 1 | `20261117001000_a1_integrity_documental` | Core schema + triggers | InvoiceSeries, InvoiceChainState, IdempotentRequest; CHECK `invoice_issued_requires_chain_sequence`; immutability triggers; composite FKs | **HIGH** — creates triggers, constraints; must run atomically |
| 2 | `20261130000000_a1b_chainsequence_backfill` | Historical backfill | 1-based chainSequence for ISSUED per tenant; continues from max existing; aligns InvoiceChainState | **MEDIUM** — data update only; idempotent |
| 3 | `20261130000001_fix_deferrable_check` | Fix CHECK + trigger | Drops VALID CHECK → recreates NOT VALID → backfill → VALIDATE; fixes trigger to allow `NULL → value` | **HIGH** — alters constraint state; trigger fix critical |

### A2–A18 Migrations (Applied in Order)
| Phase | Migrations | Key Schema Changes |
|-------|------------|-------------------|
| A2 | `20261118000000_a2_supplier_invoice` | SupplierInvoice, payment tracking |
| A3 | `20261119000000_a3_general_ledger` | JournalEntry, double-entry GL, auto-post |
| A4 | `20261120000000_a4_accounting_core` | Exercises, periods, sequential JE numbering |
| A6 | `20261121000000_a6_reconciliation` | Reconciliation engine, CSV import |
| A11 | `20261122000000_a11_je_unique_source`, `20261123000000_a11_customer_indexes` | Unique JE source, customer indexes |
| A12 | `20261124000000_a12_audit_log`, `20261126000000_a12_audit_hash_chain` | AuditEvent, hash chain per tenant |
| A13 | `20261128000000_a13_approval_workflow` | Approval workflow, segregation of duties |
| A14 | `20261129000000_a14_emission_lease_sync` | EmissionLease table, distributed capacity |
| A15–A18 | Included in merges (no separate migration dirs) | Lease fixes, crash recovery, hash chain, concurrency |

### Foundation Migrations (Pre-A1)
- Baseline + invoice discounts, drafts, platform admin, RBAC, email, plans, stock, RH core modules (30 migrations)

### Migration Risks
- **A1 (20261117001000):** Creates triggers, CHECK constraint, composite FKs — must run in single transaction
- **Fix (20261130000001):** Drops/recreates CHECK as NOT VALID — brief window where constraint not enforced
- **All RH migrations:** Add tables, indexes, FKs — no data loss risk
- **Reversibility:** A1/A1B/Fix NOT safely reversible (data backfill, trigger changes); forward-fix only

### Clean Install Validation
- ✅ 69 migrations apply cleanly on disposable PostgreSQL
- ✅ Historical import procedure works (single, batch, multi-tenant, idempotent, crash recovery)
- ✅ Trigger immutability secured, constraint VALIDATED after backfill

---

## 3. ENVIRONMENT VARIABLES

| Variable | Required | Functionality | Environment | Validation |
|----------|----------|---------------|-------------|------------|
| `DATABASE_URL` | **YES** | Primary DB connection (pooler 6543) | All | `psql $DATABASE_URL -c "SELECT 1"` |
| `DIRECT_URL` | **YES** | Migrations, pg_dump (direct 5432) | All | `psql $DIRECT_URL -c "SELECT 1"` |
| `NEXTAUTH_SECRET` | **YES** | Session encryption, JWT signing | All | ≥32 chars random; `openssl rand -base64 32` |
| `NEXTAUTH_URL` | **YES** | OAuth callback, canonical URL | All | Must match deployed URL exactly |
| `AUTH_TRUST_HOST` | **YES** | Host header trust for OAuth | All | `true` for production |
| `PRIVATE_KEY` | **YES** | RSA signing key for invoice hash | All | Valid PKCS#8 PEM; `node -e "require('crypto').createPrivateKey(process.env.PRIVATE_KEY)"` |
| `PIN_PEPPER` | **YES** | HMAC-SHA256 for RH PIN lookup | All | 64-char hex; rotation invalidates all PINs |
| `NEXT_PUBLIC_SUPABASE_URL` | **YES** | Client-side Supabase URL | All | `curl -I $URL/rest/v1/` returns 200 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **YES** | Client anon key | All | Valid JWT; test with Supabase JS client |
| `SUPABASE_URL` | **YES** | Server-side Supabase URL | All | Same as public URL |
| `SUPABASE_SECRET_KEY` | **YES** | Service role key (bypass RLS) | All | Valid JWT with `service_role` claim |
| `SUPABASE_JWKS_URL` | **YES** | JWT verification endpoint | All | `curl $URL` returns JWKS |
| `SUPABASE_STORAGE_BUCKET_RH` | **YES** | RH document storage | RH | Bucket exists; RLS policies applied |
| `SMTP_HOST/PORT/USER/PASS` | **YES** | Email delivery | Prod | `telnet $HOST $PORT`; test send |
| `EMAIL_FROM` | **YES** | From address | All | Validated domain |
| `APP_URL` | **YES** | Canonical app URL | All | Matches `NEXTAUTH_URL` |
| `GROQ_API_KEY` | Optional | RH AI assistant | Dev/Prod | API call test |
| `GOOGLE_CLIENT_ID/SECRET` | Optional | OAuth login | All | OAuth flow test |
| `CRON_SECRET` | Optional | Scheduled jobs auth | Prod | Random secret |

### Supabase/PostgreSQL Compatibility
- **Pooler:** Transaction mode (port 6543) required for serverless
- **Prepared statements:** Disabled in pooler — advisory locks must run in single transaction
- **Roles:** `mf_app_nobypass` (app), `mf_migration` (migrations), `mf_admin_executor` (admin)
- **RLS:** Enabled on `Invoice`, `InvoiceItem`, `Tenant`, RH tables — policies must be applied
- **Storage:** RH bucket with RLS policies for document access
- **Migrations table:** `_prisma_migrations` must match applied migrations (69 entries)

---

## 4. PUBLICATION PLAN

### Pre-Deploy Checklist
1. **Backup & Recovery Verification**
   - Local backup mechanism verified: `machine-facturas-backups/backup-machine-facturas.ps1` (v2)
   - 7 valid dumps readable by pg_restore (3 with full SHA-256+manifest integrity)
   - Restore tested on 2026-11-23: two test restores PASS (Oct 27 and Nov 23 backups)
   - See `MACHINE-FACTURAS-LOCAL-BACKUP-RECOVERY.md` for full procedure
   - Production: `pg_dump --format=custom --no-owner --no-privileges $DIRECT_URL > backup.dump`
   - Test restore on staging: `pg_restore --clean --if-exists --no-owner --dbname=$STAGING_URL backup.dump`
   - Verify row counts on critical tables: `Invoice`, `InvoiceChainState`, `Tenant`, `JournalEntry`

2. **Migration State Confirmation**
   - `SELECT * FROM _prisma_migrations ORDER BY started_at;`
   - Verify 69 entries, all `finished_at` NOT NULL, no `failed` migrations
   - Confirm A1/A1B/Fix applied in order

3. **Code-Schema Compatibility**
   - `npx prisma validate` — schema valid
   - `npx prisma generate` — client generates
   - `npm run build` — 198 pages, TypeScript clean

4. **Environment Variables**
   - All required vars set in Vercel/Supabase dashboard
   - No `.env.local` values in production
   - `PRIVATE_KEY` and `PIN_PEPPER` rotated for production

### Deploy Sequence (Zero-Downtime Target)
| Step | Action | Duration | Rollback Trigger |
|------|--------|----------|------------------|
| 1 | Set Vercel env vars (secrets) | 5 min | Any missing var |
| 2 | Deploy to Vercel preview | 10 min | Build fails |
| 3 | Run migrations on production DB | 5 min | Migration fails → **STOP** |
| 4 | Promote preview to production | 2 min | Smoke tests fail |
| 5 | Verify DNS/SSL | 5 min | Cert issues |
| 6 | Run smoke tests | 10 min | Any critical fail → rollback code |

### Migration Execution (Step 3)
```bash
# On production DB (using DIRECT_URL for migrations)
DATABASE_URL=$DIRECT_URL npx prisma migrate deploy
```
- **Timeout:** 10 min per migration (Prisma default)
- **Monitor:** `pg_stat_activity` for locks
- **If fails:** Do NOT rollback code — forward-fix with new migration

### Smoke Tests (Post-Deploy)
See Section 6 for full list. Critical path:
1. Login → session recovery
2. Company registration → NIF optional
3. Customer CRUD
4. Product CRUD
5. **FT emission → ISSUED in response + DB**
6. **NC emission → original ANULADA**
7. Numbering sequence + hash chain integrity
8. Idempotency key replay
9. Multi-tenant isolation

### Rollback Strategy
| Scenario | Action |
|----------|--------|
| Code deploy fails (pre-migration) | `vercel rollback` — instant |
| Migration fails | **Forward-fix only** — create corrective migration; do NOT revert code (schema drift) |
| Post-deploy critical bug | `vercel rollback` to previous code + assess if migration forward-fix needed |
| Data corruption | Restore from `pg_dump` backup + replay migrations |

**NO DROP TABLE/COLUMN/CONSTRAINT in production.** All fixes via forward migrations.

---

## 5. SMOKE TESTS PÓS-PUBLICAÇÃO

| # | Test | Expected | Critical |
|---|------|----------|----------|
| 1 | Login + session refresh | JWT valid, redirect to dashboard | ✅ |
| 2 | Company registration | Tenant created, plan FREE, NIF optional | ✅ |
| 3 | Customer create/list | CRUD works, NIF validation | ✅ |
| 4 | Product/service create | Stock tracking toggle works | ✅ |
| 5 | **FT emission** | Returns `status: 'ISSUED'`, DB `status='ISSUED'`, `chainSequence` incremented | ✅ |
| 6 | **NC emission** | Original invoice `status='ANULADA'`, NC `status='ISSUED'`, chain continued | ✅ |
| 7 | Numbering sequence | `FT YYYY/NNNN`, `NC YYYY/NNNN`, no gaps per tenant/year | ✅ |
| 8 | Hash chain | `previousHash` links correctly, `hash` valid V2 | ✅ |
| 9 | Idempotency | Same key + payload → same invoice; different payload → 409 | ✅ |
| 10 | Contas a receber/pagar | Aging reports, overdue flags | ⚠️ |
| 11 | Warehouse management | Stock movements, reservations | ⚠️ |
| 12 | RH: employees, shifts, leave | CRUD, calendar integration | ⚠️ |
| 13 | Document upload/access | RH docs, PDF generation | ⚠️ |
| 14 | Multi-tenant isolation | Zero data leakage between tenants | ✅ |
| 15 | Mobile/PWA | Offline bootstrap, install prompt | ⚠️ |

---

## 6. RISKS & BLOCKERS

### Known Risks (Local Validation Complete)
| Risk | Status | Mitigation |
|------|--------|------------|
| Production Supabase state unverified | **External** | Migration order proven on local PG; apply same sequence |
| RH staging seed for `rh-reports` tests | **External** | 8 tests skipped; seed separately post-deploy |
| CI/CD `DATABASE_URL_A*` not configured | **Operational** | Add to GitHub Actions secrets |
| `PRIVATE_KEY`/`PIN_PEPPER` rotation | **Operational** | Generate new for production; document rotation procedure |

### Technical Blockers: **NONE**
- All 69 migrations apply cleanly
- 582/590 tests PASS (8 skipped: external RH seed)
- Build, lint, TypeScript, Prisma validate: PASS
- A1/A1B security gates: PASS (backfill auth, emission blocking, crash recovery)

---

## 7. CLASSIFICATION

### **B — RELEASE READY WITH EXTERNAL CONDITIONS**

**Reasoning:**
- ✅ **Code validated:** 166 commits, 69 migrations, 582 tests PASS
- ✅ **Security gates:** Backfill authorization, emission serialization, crash recovery — all proven
- ✅ **No technical blockers** for safe deployment
- ⚠️ **External conditions pending:**
  1. Production Supabase credentials not verified (migration state, RLS, storage)
  2. Environment variables must be configured in Vercel/Supabase dashboard
  3. RH staging seed required for full test coverage
  4. CI/CD pipeline needs `DATABASE_URL_A*` secrets

**Not A** because infrastructure readiness depends on external configuration not verifiable locally.  
**Not C** because no code/schema defects exist that would prevent safe deployment.

---

## 8. REPORT LOCATION

`docs/reports/MACHINE-FACTURAS-FINAL-GO-LIVE-PLAN.md`

---

## 9. COMMIT

**No commit created** — preparation complete on existing branch state. All validation performed on `479ad9a` with local changes preserved.