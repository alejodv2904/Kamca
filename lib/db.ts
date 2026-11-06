import 'server-only';
import { createClient, type Client, type InArgs } from '@libsql/client';

// Base de datos de KAMCA. Por defecto un archivo local (data/kamca.sqlite);
// con KAMCA_DB_URL (+ KAMCA_DB_TOKEN) apunta a Turso. Variables propias: no
// reutilizan las de Control Urbano a propósito, para no tocar esa base.
const url = process.env.KAMCA_DB_URL?.trim() || 'file:data/kamca.sqlite';
const authToken = process.env.KAMCA_DB_TOKEN?.trim();

const cache = globalThis as unknown as { __kamcaDb?: Client };
export const db: Client = (cache.__kamcaDb ??= createClient({ url, authToken }));

/** Filas como objetos planos (React no deja pasar las filas de libSQL a un componente de cliente). */
export async function consultar<T>(sql: string, args: InArgs = []): Promise<T[]> {
  const { columns, rows } = await db.execute({ sql, args });
  return rows.map((fila) => {
    const plano: Record<string, unknown> = {};
    for (const c of columns) plano[c] = fila[c];
    return plano as T;
  });
}

export async function consultarUna<T>(sql: string, args: InArgs = []): Promise<T | null> {
  return (await consultar<T>(sql, args))[0] ?? null;
}

export async function ejecutar(sql: string, args: InArgs = []) {
  const r = await db.execute({ sql, args });
  return { filasAfectadas: r.rowsAffected, idInsertado: r.lastInsertRowid ?? null };
}

export async function auditar(usuario: string | null, accion: string, detalle?: string) {
  await ejecutar('INSERT INTO auditoria (usuario, accion, detalle) VALUES (?,?,?)', [usuario, accion, detalle ?? null]);
}
