import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { urlBase } from './dburl';

/** Aplica db/migraciones/*.sql en orden; recuerda cuáles ya corrieron (idempotente).
 *  Misma lógica que scripts/migrar.mjs, pero la llama el servidor al arrancar. */
export async function migrarBase() {
  const url = urlBase();
  if (url === 'file:data/kamca.sqlite') mkdirSync('data', { recursive: true });
  const db = createClient({ url, authToken: process.env.KAMCA_DB_TOKEN?.trim() });
  try {
    await db.execute("CREATE TABLE IF NOT EXISTS migraciones (nombre TEXT PRIMARY KEY, aplicada TEXT NOT NULL DEFAULT (datetime('now')))");
    const hechas = new Set((await db.execute('SELECT nombre FROM migraciones')).rows.map((r) => r.nombre));
    const dir = join(process.cwd(), 'db', 'migraciones');
    for (const archivo of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
      if (hechas.has(archivo)) continue;
      if (await aplicar(db, archivo, readFileSync(join(dir, archivo), 'utf8'))) console.log('[kamca] migración aplicada:', archivo);
    }
  } finally {
    db.close();
  }
}

/** Aplica una migración en una sola transacción: o queda completa o no queda nada.
 *  Si dos instancias arrancan a la vez, la segunda ve dentro de la transacción que
 *  la primera ya la aplicó y no hace nada. Devuelve si la aplicó esta llamada. */
export async function aplicar(db: Client, archivo: string, sql: string): Promise<boolean> {
  const tx = await db.transaction('write');
  try {
    const ya = await tx.execute({ sql: 'SELECT 1 FROM migraciones WHERE nombre = ?', args: [archivo] });
    if (ya.rows.length) { await tx.rollback(); return false; }
    await tx.executeMultiple(sql);
    await tx.execute({ sql: 'INSERT INTO migraciones (nombre) VALUES (?)', args: [archivo] });
    await tx.commit();
    return true;
  } catch (e) {
    await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
}
