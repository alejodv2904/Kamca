'use server';

import { revalidatePath } from 'next/cache';
import { auditar, ejecutar } from '@/lib/db';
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
