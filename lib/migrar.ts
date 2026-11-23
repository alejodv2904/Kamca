import { createClient } from '@libsql/client';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

/** Aplica db/migraciones/*.sql en orden; recuerda cuáles ya corrieron (idempotente).
 *  Misma lógica que scripts/migrar.mjs, pero la llama el servidor al arrancar. */
export async function migrarBase() {
  const url = process.env.KAMCA_DB_URL?.trim() || 'file:data/kamca.sqlite';
  if (url.startsWith('file:')) mkdirSync('data', { recursive: true });
  const db = createClient({ url, authToken: process.env.KAMCA_DB_TOKEN?.trim() });
  try {
    await db.execute("CREATE TABLE IF NOT EXISTS migraciones (nombre TEXT PRIMARY KEY, aplicada TEXT NOT NULL DEFAULT (datetime('now')))");
    const hechas = new Set((await db.execute('SELECT nombre FROM migraciones')).rows.map((r) => r.nombre));
    const dir = join(process.cwd(), 'db', 'migraciones');
    for (const archivo of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
      if (hechas.has(archivo)) continue;
      await db.executeMultiple(readFileSync(join(dir, archivo), 'utf8'));
      await db.execute({ sql: 'INSERT INTO migraciones (nombre) VALUES (?)', args: [archivo] });
      console.log('[kamca] migración aplicada:', archivo);
    }
  } finally {
    db.close();
  }
}
