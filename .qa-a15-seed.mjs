import { Client } from 'pg';
import bcrypt from 'bcryptjs';
import guard from './scripts/isolation-guard.cjs';

guard.assertPreviewSupabaseIsolation('.qa-a15-seed.mjs');
guard.assertLocalDevelopmentSafety('.qa-a15-seed.mjs');
guard.assertTestEnvironmentSafety('.qa-a15-seed.mjs');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL required');
  process.exit(1);
}
const tenantId = process.argv[2] || 'a15-test-tenant';
const pass = process.env.SEED_PASSWORD;
if (!pass) {
  console.error('SEED_PASSWORD environment variable is required');
  process.exit(1);
}
const hash = await bcrypt.hash(pass, 12);
const c = new Client({ connectionString: url });
await c.connect();
await c.query(
  `INSERT INTO "Tenant" (id, name, plan, status, "createdAt", "defaultCurrency", "documentLanguage", "planExpiry")
   VALUES ($1, $2, 'PRO', 'ACTIVE', NOW(), 'AOA', 'pt-AO',
           (NOW() + INTERVAL '365 days'))
   ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, status = 'ACTIVE'`,
  [tenantId, `A15 Test ${tenantId}`]
);
await c.query(
  `INSERT INTO "Product" (id, "tenantId", name, price, stock, "trackStock", "createdAt")
   VALUES ($1, $2, 'A15 Test Product', 100, 100000, false, NOW())
   ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`,
  [tenantId + '-p', tenantId]
);
await c.query(
  `INSERT INTO "User" (id, email, name, password, "tenantId", status, "emailVerified", "sessionVersion", "platformRole", "tenantRole", "createdAt")
   VALUES (gen_random_uuid()::text, $1, $2, $3, $4, 'ACTIVE', NOW(), 0, 'NONE', 'COMPANY_ADMIN', NOW())
   ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, "tenantId" = EXCLUDED."tenantId", status = 'ACTIVE'`,
  ['a15test@local.test', 'A15 Test User', hash, tenantId]
);
console.log('seeded tenant', tenantId, 'user a15test@local.test');
await c.end();
process.exit(0);
