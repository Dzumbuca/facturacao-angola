import { Client } from 'pg';

const connectionString = process.env.PREVIEW_DATABASE_URL;
if (!connectionString) {
  console.error('PREVIEW_DATABASE_URL não está definida.');
  process.exit(1);
}

const client = new Client({ connectionString });
await client.connect();
const res = await client.query('SELECT id, "sessionVersion" FROM "User" WHERE email = $1', ['test-preview-95961fb4@machinefaturas.test']);
console.log('User:', JSON.stringify(res.rows, null, 2));
await client.end();