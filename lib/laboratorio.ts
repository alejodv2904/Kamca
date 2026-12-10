// Laboratorio de crudo: flash point, agua y densidad por carrotanque y por tanque, y el destino
// que sale del resultado (101 = en especificación, 102 = reproceso). Puro: servidor y navegador.

/** Criterios de aceptación. Visita del 10-dic-2026: se acepta con flash point entre 60 y 90
 *  (inclusive, confirmado); con 58 se reprocesa. Unidad °C (por confirmar con Kamca).
 *  Agua y densidad se registran, pero Kamca no ha dado límites: null = no deciden el destino. */
export type Criterios = {
  flashMinC: number; flashMaxC: number;
  aguaMaxPct: number | null;
  densidadMin: number | null; densidadMax: number | null;   // kg/m³ a 15 °C
};

export const CRITERIOS_LAB: Criterios = {
  flashMinC: 60, flashMaxC: 90, aguaMaxPct: null, densidadMin: null, densidadMax: null,
};

/** Tanques de destino del crudo según el laboratorio. */
export const TANQUE_ESPECIFICACION = '101';
export const TANQUE_REPROCESO = '102';

/** Niveles de donde se toma la muestra. La de rutina es compuesta (fondo + medio + cima). */
export const TIPOS_MUESTRA = ['compuesta', 'fondo', 'medio', 'cima', 'puntual'] as const;
export type TipoMuestra = (typeof TIPOS_MUESTRA)[number];

export type ResultadoLab = { flashC: number; aguaPct: number; densidad15: number };

export type Evaluacion =
  | { ok: true; conforme: boolean; destino: string; motivos: string[]; sinCriterio: string[] }
  | { ok: false; error: string };

/** Decide si la muestra cumple y a qué tanque va el crudo. Rechaza valores imposibles. */
export function evaluarMuestra(r: ResultadoLab, c: Criterios = CRITERIOS_LAB): Evaluacion {
  const { flashC, aguaPct, densidad15 } = r;
  if (![flashC, aguaPct, densidad15].every(Number.isFinite)) return { ok: false, error: 'Faltan flash point, agua o densidad.' };
  if (flashC < -50 || flashC > 300) return { ok: false, error: 'Flash point fuera de rango (−50 a 300 °C).' };
  if (aguaPct < 0 || aguaPct > 100) return { ok: false, error: 'El agua va en % (0 a 100).' };
  if (densidad15 < 600 || densidad15 > 1100) return { ok: false, error: 'Densidad fuera de rango (600 a 1.100 kg/m³ a 15 °C).' };

  const motivos: string[] = [];
  const sinCriterio: string[] = [];
  if (flashC < c.flashMinC) motivos.push(`Flash point ${flashC} °C bajo el mínimo de ${c.flashMinC} °C`);
  if (flashC > c.flashMaxC) motivos.push(`Flash point ${flashC} °C sobre el máximo de ${c.flashMaxC} °C`);
  if (c.aguaMaxPct == null) sinCriterio.push('agua');
  else if (aguaPct > c.aguaMaxPct) motivos.push(`Agua ${aguaPct} % sobre el máximo de ${c.aguaMaxPct} %`);
  if (c.densidadMin == null && c.densidadMax == null) sinCriterio.push('densidad');
  else {
    if (c.densidadMin != null && densidad15 < c.densidadMin) motivos.push(`Densidad ${densidad15} bajo ${c.densidadMin} kg/m³`);
    if (c.densidadMax != null && densidad15 > c.densidadMax) motivos.push(`Densidad ${densidad15} sobre ${c.densidadMax} kg/m³`);
  }
  const conforme = motivos.length === 0;
  return { ok: true, conforme, destino: conforme ? TANQUE_ESPECIFICACION : TANQUE_REPROCESO, motivos, sinCriterio };
}

