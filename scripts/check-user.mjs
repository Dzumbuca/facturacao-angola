import { Client } from 'pg';

const connectionString = process.env.PREVIEW_DATABASE_URL;

if (!connectionString) {
  throw new Error('Variável de ambiente PREVIEW_DATABASE_URL não definida.');
}

const client = new Client({ connectionString });

await client.connect();
const res = await client.query('SELECT id, "sessionVersion" FROM "User" WHERE email = $1', ['test-preview-95961fb4@machinefaturas.test']);
console.log('User:', JSON.stringify(res.rows, null, 2));
await client.end();