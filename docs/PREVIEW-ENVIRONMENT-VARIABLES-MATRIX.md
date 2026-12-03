# Machine Facturas — Preview / Production Environment Variables Matrix

**Generated:** 2026-11-23  
**Branch:** `fix/a1-migration-ordering-integrity`  
**Purpose:** Document required environment variables, their purpose, and isolation requirements between Preview and Production environments.

---

## Variable Classification Legend

| Classification | Meaning |
|----------------|---------|
| **BUILD** | Required during build/compile time |
| **RUNTIME** | Required during application execution |
| **OPTIONAL** | Feature works without it (graceful degradation) |
| **PROD-ONLY** | Should only exist in Production, never in Preview |
| **FEATURE-SPECIFIC** | Only needed for specific features |

---

## Complete Variable Matrix

| Variable | Used In Code | Classification | Production | Preview | Isolation Notes |
|----------|--------------|----------------|------------|---------|-----------------|
| `DATABASE_URL` | `prisma/schema.prisma:15`, all Prisma operations | BUILD + RUNTIME | ✅ Set | ⚠️ **Must be separate DB** | Preview MUST use a disposable/staging database. NEVER use production Supabase pooler. |
| `DIRECT_URL` | `prisma/schema.prisma` (migrations), scripts | RUNTIME (migrate) | ✅ Set | ⚠️ **Must be separate DB** | Preview MUST use a disposable/staging database. NEVER use production direct connection. |
| `NEXTAUTH_SECRET` | `src/lib/auth.ts`, NextAuth config | RUNTIME | ✅ Set | ✅ **Must be different** | Generate unique secret for Preview: `openssl rand -base64 32` |
| `NEXTAUTH_URL` | NextAuth config, callbacks | RUNTIME | ✅ Set | ✅ **Must be Preview URL** | Set to Preview deployment URL (e.g., `https://facturacao-angola-git-feat-xxx.vercel.app`) |
| `AUTH_TRUST_HOST` | NextAuth config | RUNTIME | ✅ Set | ✅ Set to `true` | Safe to mirror |
| `PRIVATE_KEY` | JWT signing, `src/lib/auth.ts` | RUNTIME | ✅ Set | ✅ **Must be different** | Generate unique RSA key pair for Preview |
| `PIN_PEPPER` | RH PIN hashing, `src/lib/rh-policy.ts` | RUNTIME | ✅ Set | ✅ **Must be different** | Generate unique 64-char hex for Preview. **Rotating invalidates all RH PINs in that env.** |
| `NEXT_PUBLIC_SUPABASE_URL` | Client-side Supabase, `src/lib/supabase.ts` | BUILD + RUNTIME | ✅ Set | ⚠️ **Must be separate project** | Preview SHOULD use a separate Supabase project. If using same project, RLS must isolate tenants. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Client-side Supabase | BUILD + RUNTIME | ✅ Set | ⚠️ **Must match Preview project** | Must correspond to Preview's Supabase project |
| `SUPABASE_URL` | Server-side Supabase admin, `src/lib/supabase-server.ts` | RUNTIME | ✅ Set | ⚠️ **Must be separate project** | Same as NEXT_PUBLIC_SUPABASE_URL for server use |
| `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Server-side admin ops, Storage, `src/lib/rh-storage.ts` | RUNTIME | ✅ Set | ⚠️ **Must be separate project** | **CRITICAL:** Never use production service_role in Preview. Use Preview project's service_role. |
| `SUPABASE_JWKS_URL` | JWT verification, auth | RUNTIME | ✅ Set | ⚠️ **Must match Preview project** | Derived from Preview Supabase URL: `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json` |
| `SUPABASE_STORAGE_BUCKET_RH` | RH document uploads, `src/lib/rh-storage.ts` | RUNTIME | ✅ Set | ⚠️ **Must be separate bucket** | Preview should use separate bucket (e.g., `rh-uploads-preview`) |
| `SMTP_HOST` | Email sending, `src/lib/email-actions.ts` | RUNTIME | ✅ Set | ⚠️ **Use test/sandbox** | Preview should use sandbox/test SMTP (e.g., Mailtrap, Ethereal) |
| `SMTP_PORT` | Email sending | RUNTIME | ✅ Set | ⚠️ **Use test/sandbox** | Match Preview SMTP provider |
| `SMTP_SECURE` | Email sending | RUNTIME | ✅ Set | ⚠️ **Use test/sandbox** | Match Preview SMTP provider |
| `SMTP_USER` | Email sending | RUNTIME | ✅ Set | ⚠️ **Use test/sandbox** | Preview sandbox credentials |
| `SMTP_PASSWORD` | Email sending | RUNTIME | ✅ Set | ⚠️ **Use test/sandbox** | Preview sandbox credentials |
| `EMAIL_FROM` | Email sending | RUNTIME | ✅ Set | ⚠️ **Use test address** | Preview: `noreply-preview@machinefaturas.shop` or sandbox |
| `EMAIL_FROM_NAME` | Email sending | RUNTIME | ✅ Set | ✅ Can mirror | "Machine Facturas (Preview)" |
| `APP_URL` | App-wide URL generation, `src/lib/admin-planos.ts` | RUNTIME | ✅ Set | ✅ **Must be Preview URL** | Preview deployment URL |
| `GROQ_API_KEY` | RH AI assistant, `src/lib/rh-reports.ts` | RUNTIME (feature) | ✅ Set | ✅ Can share or separate | Optional feature. Can use same key if rate limits allow. |
| `GOOGLE_CLIENT_ID` | Google OAuth, `src/lib/auth.ts` | RUNTIME (feature) | ✅ Set | ⚠️ **Must be separate OAuth app** | Preview needs its own OAuth consent screen with Preview callback URL |
| `GOOGLE_CLIENT_SECRET` | Google OAuth | RUNTIME (feature) | ✅ Set | ⚠️ **Must be separate OAuth app** | Match Preview OAuth app |
| `CRON_SECRET` | Cron job auth, `vercel.json`, `src/app/api/cron/reminders` | RUNTIME | ✅ Set | ✅ **Must be different** | Generate unique secret for Preview |
| `NEXT_PUBLIC_ENABLE_GOOGLE_LOGIN` | Feature flag, `src/app/login/page.tsx` | BUILD + RUNTIME | ✅ Set | ⚠️ **Set to `false` if no Preview OAuth** | Disable in Preview if Google OAuth not configured |

---

## Isolation Rules (MANDATORY)

### 🔴 NEVER Share Between Preview and Production

| Variable | Reason |
|----------|--------|
| `DATABASE_URL` | Data corruption, migration conflicts, tenant leakage |
| `DIRECT_URL` | Schema changes affect production |
| `SUPABASE_SERVICE_ROLE_KEY` | Full admin access to production data/storage |
| `PRIVATE_KEY` | JWT forgery across environments |
| `PIN_PEPPER` | RH PIN validity across environments |
| `SMTP_*` | Production emails sent from Preview tests |
| `GOOGLE_CLIENT_SECRET` | OAuth token leakage |
| `CRON_SECRET` | Cron job authorization confusion |

### 🟡 Safe to Mirror (with caveats)

| Variable | Caveat |
|----------|--------|
| `AUTH_TRUST_HOST` | Safe boolean |
| `EMAIL_FROM_NAME` | Cosmetic only |
| `GROQ_API_KEY` | Rate limits shared; monitor usage |
| `NEXT_PUBLIC_ENABLE_GOOGLE_LOGIN` | Disable in Preview if OAuth not configured |

---

## Preview Setup Checklist

Before enabling a Preview deployment:

- [ ] Provision disposable PostgreSQL database (Supabase staging project or local)
- [ ] Provision separate Supabase project for Preview (or verify RLS isolates tenants)
- [ ] Create `rh-uploads-preview` Storage bucket in Preview Supabase
- [ ] Generate unique `NEXTAUTH_SECRET` (`openssl rand -base64 32`)
- [ ] Generate unique RSA key pair for `PRIVATE_KEY`
- [ ] Generate unique 64-char hex for `PIN_PEPPER`
- [ ] Generate unique `CRON_SECRET`
- [ ] Configure test SMTP sandbox (Mailtrap/Ethereal)
- [ ] Create separate Google OAuth app with Preview callback URL (or disable Google login)
- [ ] Set `NEXTAUTH_URL` and `APP_URL` to Preview deployment URL
- [ ] Set `SUPABASE_JWKS_URL` to Preview project's JWKS endpoint
- [ ] Verify all variables configured in Vercel Dashboard → Settings → Environment Variables → Preview

---

## Verification Commands

```bash
# Verify local npm ci works (already validated)
npm ci

