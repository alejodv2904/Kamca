'use server';

import { revalidatePath } from 'next/cache';
import { num } from '@/lib/calculos';
import { auditar, consultarUna, ejecutar } from '@/lib/db';
import { esTipoNovedad, revisarManifiesto, TIPOS_NOVEDAD } from '@/lib/transporte';
import { permisoEscritura } from '@/lib/usuarios';

// Primer eslabón de la cadena del crudo (KAM-13): el viaje de una mula sale de una orden de
// compra con el transporte programado, y portería registra su llegada a la planta.
// KAM-15: el viaje lleva su manifiesto (transportadora, número, origen y destino). Cada transportadora
// carga sus propios viajes con su usuario; lo que no viene para la planta se rechaza.

type Resultado<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const aNumero = (v: unknown) => (typeof v === 'number' ? v : num(v));
const PLACA = /^[A-Z]{3}[0-9]{3}$/;

export async function registrarViaje(d: {
  oc: string; placa: string; conductor?: string;
  manifiesto: string; origen: string; destino: string; transportadora?: string;
  galonesOrigen: number | string; apiOrigen: number | string; kgOrigen?: number | string; sellos?: string[];
}): Promise<Resultado<{ id: number }>> {
  const p = await permisoEscritura('viaje');
  if ('error' in p) return { ok: false, error: p.error };
  const oc = await consultarUna<{ estado: number }>('SELECT estado FROM ordenes_compra WHERE id = ?', [String(d.oc ?? '')]);
  if (!oc) return { ok: false, error: 'La orden de compra no existe.' };
  if (oc.estado !== 3) return { ok: false, error: 'La orden de compra todavía no tiene el transporte programado.' };
  const placa = String(d.placa ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (!PLACA.test(placa)) return { ok: false, error: 'Placa inválida (tres letras y tres números, ej. QOO869).' };
  const manifiesto = String(d.manifiesto ?? '').trim().toUpperCase();
  const origen = String(d.origen ?? '').trim().slice(0, 80);
  const errManifiesto = revisarManifiesto({ manifiesto, origen, destino: String(d.destino ?? '') });
  if (errManifiesto) {
    await auditar(p.usuario.id, 'viaje_rechazado', `${placa} manifiesto ${manifiesto}: destino ${String(d.destino ?? '').slice(0, 60)}`);
    return { ok: false, error: errManifiesto };
  }
  // La transportadora carga a su propio nombre; logística y comercial pueden escribirlo.
  const transportadora = p.usuario.rol === 'transportadora'
    ? p.usuario.nombre
    : String(d.transportadora ?? '').trim().slice(0, 80) || null;
  if (!transportadora) return { ok: false, error: 'Indique la empresa transportadora.' };
  const repetido = await consultarUna('SELECT 1 FROM viajes WHERE transportadora = ? AND manifiesto = ?', [transportadora, manifiesto]);
  if (repetido) return { ok: false, error: `El manifiesto ${manifiesto} de ${transportadora} ya está registrado.` };
  const gal = aNumero(d.galonesOrigen), api = aNumero(d.apiOrigen);
  const kg = d.kgOrigen === undefined || d.kgOrigen === '' ? null : aNumero(d.kgOrigen);
  if (!(gal > 0 && gal < 20000)) return { ok: false, error: 'Galones del tiquete fuera de rango (1 a 20.000).' };
  if (!(api > 0 && api <= 85)) return { ok: false, error: 'API del tiquete fuera de rango (0–85).' };
  if (kg !== null && !(kg > 0 && kg < 60000)) return { ok: false, error: 'Kilos del tiquete fuera de rango.' };
  const sellos = (Array.isArray(d.sellos) ? d.sellos : []).map((s) => String(s).trim()).filter(Boolean).slice(0, 12);
  if (sellos.some((s) => !/^[A-Za-z0-9-]{3,20}$/.test(s))) return { ok: false, error: 'Revise los números de sello.' };
  if (new Set(sellos).size !== sellos.length) return { ok: false, error: 'Hay sellos repetidos.' };
  const enCurso = await consultarUna('SELECT 1 FROM viajes WHERE placa = ? AND estado <> ?', [placa, 'recibido']);
  if (enCurso) return { ok: false, error: `La mula ${placa} ya tiene un viaje sin recibir.` };

  const g = await ejecutar(
    `INSERT INTO viajes (oc, placa, conductor, galones_origen, api_origen, kg_origen, sellos, creado_por,
                         transportadora, manifiesto, origen_carga, destino_carga) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [d.oc, placa, String(d.conductor ?? '').trim().slice(0, 80) || null, gal, api, kg, JSON.stringify(sellos), p.usuario.id,
     transportadora, manifiesto, origen, d.destino]
  );
  const id = Number(g.idInsertado);
  await auditar(p.usuario.id, 'viaje', `#${id} ${placa} ${d.oc} manifiesto ${manifiesto} (${transportadora}): ${gal} gal API ${api}`);
  revalidatePath('/transporte');
  return { ok: true, id };
}

/** Portería: la mula llegó a la planta. */
export async function registrarLlegada(viaje: number): Promise<Resultado> {
  const p = await permisoEscritura('porteria');
  if ('error' in p) return { ok: false, error: p.error };
  if (!Number.isInteger(viaje)) return { ok: false, error: 'Viaje inválido.' };
  const r = await ejecutar(
    `UPDATE viajes SET estado = 'en_planta', llegada = datetime('now'), llegada_por = ? WHERE id = ? AND estado = 'en_ruta'`,
    [p.usuario.id, viaje]
  );
  if (r.filasAfectadas !== 1) return { ok: false, error: 'El viaje no existe o ya llegó.' };
  await auditar(p.usuario.id, 'llegada', `viaje #${viaje}`);
  revalidatePath('/transporte');
  revalidatePath('/recepcion');
  return { ok: true };
}

/** Novedad de un viaje en ruta: varado, desvío, retraso o documentos vencidos.
 *  La transportadora solo puede reportar sobre sus propios viajes. */
export async function registrarNovedad(d: { viaje: number; tipo: string; detalle?: string }): Promise<Resultado> {
  const p = await permisoEscritura('novedad');
  if ('error' in p) return { ok: false, error: p.error };
  if (!Number.isInteger(d.viaje)) return { ok: false, error: 'Viaje inválido.' };
  if (!esTipoNovedad(d.tipo)) return { ok: false, error: 'Tipo de novedad inválido.' };
  const detalle = String(d.detalle ?? '').trim().slice(0, 200);
  if (d.tipo === 'otro' && detalle.length < 5) return { ok: false, error: 'Describa la novedad.' };
  const v = await consultarUna<{ estado: string; creado_por: string | null; placa: string }>(
    'SELECT estado, creado_por, placa FROM viajes WHERE id = ?', [d.viaje]);
  if (!v || (p.usuario.rol === 'transportadora' && v.creado_por !== p.usuario.id)) return { ok: false, error: 'El viaje no existe.' };
  if (v.estado !== 'en_ruta') return { ok: false, error: 'Solo se reportan novedades de viajes en ruta.' };
  await ejecutar('INSERT INTO novedades_viaje (viaje, tipo, detalle, creado_por) VALUES (?,?,?,?)',
    [d.viaje, d.tipo, detalle || null, p.usuario.id]);
  await auditar(p.usuario.id, 'novedad', `viaje #${d.viaje} ${v.placa}: ${TIPOS_NOVEDAD[d.tipo]}${detalle ? ' · ' + detalle : ''}`);
  revalidatePath('/transporte');
  revalidatePath('/tablero');
  return { ok: true };
}
