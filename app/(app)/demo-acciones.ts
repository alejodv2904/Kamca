'use server';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { revalidatePath } from 'next/cache';
import { accesoDirectoActivo } from '@/lib/acceso';
import { auditar, db } from '@/lib/db';
import { permisoEscritura } from '@/lib/usuarios';

// Tablas que la demo modifica. Usuarios y auditoría no se tocan.
const TABLAS = [
  'recepciones', 'analisis_lab', 'balances', 'parametros_compra', 'ofertas',
  'ordenes_compra', 'mulas', 'despachos', 'barcaza_tanques',
];

/** Deja los datos como recién instalados (semilla 002) para empezar una presentación limpia. */
export async function reiniciarDemo(): Promise<{ ok: boolean; error?: string }> {
  if (!accesoDirectoActivo()) return { ok: false, error: 'Solo disponible en modo demostración.' };
  const p = await permisoEscritura('demo_reiniciar');
  if ('error' in p) return { ok: false, error: p.error };

  const semilla = readFileSync(join(process.cwd(), 'db', 'migraciones', '002_semilla.sql'), 'utf8');
  const tx = await db.transaction('write');
  try {
    for (const t of TABLAS) await tx.execute(`DELETE FROM ${t}`);
    // Los números de registro vuelven a empezar en 1.
    await tx.execute({ sql: `DELETE FROM sqlite_sequence WHERE name IN (${TABLAS.map(() => '?').join(',')})`, args: TABLAS });
    await tx.executeMultiple(semilla);
    await tx.commit();
  } catch (e) {
    await tx.rollback().catch(() => {});
    console.error('[kamca] no se pudo reiniciar la demo:', e);
    return { ok: false, error: 'No se pudo reiniciar. Intente de nuevo.' };
  } finally {
    tx.close();
  }
  await auditar(p.usuario.id, 'demo_reiniciada');
  revalidatePath('/', 'layout');
  return { ok: true };
}
