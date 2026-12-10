'use server';

import { revalidatePath } from 'next/cache';
import { num } from '@/lib/calculos';
import { auditar, ejecutar } from '@/lib/db';
import { calcularMedicion } from '@/lib/inventario';
import { aforoDe, tanquePorId } from '@/lib/inventario-datos';
import { permisoEscritura } from '@/lib/usuarios';

// Medición de turno de tanques (6:00 y 18:00). Todo se calcula y valida aquí, en el servidor:
// la pantalla solo manda lo que se midió (altura, agua, API, temperatura) y recibe las cifras.

export type DatosMedicion = {
  tanque: string;
  alturaMm: number | string;   // altura total de producto, mm enteros
  aguaMm?: number | string;    // altura de agua de fondo, mm enteros (0 si no hay)
  api: number | string;
  tempF: number | string;
  turno?: '06:00' | '18:00';   // obligatorio para guardar
  fecha?: string;              // AAAA-MM-DD; por omisión hoy en Colombia (máximo 7 días atrás)
};

export type CifrasMedicion = {
  tanque: string; alturaLiquidadaMm: number; vcf: number; bblBrutos: number; bblNetos: number; barrilesPorTon: number; toneladas: number;
};
export type ResultadoAccion = { ok: true; cifras: CifrasMedicion; id?: number } | { ok: false; error: string };

const aNumero = (v: unknown) => (typeof v === 'number' ? v : num(v));
const hoyColombia = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });

async function calcular(d: DatosMedicion) {
  const p = await permisoEscritura('medicion');
  if ('error' in p) return { ok: false, error: p.error } as const;
  const tanque = await tanquePorId(String(d.tanque ?? ''));
  if (!tanque) return { ok: false, error: 'Tanque desconocido.' } as const;
  if (!tanque.activo) return { ok: false, error: `El tanque ${tanque.id} no se mide todavía${tanque.nota ? ': ' + tanque.nota : '.'}` } as const;
  const aforo = await aforoDe(tanque.id);
  if (!aforo) return { ok: false, error: `El tanque ${tanque.id} no tiene tabla de aforo.` } as const;
  const entrada = {
    alturaMm: aNumero(d.alturaMm), aguaMm: d.aguaMm === undefined || d.aguaMm === '' ? 0 : aNumero(d.aguaMm),
    api: aNumero(d.api), tempF: aNumero(d.tempF), metodoAgua: tanque.metodo_agua,
  };
  const r = calcularMedicion(aforo, entrada);
  if (!r.ok) return { ok: false, error: r.error } as const;
  return { ok: true, usuario: p.usuario, tanque, entrada, r } as const;
}

const cifras = (tanque: string, r: Extract<ReturnType<typeof calcularMedicion>, { ok: true }>): CifrasMedicion =>
  ({ tanque, alturaLiquidadaMm: r.alturaLiquidadaMm, vcf: r.vcf, bblBrutos: r.bblBrutos, bblNetos: r.bblNetos, barrilesPorTon: r.barrilesPorTon, toneladas: r.toneladas });

/** Calcula sin guardar: para mostrar barriles y toneladas mientras la persona escribe. */
export async function previsualizarMedicion(d: DatosMedicion): Promise<ResultadoAccion> {
  const c = await calcular(d);
  if (!c.ok) return { ok: false, error: c.error };
  return { ok: true, cifras: cifras(c.tanque.id, c.r) };
}

/** Guarda la medición. Una corrección es una medición nueva del mismo tanque, fecha y turno: la última es la vigente. */
export async function guardarMedicion(d: DatosMedicion): Promise<ResultadoAccion> {
  if (d.turno !== '06:00' && d.turno !== '18:00') return { ok: false, error: 'Indique el turno (06:00 o 18:00).' };
  const hoy = hoyColombia();
  const fecha = d.fecha ?? hoy;
  const limite = new Date(Date.parse(hoy) - 7 * 86400_000).toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || isNaN(Date.parse(fecha)) || fecha > hoy || fecha < limite) {
    return { ok: false, error: 'La fecha debe ser de hoy o de los últimos 7 días.' };
  }
  const c = await calcular(d);
  if (!c.ok) return { ok: false, error: c.error };
  const { entrada: e, r, usuario: u } = c;
  const g = await ejecutar(
    `INSERT INTO mediciones_tanque (tanque, fecha, turno, altura_mm, agua_mm, api, temp_f, vcf, bbl_brutos, bbl_netos, toneladas, usuario)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [c.tanque.id, fecha, d.turno, e.alturaMm, e.aguaMm, e.api, e.tempF, r.vcf, r.bblBrutos, r.bblNetos, r.toneladas, u.id]
  );
  await auditar(u.id, 'medicion_tanque', `${c.tanque.id} ${fecha} ${d.turno}: ${e.alturaMm} mm, API ${e.api}, ${e.tempF} °F → ${r.bblNetos} bl netos, ${r.toneladas.toFixed(2)} t`);
  revalidatePath('/inventario');
  return { ok: true, cifras: cifras(c.tanque.id, r), id: Number(g.idInsertado) };
}
