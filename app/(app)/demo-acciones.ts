'use server';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { revalidatePath } from 'next/cache';
import { accesoDirectoActivo } from '@/lib/acceso';
import { auditar, db } from '@/lib/db';
import { permisoEscritura } from '@/lib/usuarios';

// Tablas que la demo modifica. Usuarios y auditoría no se tocan.
const TABLAS = [
  // En orden: primero las tablas que apuntan a otras.
  'reprocesos', 'muestras_lab', 'recepciones', 'novedades_viaje', 'viajes', 'analisis_lab', 'balances', 'parametros_compra', 'ofertas',
  'ordenes_compra', 'mulas', 'despachos', 'barcaza_tanques', 'mediciones_tanque',
];

const SEMILLAS = ['002_semilla.sql', '005_despacho_semilla.sql', '009_mediciones_semilla.sql'];

/** Deja los datos como recién instalados (semillas 002, 005 y 009) para empezar una presentación limpia. */
export async function reiniciarDemo(): Promise<{ ok: boolean; error?: string }> {
  if (!accesoDirectoActivo()) return { ok: false, error: 'Solo disponible en modo demostración.' };
  const p = await permisoEscritura('demo_reiniciar');
  if ('error' in p) return { ok: false, error: p.error };

  // 002 crea las filas de ejemplo; 005 completa el despacho del 30/09; 009 trae las mediciones del Excel del 09-DIC.
  const semilla = SEMILLAS.map((f) => readFileSync(join(process.cwd(), 'db', 'migraciones', f), 'utf8')).join('\n');
  const tx = await db.transaction('write');
  try {
    // recepciones ↔ muestras_lab se apuntan entre sí: las llaves se revisan al cerrar, con todo ya borrado.
    await tx.execute('PRAGMA defer_foreign_keys = ON');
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
