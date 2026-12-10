'use server';

import { revalidatePath } from 'next/cache';
import { auditar, ejecutar } from '@/lib/db';
import { permisoEscritura } from '@/lib/usuarios';

export async function guardarBalance(d: {
  inicial: number; entradas: number; salidas: number; final: number;
}): Promise<{ ok: boolean; error?: string }> {
  const p = await permisoEscritura('balance');
  if ('error' in p) return { ok: false, error: p.error };
  const u = p.usuario;
  const v = [d.inicial, d.entradas, d.salidas, d.final];
  if (!v.every(Number.isFinite) || v.some((n) => n < 0) || d.entradas <= 0) return { ok: false, error: 'Revise las cantidades (toneladas, positivas).' };
  // La merma se calcula aquí; no se acepta la que mande el navegador.
  const merma = d.inicial + d.entradas - d.salidas - d.final;
  const pct = (merma / d.entradas) * 100;
  await ejecutar(
    'INSERT INTO balances (inicial, entradas, salidas, final, merma, merma_pct, usuario) VALUES (?,?,?,?,?,?,?)',
    [d.inicial, d.entradas, d.salidas, d.final, merma, pct, u.id]
  );
  await auditar(u.id, 'balance', `merma ${merma.toFixed(1)} t (${pct.toFixed(2)} %)`);
  revalidatePath('/produccion');
  return { ok: true };
}
