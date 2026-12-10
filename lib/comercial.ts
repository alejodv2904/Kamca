// Tablero comercial: producto en tanque, en tránsito y nominado. Puro: servidor y navegador.
// Sin imports: así también lo carga scripts/verificar-calculos.mjs con Node directo.

export const PRODUCTOS_NOMINACION = { nafta: 'Nafta', ifo380: 'IFO 380' } as const;
export type ProductoNominacion = keyof typeof PRODUCTOS_NOMINACION;
export const esProductoNominacion = (p: unknown): p is ProductoNominacion =>
  typeof p === 'string' && Object.prototype.hasOwnProperty.call(PRODUCTOS_NOMINACION, p);

export const ESTADOS_NOMINACION = { nominada: 'Nominada', confirmada: 'Confirmada', cumplida: 'Cumplida', cancelada: 'Cancelada' } as const;
export type EstadoNominacion = keyof typeof ESTADOS_NOMINACION;
export const esEstadoNominacion = (e: unknown): e is EstadoNominacion =>
  typeof e === 'string' && Object.prototype.hasOwnProperty.call(ESTADOS_NOMINACION, e);

/** Cambios de estado permitidos: una nominación cumplida o cancelada ya no se mueve. */
export const SIGUIENTE: Record<EstadoNominacion, EstadoNominacion[]> = {
  nominada: ['confirmada', 'cancelada'],
  confirmada: ['cumplida', 'cancelada'],
  cumplida: [],
  cancelada: [],
};

/** Lo que todavía compromete producto: nominado o confirmado. */
export const PENDIENTE: EstadoNominacion[] = ['nominada', 'confirmada'];

export const GAL_POR_BL = 42;
const M3_POR_BL = 0.158987294928;

/** Toneladas → barriles a 60 °F con el API (densidad relativa 141,5/(131,5+API) × 999,0 kg/m³, como DR y densidad15 de lib/calculos). */
export const toneladasABarriles = (t: number, api: number) => (t * 1000) / ((141.5 / (131.5 + api)) * 999.0) / M3_POR_BL;

export type FilaComercial = {
  producto: string;
  enTanque: number;          // bl
  enTransito: number | null; // bl; null = no se registra todavía
  nominado: number | null;   // bl pendientes; null = no aplica (crudo: no se vende)
  libre: number | null;      // en tanque − nominado
};

/** Una fila por producto. El crudo es materia prima: no se nomina, pero se ve lo que hay y lo que viene. */
export function resumenComercial(d: {
  crudoTanqueBl: number; crudoTransitoGal: number; naftaTanqueBl: number; ifoTanqueBl: number;
  nominaciones: { producto: string; cantidad_bl: number; estado: string }[];
}): FilaComercial[] {
  const nominado = (p: ProductoNominacion) => d.nominaciones
    .filter((n) => n.producto === p && PENDIENTE.includes(n.estado as EstadoNominacion))
    .reduce((a, n) => a + n.cantidad_bl, 0);
  const nafta = nominado('nafta'), ifo = nominado('ifo380');
  return [
    { producto: 'Crudo', enTanque: d.crudoTanqueBl, enTransito: d.crudoTransitoGal / GAL_POR_BL, nominado: null, libre: null },
    { producto: 'Nafta', enTanque: d.naftaTanqueBl, enTransito: null, nominado: nafta, libre: d.naftaTanqueBl - nafta },
    { producto: 'IFO 380', enTanque: d.ifoTanqueBl, enTransito: null, nominado: ifo, libre: d.ifoTanqueBl - ifo },
  ];
}
