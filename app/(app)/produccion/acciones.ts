'use server';

import { revalidatePath } from 'next/cache';
import { auditar, ejecutar } from '@/lib/db';
import { calcularBalanceDia } from '@/lib/cadena-datos';
import { permisoEscritura } from '@/lib/usuarios';

// Balance automático (KAM-13): ya no se escribe a mano. El servidor lo arma con las mediciones
// de turno, las recepciones y los despachos del día y lo guarda con su detalle.

export async function guardarBalanceAutomatico(fecha: string): Promise<{ ok: boolean; error?: string }> {
  const p = await permisoEscritura('balance');
  if ('error' in p) return { ok: false, error: p.error };
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha)) || isNaN(Date.parse(fecha)) || fecha >= hoy) {
    return { ok: false, error: 'Elija un día ya cerrado (anterior a hoy).' };
  }
  const b = await calcularBalanceDia(fecha);
  if (!b.completo) {
    return { ok: false, error: `Faltan mediciones de las 06:00: ${b.faltan.map((f) => `TK ${f.tanque} (${f.cuando})`).join(', ')}.` };
  }
  const detalle = {
    porTanque: b.porTanque, recepciones: b.recepciones.map((r) => r.id), despachos: b.despachos.map((d) => d.id),
    avisos: b.avisos, desdeUtc: b.desdeUtc, hastaUtc: b.hastaUtc,
  };
  // Un día puede recalcularse (p. ej. tras un resultado de laboratorio): queda una fila nueva y la vigente es la última.
  await ejecutar(
    'INSERT INTO balances (inicial, entradas, salidas, final, merma, merma_pct, usuario, fecha, automatico, detalle) VALUES (?,?,?,?,?,?,?,?,1,?)',
    [b.inicial, b.entradas, b.salidas, b.final, b.merma, b.mermaPct ?? 0, p.usuario.id, fecha, JSON.stringify(detalle)]
  );
  await auditar(p.usuario.id, 'balance', `automático ${fecha}: merma ${b.merma.toFixed(1)} t${b.mermaPct == null ? '' : ` (${b.mermaPct.toFixed(2)} %)`}`);
  revalidatePath('/produccion');
  return { ok: true };
}
