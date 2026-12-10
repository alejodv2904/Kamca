'use server';

import { revalidatePath } from 'next/cache';
import { SELLOS_ORIGEN, conciliar, fmt, fmtS } from '@/lib/calculos';
import { auditar, ejecutar } from '@/lib/db';
import { permisoEscritura } from '@/lib/usuarios';

export type DatosRecepcion = {
  llegada: string | null;
  docs: boolean[];
  sellos: string[];
  lleno: number; tara: number; galones: number; api: number; tolerancia: number;
  cumpleSpec: boolean;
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

  const sellos = SELLOS_ORIGEN.map((_, i) => String(d.sellos?.[i] ?? '').trim());
  const sellosOk = SELLOS_ORIGEN.every((s, i) => sellos[i] === s);
  const docsOk = Array.isArray(d.docs) && d.docs.length === 4 && d.docs.every(Boolean);
  const neto = d.lleno - d.tara;
  const c = conciliar(neto, d.galones, d.api, d.tolerancia);
  if (!c.valido) return { ok: false, error: 'No se pudo conciliar con esos datos.' };

  await ejecutar(
    `INSERT INTO recepciones (llegada, docs_ok, sellos, sellos_ok, lleno_kg, tara_kg, neto_kg, galones, api, tolerancia,
       cumple_spec, esperado_kg, dif_pct, concilia_ok, usuario) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [d.llegada || null, +docsOk, JSON.stringify(sellos), +sellosOk, d.lleno, d.tara, neto, d.galones, d.api, d.tolerancia,
      +!!d.cumpleSpec, c.esp, c.dif, +c.dentro, u.id]
  );
  await auditar(u.id, 'recepcion', `neto ${neto} kg, dif ${c.dif.toFixed(2)} %`);
  revalidatePath('/recepcion');
  return {
    ok: true,
    resumen: `Recepción registrada · diferencia ${fmtS(c.dif, 2)} % ${c.dentro ? 'dentro' : 'FUERA'} de ±${fmt(d.tolerancia, 2)} %`,
  };
}