# Verify Prisma
npx prisma validate
npx prisma generate

# Verify TypeScript
npx tsc --noEmit

# Verify ESLint
npm run lint

# Verify build
npm run build

# Verify key unit tests
npm run test -- src/lib/invoice-integrity-core.test.ts
npm run test -- src/lib/outstanding.test.ts
npm run test -- src/lib/report-data.test.ts
```

---

## Current Status (2026-11-23)

| Item | Status |
|------|--------|
| `vercel.json` installCommand | ✅ Set to `npm ci` |
| `package-lock.json` integrity | ✅ Validated, bcryptjs@3.0.2, @types/bcryptjs@2.4.6 |
| `npm ci` | ✅ Success, no EINTEGRITY errors |
| Prisma validate | ✅ Valid (9 pre-existing warnings) |
| Prisma generate | ✅ Success |
| TypeScript | ✅ No errors |
| ESLint | ✅ 0 errors, 16 warnings (pre-existing) |
| Production build | ✅ Success (198 pages, 5.8 min) |
| Unit tests (core) | ✅ Passing |
| Integration tests | ⚠️ Skipped (require DB) |
| Preview env vars configured | ❌ **NOT DONE** - 24 variables missing |
| Production env vars configured | ✅ 25 variables set |

---

## Next Steps for Preview Deployment

1. **Provision Preview infrastructure** (disposable DB, Supabase project, Storage bucket)
2. **Generate all unique secrets** for Preview
3. **Configure 24 Preview environment variables** in Vercel Dashboard
4. **Push branch** to trigger Preview deployment
5. **Verify build succeeds** and runtime functions
6. **Run smoke tests** against Preview URL

---

**⚠️ REMINDER:** This document contains NO secret values. All actual secrets must be configured directly in Vercel Dashboard or secure secret management. Never commit secrets to Git.