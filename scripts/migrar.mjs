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
  // Una transacción por archivo (igual que lib/migrar.ts): completa o nada.
  const tx = await db.transaction('write');
  try {
    const ya = await tx.execute({ sql: 'SELECT 1 FROM migraciones WHERE nombre = ?', args: [archivo] });
    if (ya.rows.length) { await tx.rollback(); continue; }
    await tx.executeMultiple(readFileSync(`db/migraciones/${archivo}`, 'utf8'));
    await tx.execute({ sql: 'INSERT INTO migraciones (nombre) VALUES (?)', args: [archivo] });
    await tx.commit();
    console.log('aplicada', archivo);
  } catch (e) {
    await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
}
console.log('base al día:', url);
