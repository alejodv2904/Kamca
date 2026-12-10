'use server';

import { revalidatePath } from 'next/cache';
import { PARAMETROS_EJEMPLO, parametrosValidos, type ParametrosCompra } from '@/lib/calculos';
import { auditar, ejecutar } from '@/lib/db';
import { permisoEscritura } from '@/lib/usuarios';

/** Guarda los parámetros vigentes de la calculadora (los usan Tablero y Compras). */
export async function guardarParametros(p: ParametrosCompra): Promise<{ ok: boolean; error?: string }> {
  const permiso = await permisoEscritura('parametros');
  if ('error' in permiso) return { ok: false, error: permiso.error };
  const u = permiso.usuario;
  // Solo se aceptan las claves conocidas y números finitos: lo que llega del navegador no es confiable.
  const limpio = {} as ParametrosCompra;
  for (const k of Object.keys(PARAMETROS_EJEMPLO) as (keyof ParametrosCompra)[]) limpio[k] = Number(p?.[k]);
  if (!parametrosValidos(limpio)) return { ok: false, error: 'Hay entradas que no son números.' };
  if (limpio.trm <= 0 || limpio.vol <= 0) return { ok: false, error: 'TRM y volumen deben ser positivos.' };

  await ejecutar(
    `INSERT INTO parametros_compra (id, datos, actualizado_por, actualizado) VALUES (1, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET datos = excluded.datos, actualizado_por = excluded.actualizado_por, actualizado = excluded.actualizado`,
    [JSON.stringify(limpio), u.id]
  );
  await auditar(u.id, 'parametros_compra', JSON.stringify(limpio));
  revalidatePath('/tablero');
  revalidatePath('/indicadores');
  revalidatePath('/compras');
  return { ok: true };
}
