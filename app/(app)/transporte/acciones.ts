'use server';

import { revalidatePath } from 'next/cache';
import { num } from '@/lib/calculos';
import { auditar, consultarUna, ejecutar } from '@/lib/db';
import { permisoEscritura } from '@/lib/usuarios';

// Primer eslabón de la cadena del crudo (KAM-13): el viaje de una mula sale de una orden de
// compra con el transporte programado, y portería registra su llegada a la planta.

type Resultado<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const aNumero = (v: unknown) => (typeof v === 'number' ? v : num(v));
const PLACA = /^[A-Z]{3}[0-9]{3}$/;

export async function registrarViaje(d: {
  oc: string; placa: string; conductor?: string;
  galonesOrigen: number | string; apiOrigen: number | string; kgOrigen?: number | string; sellos?: string[];
}): Promise<Resultado<{ id: number }>> {
  const p = await permisoEscritura('viaje');
  if ('error' in p) return { ok: false, error: p.error };
  const oc = await consultarUna<{ estado: number }>('SELECT estado FROM ordenes_compra WHERE id = ?', [String(d.oc ?? '')]);
  if (!oc) return { ok: false, error: 'La orden de compra no existe.' };
  if (oc.estado !== 3) return { ok: false, error: 'La orden de compra todavía no tiene el transporte programado.' };
  const placa = String(d.placa ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (!PLACA.test(placa)) return { ok: false, error: 'Placa inválida (tres letras y tres números, ej. QOO869).' };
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
    'INSERT INTO viajes (oc, placa, conductor, galones_origen, api_origen, kg_origen, sellos, creado_por) VALUES (?,?,?,?,?,?,?,?)',
    [d.oc, placa, String(d.conductor ?? '').trim().slice(0, 80) || null, gal, api, kg, JSON.stringify(sellos), p.usuario.id]
  );
  const id = Number(g.idInsertado);
  await auditar(p.usuario.id, 'viaje', `#${id} ${placa} ${d.oc}: ${gal} gal API ${api}`);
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
