'use server';

import { revalidatePath } from 'next/cache';
import { auditar, consultarUna, ejecutar } from '@/lib/db';
import { despachoPorId } from '@/lib/datos';
import { CAMPOS, criticas, limpiarDespacho, revisar, type DatosDespacho } from '@/lib/despacho';
import { permisoEscritura } from '@/lib/usuarios';

type Resultado = { ok: boolean; error?: string; id?: number };

// Columnas que escribe el formulario (además de las calculadas).
const COLUMNAS = [...CAMPOS.map((c) => c.k), 'kg_netos', 'checklist_ok', 'tolerancia', 'producto_plantilla', 'remision_escrita'];

function refrescar() {
  revalidatePath('/despacho', 'layout');
  revalidatePath('/documentos');
  revalidatePath('/tablero');
}

/** Registra un despacho nuevo. Lo derivado (neto, alertas) lo calcula el servidor. */
export async function crearDespacho(d: DatosDespacho): Promise<Resultado> {
  const p = await permisoEscritura('despacho');
  if ('error' in p) return { ok: false, error: p.error };
  const l = limpiarDespacho(d);
  if (!l.ok) return { ok: false, error: l.error };
  const r = await ejecutar(
    `INSERT INTO despachos (${COLUMNAS.join(', ')}, real, usuario) VALUES (${COLUMNAS.map(() => '?').join(', ')}, 0, ?)`,
    [...COLUMNAS.map((k) => l.v[k] ?? null), p.usuario.id]
  );
  const id = Number(r.idInsertado);
  await auditar(p.usuario.id, 'despacho_nuevo', `despacho ${id}: remisión ${l.v.remision}, ${l.v.cliente}`);
  refrescar();
  return { ok: true, id };
}

/** Corrige un despacho. Si ya tenía documentos, vuelven a borrador: hay que generarlos de nuevo. */
export async function actualizarDespacho(id: number, d: DatosDespacho): Promise<Resultado> {
  const p = await permisoEscritura('despacho');
  if ('error' in p) return { ok: false, error: p.error };
  const l = limpiarDespacho(d);
  if (!l.ok) return { ok: false, error: l.error };
  const r = await ejecutar(
    `UPDATE despachos SET ${COLUMNAS.map((k) => `${k} = ?`).join(', ')}, documentos_generados = 0, documentos_hora = NULL, usuario = ?
     WHERE id = ?`,
    [...COLUMNAS.map((k) => l.v[k] ?? null), p.usuario.id, Number(id)]
  );
  if (!r.filasAfectadas) return { ok: false, error: 'El despacho no existe.' };
  await auditar(p.usuario.id, 'despacho_corregido', `despacho ${id}`);
  refrescar();
  return { ok: true, id: Number(id) };
}

/** Emite guía, remisión y certificado. Se niega mientras haya alertas críticas. */
export async function generarDocumentos(id: number): Promise<Resultado> {
  const p = await permisoEscritura('despacho');
  if ('error' in p) return { ok: false, error: p.error };
  const d = await despachoPorId(Number(id));
  if (!d) return { ok: false, error: 'El despacho no existe.' };
  const otra = await consultarUna('SELECT 1 FROM despachos WHERE remision = ? AND id <> ?', [d.remision, d.id]);
  const bloquean = criticas(revisar(d, { remisionRepetida: !!otra }));
  if (bloquean.length) {
    return { ok: false, error: `No se pueden emitir: ${bloquean.length} alerta${bloquean.length > 1 ? 's' : ''} por resolver.` };
  }
  await ejecutar("UPDATE despachos SET documentos_generados = 1, documentos_hora = datetime('now'), usuario = ? WHERE id = ?", [p.usuario.id, d.id]);
  await auditar(p.usuario.id, 'despacho_documentos', `despacho ${d.id}: remisión ${d.remision}`);
  refrescar();
  return { ok: true, id: d.id };
}
