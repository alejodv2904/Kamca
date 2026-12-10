'use server';

import { revalidatePath } from 'next/cache';
import { num } from '@/lib/calculos';
import { auditar, consultarUna, db, ejecutar } from '@/lib/db';
import { CRITERIOS_LAB, evaluarMuestra, TIPOS_MUESTRA, type TipoMuestra } from '@/lib/laboratorio';
import { permisoEscritura } from '@/lib/usuarios';

const PRODUCTOS = ['Diluyente liviano', 'IFO 380', 'Crudo'];

export async function guardarAnalisis(d: {
  producto: string; color: string; api: number; tempF: number; apiMin: number; apiMax: number;
}): Promise<{ ok: boolean; error?: string }> {
  const p = await permisoEscritura('laboratorio');
  if ('error' in p) return { ok: false, error: p.error };
  const u = p.usuario;
  const color = String(d.color ?? '').trim().slice(0, 60);
  if (!PRODUCTOS.includes(d.producto) || !color) return { ok: false, error: 'Producto o color inválido.' };
  if (![d.api, d.tempF, d.apiMin, d.apiMax].every(Number.isFinite) || d.api <= 0 || d.api > 100 || d.apiMin > d.apiMax) {
    return { ok: false, error: 'Revise el API, la temperatura y el rango aceptado.' };
  }
  // «Conforme» lo decide el servidor, no el navegador.
  const conforme = d.api >= d.apiMin && d.api <= d.apiMax;
  await ejecutar(
    'INSERT INTO analisis_lab (producto, color, api, temp_f, api_min, api_max, conforme, usuario) VALUES (?,?,?,?,?,?,?,?)',
    [d.producto, color, d.api, d.tempF, d.apiMin, d.apiMax, +conforme, u.id]
  );
  await auditar(u.id, 'analisis_lab', `${d.producto} API ${d.api} → ${conforme ? 'conforme' : 'no conforme'}`);
  revalidatePath('/laboratorio');
  return { ok: true };
}

// ---------- crudo: flash point, agua y densidad (KAM-12) ----------
// Flujo: tomarMuestra (queda «en análisis», el lote tarda 1 a 2 días) → registrarResultado
// (el servidor decide conformidad y destino 101/102 y, si no cumple, abre un reproceso) →
// cerrarReproceso (con una muestra posterior conforme o con una nota).

type Resultado<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const aNumero = (v: unknown) => (typeof v === 'number' ? v : num(v));
const texto = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

export async function tomarMuestra(d: {
  origen: 'carrotanque' | 'tanque'; viaje?: number; placa?: string; recepcion?: number; tanque?: string; tipoMuestra?: TipoMuestra; nota?: string;
}): Promise<Resultado<{ id: number }>> {
  const p = await permisoEscritura('laboratorio');
  if ('error' in p) return { ok: false, error: p.error };
  const tipo = d.tipoMuestra ?? 'compuesta';
  if (!TIPOS_MUESTRA.includes(tipo)) return { ok: false, error: 'Tipo de muestra inválido.' };
  let placa: string | null = null, recepcion: number | null = null, tanque: string | null = null, viaje: number | null = null;
  if (d.origen === 'carrotanque' && d.viaje != null) {
    // Muestra de una mula de la cadena (KAM-13): placa y recepción salen del viaje.
    const v = Number.isInteger(d.viaje)
      ? await consultarUna<{ placa: string; estado: string }>('SELECT placa, estado FROM viajes WHERE id = ?', [d.viaje]) : null;
    if (!v) return { ok: false, error: 'El viaje no existe.' };
    if (v.estado === 'en_ruta') return { ok: false, error: 'La mula todavía no ha llegado (portería no registró la llegada).' };
    viaje = d.viaje!;
    placa = v.placa;
    recepcion = (await consultarUna<{ id: number }>('SELECT id FROM recepciones WHERE viaje = ?', [viaje]))?.id ?? null;
  } else if (d.origen === 'carrotanque') {
    placa = texto(d.placa, 10).toUpperCase().replace(/[\s-]/g, '') || null;
    if (placa && !/^[A-Z0-9]{5,7}$/.test(placa)) return { ok: false, error: 'Placa inválida (ej. QOO869).' };
    if (d.recepcion != null) {
      if (!Number.isInteger(d.recepcion) || !(await consultarUna('SELECT 1 FROM recepciones WHERE id = ?', [d.recepcion]))) {
        return { ok: false, error: 'La recepción no existe.' };
      }
      recepcion = d.recepcion;
    }
    if (!placa && recepcion == null) return { ok: false, error: 'Indique la placa de la mula o la recepción.' };
  } else if (d.origen === 'tanque') {
    tanque = texto(d.tanque, 10);
    if (!(await consultarUna('SELECT 1 FROM tanques WHERE id = ?', [tanque]))) return { ok: false, error: 'Tanque desconocido.' };
  } else return { ok: false, error: 'Origen inválido (carrotanque o tanque).' };

  const g = await ejecutar(
    'INSERT INTO muestras_lab (origen, viaje, recepcion, placa, tanque, tipo_muestra, nota, tomada_por) VALUES (?,?,?,?,?,?,?,?)',
    [d.origen, viaje, recepcion, placa, tanque, tipo, texto(d.nota, 300) || null, p.usuario.id]
  );
  const id = Number(g.idInsertado);
  await auditar(p.usuario.id, 'muestra_tomada', `#${id} ${d.origen} ${placa ?? tanque ?? 'recepción ' + recepcion} (${tipo})`);
  revalidatePath('/laboratorio');
  return { ok: true, id };
}

