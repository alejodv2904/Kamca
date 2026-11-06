'use server';

import { revalidatePath } from 'next/cache';
import { auditar, ejecutar } from '@/lib/db';
import { exigirEscritura } from '@/lib/usuarios';

/** Marca el despacho como «documentos generados» (guía, remisión y factura en borrador). */
export async function generarDocumentos(id: number): Promise<{ ok: boolean; error?: string }> {
  const u = await exigirEscritura('despacho');
  const r = await ejecutar('UPDATE despachos SET documentos_generados = 1, usuario = ? WHERE id = ?', [u.id, Number(id)]);
  if (!r.filasAfectadas) return { ok: false, error: 'El despacho no existe.' };
  await auditar(u.id, 'despacho_documentos', `despacho ${id}`);
  revalidatePath('/despacho');
  revalidatePath('/documentos');
  return { ok: true };
}
