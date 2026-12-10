'use server';

import { revalidatePath } from 'next/cache';
import { auditar, consultarUna, ejecutar } from '@/lib/db';
import type { Accion } from '@/lib/roles';
import { permisoEscritura } from '@/lib/usuarios';

// Cada salto de estado de una orden de compra exige su propio permiso:
// quien la envía a aprobación no es quien la aprueba.
const SALTOS: Record<number, { hacia: number; accion: Accion; nombre: string }> = {
  0: { hacia: 1, accion: 'oc_enviar', nombre: 'enviada a aprobación' },
  1: { hacia: 2, accion: 'oc_aprobar', nombre: 'aprobada' },
  2: { hacia: 3, accion: 'oc_programar', nombre: 'transporte programado' },
};

export async function avanzarOrden(id: string): Promise<{ ok: boolean; error?: string }> {
  const oc = await consultarUna<{ estado: number }>('SELECT estado FROM ordenes_compra WHERE id = ?', [id]);
  if (!oc) return { ok: false, error: 'La orden no existe.' };
  const salto = SALTOS[oc.estado];
  if (!salto) return { ok: false, error: 'La orden ya está en su último estado.' };

  const p = await permisoEscritura(salto.accion);
  if ('error' in p) return { ok: false, error: p.error };
  const u = p.usuario;
  // El estado se vuelve a exigir en el UPDATE: si otra persona la movió entre tanto, no se pisa.
  const r = await ejecutar(
    `UPDATE ordenes_compra SET estado = ?, actualizado_por = ?, actualizado = datetime('now') WHERE id = ? AND estado = ?`,
    [salto.hacia, u.id, id, oc.estado]
  );
  if (!r.filasAfectadas) return { ok: false, error: 'La orden cambió mientras tanto. Recargue.' };
  await auditar(u.id, salto.accion, `${id}: ${salto.nombre}`);
  revalidatePath('/compras');
  return { ok: true };
}