export async function registrarResultado(d: {
  muestra: number; flashC: number | string; aguaPct: number | string; densidad15: number | string;
}): Promise<Resultado<{ conforme: boolean; destino: string; motivos: string[]; reproceso: number | null }>> {
  const p = await permisoEscritura('laboratorio');
  if ('error' in p) return { ok: false, error: p.error };
  if (!Number.isInteger(d.muestra)) return { ok: false, error: 'Muestra inválida.' };
  const r = { flashC: aNumero(d.flashC), aguaPct: aNumero(d.aguaPct), densidad15: aNumero(d.densidad15) };
  const ev = evaluarMuestra(r, CRITERIOS_LAB);
  if (!ev.ok) return ev;
  const motivo = ev.motivos.join('; ') || null;

  const tx = await db.transaction('write');
  let reproceso: number | null = null;
  try {
    // Solo una muestra «en análisis» recibe resultado: no se pisa un resultado ya registrado.
    const u = await tx.execute({
      sql: `UPDATE muestras_lab SET estado = 'terminada', flash_c = ?, agua_pct = ?, densidad15 = ?, conforme = ?, destino = ?,
              motivo = ?, criterios = ?, analizada_por = ?, analizada = datetime('now')
             WHERE id = ? AND estado = 'en_analisis'`,
      args: [r.flashC, r.aguaPct, r.densidad15, +ev.conforme, ev.destino, motivo, JSON.stringify(CRITERIOS_LAB), p.usuario.id, d.muestra],
    });
    if (u.rowsAffected !== 1) {
      await tx.rollback();
      return { ok: false, error: 'La muestra no existe o ya tiene resultado.' };
    }
    if (!ev.conforme) {
      const i = await tx.execute({ sql: 'INSERT INTO reprocesos (muestra, tanque, motivo) VALUES (?,?,?)', args: [d.muestra, ev.destino, motivo ?? ''] });
      reproceso = Number(i.lastInsertRowid);
    }
    // Cadena del crudo (KAM-13): la recepción de esa mula queda asignada al tanque que fija el
    // laboratorio (101 o 102) y entra al inventario. Solo si aún no tenía tanque.
    await tx.execute({
      sql: `UPDATE recepciones SET tanque = ?, muestra = ?, cumple_spec = ?
             WHERE tanque IS NULL AND (id = (SELECT recepcion FROM muestras_lab WHERE id = ?)
                                       OR viaje = (SELECT viaje FROM muestras_lab WHERE id = ?))`,
      args: [ev.destino, d.muestra, +ev.conforme, d.muestra, d.muestra],
    });
    await tx.commit();
  } catch (e) {
    await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
  await auditar(p.usuario.id, 'muestra_resultado',
    `#${d.muestra} flash ${r.flashC} °C, agua ${r.aguaPct} %, dens ${r.densidad15} → ${ev.conforme ? 'conforme' : 'reproceso #' + reproceso} (TK ${ev.destino})`);
  revalidatePath('/laboratorio');
  return { ok: true, conforme: ev.conforme, destino: ev.destino, motivos: ev.motivos, reproceso };
}

export async function cerrarReproceso(d: { reproceso: number; muestraCierre?: number; nota?: string }): Promise<Resultado> {
  const p = await permisoEscritura('reproceso');
  if ('error' in p) return { ok: false, error: p.error };
  const nota = texto(d.nota, 300);
  const rep = await consultarUna<{ muestra: number; estado: string; creado: string }>(
    'SELECT muestra, estado, creado FROM reprocesos WHERE id = ?', [d.reproceso]);
  if (!rep) return { ok: false, error: 'El reproceso no existe.' };
  if (rep.estado !== 'abierto') return { ok: false, error: 'El reproceso ya está cerrado.' };
  if (d.muestraCierre != null) {
    const m = await consultarUna<{ conforme: number | null; estado: string; analizada: string | null }>(
      'SELECT conforme, estado, analizada FROM muestras_lab WHERE id = ?', [d.muestraCierre]);
    if (d.muestraCierre === rep.muestra) return { ok: false, error: 'Cierre con una muestra nueva, no con la que abrió el reproceso.' };
    if (!m) return { ok: false, error: 'La muestra de cierre no existe.' };
    if (m.estado !== 'terminada' || !m.conforme) return { ok: false, error: 'La muestra de cierre debe estar analizada y conforme.' };
    if ((m.analizada ?? '') < rep.creado) return { ok: false, error: 'La muestra de cierre debe ser posterior al reproceso.' };
  } else if (!nota) return { ok: false, error: 'Cierre con una muestra conforme o explique el motivo en la nota.' };
  const u = await ejecutar(
    `UPDATE reprocesos SET estado = 'cerrado', muestra_cierre = ?, nota_cierre = ?, cerrado_por = ?, cerrado = datetime('now')
      WHERE id = ? AND estado = 'abierto'`, [d.muestraCierre ?? null, nota || null, p.usuario.id, d.reproceso]);
  if (u.filasAfectadas !== 1) return { ok: false, error: 'El reproceso ya está cerrado.' };
  await auditar(p.usuario.id, 'reproceso_cerrado', `#${d.reproceso}${d.muestraCierre ? ' con muestra #' + d.muestraCierre : ''}${nota ? ': ' + nota : ''}`);
  revalidatePath('/laboratorio');
  return { ok: true };
}
