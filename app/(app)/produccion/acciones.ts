'use server';

import { revalidatePath } from 'next/cache';
import { auditar, ejecutar } from '@/lib/db';
import { exigirEscritura } from '@/lib/usuarios';

export async function guardarBalance(d: {
  inicial: number; entradas: number; salidas: number; final: number;
}): Promise<{ ok: boolean; error?: string }> {
  const u = await exigirEscritura('balance');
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
