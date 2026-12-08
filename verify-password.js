const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const TEST_PASSWORD = process.env.TEST_PASSWORD;
const TEST_PASSWORD2 = process.env.TEST_PASSWORD2;

if (!TEST_PASSWORD || !TEST_PASSWORD2) {
  console.error('TEST_PASSWORD and TEST_PASSWORD2 environment variables are required');
  process.exit(1);
}

(async () => {
  const pool = new Pool({ host: '127.0.0.1', port: 5432, user: 'postgres', database: 'machine_facturas_staging' });
  try {
    const res = await pool.query('SELECT id, name, email, password, status, "tenantId" FROM "User" WHERE email = $1', ['e2e-test@machinefacturas.test']);
    const user = res.rows[0];
    if (!user) {
      console.log('User not found');
      return;
    }
    console.log('User found:', { id: user.id, name: user.name, email: user.email, status: user.status, tenantId: user.tenantId });
    console.log('Password hash:', user.password ? user.password.substring(0, 30) + '...' : 'null');

    const isValid = await bcrypt.compare(TEST_PASSWORD, user.password);
    console.log('Password valid:', isValid);

    const isValid2 = await bcrypt.compare(TEST_PASSWORD2, user.password);
    console.log('Password2 valid:', isValid2);
  } catch (err) {
    console.error('ERR:', err.message);
  } finally {
    await pool.end();
  }
})();
