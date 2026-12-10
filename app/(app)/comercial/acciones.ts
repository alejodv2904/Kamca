'use server';

import { revalidatePath } from 'next/cache';
import { num } from '@/lib/calculos';
import { auditar, consultarUna, ejecutar } from '@/lib/db';
import { ESTADOS_NOMINACION, esEstadoNominacion, esProductoNominacion, PRODUCTOS_NOMINACION, SIGUIENTE, type EstadoNominacion } from '@/lib/comercial';
import { permisoEscritura } from '@/lib/usuarios';

type Resultado = { ok: true } | { ok: false; error: string };
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Nueva nominación de un cliente: producto, barriles y ventana de fechas. */
export async function registrarNominacion(d: {
  cliente: string; producto: string; cantidad: number | string; desde: string; hasta: string; referencia?: string; nota?: string;
}): Promise<Resultado> {
  const p = await permisoEscritura('nominacion');
  if ('error' in p) return { ok: false, error: p.error };
  const cliente = String(d.cliente ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (cliente.length < 3) return { ok: false, error: 'Escriba el cliente.' };
  if (!esProductoNominacion(d.producto)) return { ok: false, error: 'Producto inválido.' };
  const bl = typeof d.cantidad === 'number' ? d.cantidad : num(d.cantidad);
  if (!(bl > 0 && bl <= 100000)) return { ok: false, error: 'Cantidad fuera de rango (1 a 100.000 bl).' };
  const desde = String(d.desde ?? ''), hasta = String(d.hasta ?? '');
  if (!FECHA.test(desde) || !FECHA.test(hasta) || Number.isNaN(Date.parse(desde)) || Number.isNaN(Date.parse(hasta))) {
    return { ok: false, error: 'Revise las fechas de la ventana.' };
  }
  if (hasta < desde) return { ok: false, error: 'La ventana termina antes de empezar.' };
  const referencia = String(d.referencia ?? '').trim().slice(0, 40) || null;
  await ejecutar(
    'INSERT INTO nominaciones (cliente, producto, cantidad_bl, desde, hasta, referencia, nota, creado_por) VALUES (?,?,?,?,?,?,?,?)',
    [cliente, d.producto, bl, desde, hasta, referencia, String(d.nota ?? '').trim().slice(0, 200) || null, p.usuario.id]);
  await auditar(p.usuario.id, 'nominacion', `${cliente}: ${bl} bl de ${PRODUCTOS_NOMINACION[d.producto]} (${desde} a ${hasta})`);
  revalidatePath('/comercial');
  return { ok: true };
}

/** Mueve la nominación: nominada → confirmada → cumplida, o a cancelada. */
export async function cambiarEstadoNominacion(id: number, estado: string): Promise<Resultado> {
  const p = await permisoEscritura('nominacion');
  if ('error' in p) return { ok: false, error: p.error };
  if (!Number.isInteger(id) || !esEstadoNominacion(estado)) return { ok: false, error: 'Datos inválidos.' };
  const n = await consultarUna<{ estado: EstadoNominacion }>('SELECT estado FROM nominaciones WHERE id = ?', [id]);
  if (!n) return { ok: false, error: 'La nominación no existe.' };
  if (!SIGUIENTE[n.estado].includes(estado)) {
    return { ok: false, error: `Una nominación ${ESTADOS_NOMINACION[n.estado].toLowerCase()} no puede pasar a ${ESTADOS_NOMINACION[estado].toLowerCase()}.` };
  }
  const r = await ejecutar("UPDATE nominaciones SET estado = ?, actualizado = datetime('now') WHERE id = ? AND estado = ?", [estado, id, n.estado]);
  if (r.filasAfectadas !== 1) return { ok: false, error: 'Otra persona la cambió al mismo tiempo. Recargue la página.' };
  await auditar(p.usuario.id, 'nominacion_estado', `#${id}: ${n.estado} → ${estado}`);
  revalidatePath('/comercial');
  return { ok: true };
}
