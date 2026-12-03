# MACHINE-FACTURAS-A18-EMISSION-ARCHITECTURE-MAP

## A. Git
- Branch: fix/a18-a1-integrity-and-concurrency
- HEAD: cf7a3e0b14812ade083f8e39016afe2dd95b9735
- main/origin/main: NOT MODIFIED

## B. Authentication
- Library: NextAuth (auth.ts L11)
- Session strategy: JWT (L22)
- Credentials provider (L34), authorize (L40)
- RLS adapter: auth-prisma-adapter.ts
- Proxy: src/proxy.ts L12
- Route: src/app/api/auth/[...nextauth]/route.ts
- User model: prisma/schema.prisma L1607 (tenantId, tenantRole, platformRole)

## C. Multi-tenancy
- Tenant model: schema L47
- Resolution: runWithTenant (tenant-db.ts L44), applyRlsContext L25
- Isolation: RLS app.tenant_id
- Tenant access: tenant-api-access.ts getTenantWriteAccess

## D. Emission
- HTTP: src/app/api/invoices/drafts/[id]/issue/route.ts L9 POST
- Service: src/lib/invoice-draft-service.ts L74 issueInvoiceDraft; invoice-service.ts L24 issueInvoice, L53 issueInvoiceOnce
- Integrity: invoice-integrity.ts L51 lockIntegrityChain, L60 reserveInvoiceNumber, L75 loadOrInitChainState, L93 checkIdempotency, L108 persistIdempotency
- Lease: emission-lease.ts L58 acquireEmissionLease, L92 releaseEmissionLease, L101 withEmissionLease
- Chain: InvoiceChainState model; chainSequence at invoice-service L182

## E. Idempotency
- IdempotentRequest model (schema L166-177)
- checkIdempotency / persistIdempotency (invoice-integrity.ts)

## F. Concurrency
- withEmissionLease (emission-lease.ts L101)
- SELECT FOR UPDATE via lockIntegrityChain
- RLS tx via runWithTenant

## G. Existing Tests
- invoice-emission.integration.test.ts, invoice-concurrency.integration.test.ts
- a8-multi-tenant-100ft-concurrency.integration.test.ts
- a16/a17 integration tests
- E2E: tests/e2e/wms/http-auth.test.ts, auth-harness.test.ts
- Helpers: tests/e2e/wms/http-auth-harness.ts

## H. Environment
- PostgreSQL disposable, roles bootstrap, migrations via prisma migrate deploy

## I. Harness Architecture
- Reuse invoice-emission.integration.test.ts patterns
- Use runWithTenant for tenant context
- Use withEmissionLease for coordination
- Verify via direct SQL queries

## J. Commands
- npx prisma migrate deploy (with DATABASE_URL)
- npm test (jest/vitest)

## K. Blockers
- HTTP auth requires session cookies (NextAuth)
- Service-level testing preferred for concurrency

## L. Conclusion
- Architecture mapped. Ready for harness implementation using existing test infrastructure.
- No shared environments modified.
