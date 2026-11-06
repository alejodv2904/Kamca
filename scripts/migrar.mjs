// Aplica db/migraciones/*.sql en orden. Idempotente: recuerda cuáles ya corrieron.
import { createClient } from '@libsql/client';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';

const url = process.env.KAMCA_DB_URL?.trim() || 'file:data/kamca.sqlite';
if (url.startsWith('file:')) mkdirSync('data', { recursive: true });
const db = createClient({ url, authToken: process.env.KAMCA_DB_TOKEN?.trim() });

await db.execute("CREATE TABLE IF NOT EXISTS migraciones (nombre TEXT PRIMARY KEY, aplicada TEXT NOT NULL DEFAULT (datetime('now')))");
const hechas = new Set((await db.execute('SELECT nombre FROM migraciones')).rows.map((r) => r.nombre));

for (const archivo of readdirSync('db/migraciones').filter((f) => f.endsWith('.sql')).sort()) {
  if (hechas.has(archivo)) continue;
  await db.executeMultiple(readFileSync(`db/migraciones/${archivo}`, 'utf8'));
  await db.execute({ sql: 'INSERT INTO migraciones (nombre) VALUES (?)', args: [archivo] });
  console.log('aplicada', archivo);
}
console.log('base al día:', url);
