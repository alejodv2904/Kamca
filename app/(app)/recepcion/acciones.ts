'use server';

import { revalidatePath } from 'next/cache';
import { SELLOS_ORIGEN, conciliar, fmt, fmtS } from '@/lib/calculos';
import { auditar, consultarUna, db } from '@/lib/db';
import { permisoEscritura } from '@/lib/usuarios';

export type DatosRecepcion = {
  llegada: string | null;
  docs: boolean[];
  sellos: string[];
  lleno: number; tara: number; galones: number; api: number; tolerancia: number;
  cumpleSpec: boolean;
  /** Viaje de la cadena (KAM-13). Con viaje, sellos esperados, placa y tanque salen del servidor. */
  viaje?: number | null;
};

/**
 * Cierra una recepción. Lo que manda el navegador son las lecturas (pesos,
 * galones, API, sellos); todo lo derivado —neto, masa esperada, diferencia,
 * si concilia, si los sellos coinciden— se calcula aquí, no se confía en el cliente.
 */
export async function cerrarRecepcion(d: DatosRecepcion): Promise<{ ok: boolean; error?: string; resumen?: string }> {
  const p = await permisoEscritura('recepcion');
  if ('error' in p) return { ok: false, error: p.error };
  const u = p.usuario;
  const nums = [d.lleno, d.tara, d.galones, d.api, d.tolerancia];
  if (!nums.every((n) => typeof n === 'number' && Number.isFinite(n))) return { ok: false, error: 'Complete pesos, galones, API y tolerancia.' };
  if (d.lleno <= d.tara || d.tara < 0) return { ok: false, error: 'El peso lleno debe ser mayor que la tara.' };
  if (d.galones <= 0 || d.api <= 0 || d.api > 100 || d.tolerancia < 0) return { ok: false, error: 'Revise galones, API y tolerancia.' };

  // Con viaje: sellos del tiquete de ese viaje y tanque según el laboratorio. Sin viaje (demostración):
  // los sellos de ejemplo y la decisión manual de especificación; no entra al inventario.
  let viaje: { id: number; placa: string; sellos: string[] } | null = null;
  let lab: { id: number; conforme: number; destino: string } | null = null;
  if (d.viaje != null) {
    const v = Number.isInteger(d.viaje)
      ? await consultarUna<{ placa: string; estado: string; sellos: string }>('SELECT placa, estado, sellos FROM viajes WHERE id = ?', [d.viaje]) : null;
    if (!v) return { ok: false, error: 'El viaje no existe.' };
    if (v.estado === 'en_ruta') return { ok: false, error: 'Portería no ha registrado la llegada de esta mula.' };
    if (v.estado === 'recibido') return { ok: false, error: 'Este viaje ya tiene su recepción.' };
    viaje = { id: d.viaje!, placa: v.placa, sellos: JSON.parse(v.sellos) };
    lab = await consultarUna<{ id: number; conforme: number; destino: string }>(
      `SELECT id, conforme, destino FROM muestras_lab WHERE viaje = ? AND estado = 'terminada' ORDER BY analizada DESC, id DESC LIMIT 1`, [viaje.id]);
  }
  const esperados = viaje ? viaje.sellos : SELLOS_ORIGEN;
  const sellos = esperados.map((_, i) => String(d.sellos?.[i] ?? '').trim());
  const sellosOk = esperados.length > 0 && esperados.every((s, i) => sellos[i] === s);
  const docsOk = Array.isArray(d.docs) && d.docs.length === 4 && d.docs.every(Boolean);
  const neto = d.lleno - d.tara;
  const c = conciliar(neto, d.galones, d.api, d.tolerancia);
  if (!c.valido) return { ok: false, error: 'No se pudo conciliar con esos datos.' };

  const cumple = viaje ? !!lab?.conforme : !!d.cumpleSpec;
  const tx = await db.transaction('write');
  let id: number;
  try {
    const r = await tx.execute({
      sql: `INSERT INTO recepciones (llegada, docs_ok, sellos, sellos_ok, lleno_kg, tara_kg, neto_kg, galones, api, tolerancia,
              cumple_spec, esperado_kg, dif_pct, concilia_ok, usuario, viaje, placa, tanque, muestra)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [d.llegada || null, +docsOk, JSON.stringify(sellos), +sellosOk, d.lleno, d.tara, neto, d.galones, d.api, d.tolerancia,
        +cumple, c.esp, c.dif, +c.dentro, u.id, viaje?.id ?? null, viaje?.placa ?? null, lab?.destino ?? null, lab?.id ?? null],
    });
    id = Number(r.lastInsertRowid);
    if (viaje) {
      // El estado se vuelve a exigir: si otra persona cerró este viaje entre tanto, no se duplica.
      const v = await tx.execute({ sql: `UPDATE viajes SET estado = 'recibido' WHERE id = ? AND estado = 'en_planta'`, args: [viaje.id] });
      if (v.rowsAffected !== 1) { await tx.rollback(); return { ok: false, error: 'Este viaje ya tiene su recepción.' }; }
      await tx.execute({ sql: 'UPDATE muestras_lab SET recepcion = ? WHERE viaje = ? AND recepcion IS NULL', args: [id, viaje.id] });
    }
    await tx.commit();
  } catch (e) {
    await tx.rollback().catch(() => {});
    if (String(e).includes('UNIQUE')) return { ok: false, error: 'Este viaje ya tiene su recepción.' };
    throw e;
  } finally {
    tx.close();
  }
  await auditar(u.id, 'recepcion', `#${id}${viaje ? ` viaje #${viaje.id} ${viaje.placa}` : ''}: neto ${neto} kg, dif ${c.dif.toFixed(2)} %${viaje ? ` → ${lab ? 'TK ' + lab.destino : 'pendiente de laboratorio'}` : ''}`);
  revalidatePath('/recepcion');
  revalidatePath('/transporte');
  revalidatePath('/inventario');
  revalidatePath('/produccion');
  const destino = !viaje ? '' : lab ? ` · va al tanque ${lab.destino}${lab.conforme ? '' : ' (reproceso)'}` : ' · tanque pendiente del laboratorio';
  return {
    ok: true,
    resumen: `Recepción ${id} registrada · diferencia ${fmtS(c.dif, 2)} % ${c.dentro ? 'dentro' : 'FUERA'} de ±${fmt(d.tolerancia, 2)} %${destino}`,
  };
}
