'use server';

import { revalidatePath } from 'next/cache';
import { auditar, ejecutar } from '@/lib/db';
import { permisoEscritura } from '@/lib/usuarios';

export async function guardarApiTanque(t: string, api: number): Promise<{ ok: boolean; error?: string }> {
  const p = await permisoEscritura('barcaza');
  if ('error' in p) return { ok: false, error: p.error };
  const u = p.usuario;
  if (!Number.isFinite(api) || api < 5 || api > 40) return { ok: false, error: 'API fuera de rango para IFO 380 (5 a 40).' };
  const r = await ejecutar("UPDATE barcaza_tanques SET api = ?, actualizado = datetime('now') WHERE t = ?", [api, String(t)]);
  if (!r.filasAfectadas) return { ok: false, error: 'El tanque no existe.' };
  await auditar(u.id, 'barcaza_api', `${t}: API ${api}`);
  revalidatePath('/barcaza');
  revalidatePath('/tablero');
  return { ok: true };
}
