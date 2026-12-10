// Inventario de tanques: aforo, corrección por temperatura y API, barriles netos y toneladas.
// Puro (sin Node ni base de datos): lo usan el servidor y, si hace falta, el navegador.
// Reproduce celda por celda las hojas «TK …» del «Reporte inventarios tanques 09-DIC-2026.xls»
// de Kamca; scripts/verificar-calculos.mjs lo contrasta con las cifras de ese reporte.

/** Densidad del agua a 60 °F en kg/m³ (la que usa el Excel para pasar de API a densidad). */
const RHO_AGUA_60F = 999.012;

/** Redondeo de Excel (mitad hacia afuera de cero). El épsilon absorbe 928,6099999… → 928,61. */
export function redondear(x: number, d: number): number {
  const f = 10 ** d;
  return (Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9)) / f;
}

/** Densidad a 60 °F (kg/m³) a partir del API. */
export const densidad60 = (api: number) => (141.5 * RHO_AGUA_60F) / (131.5 + api);

/** Constantes K0 y K1 del ASTM D1250 (Tabla 6B) por rango de API, escogidas como en el Excel:
 *  ≤ 37 → 0–37; ≤ 47,9 → 37,1–47,9; 52 ≤ API ≤ 85 → 52,1–85; el resto → 48–52.
 *  (Entre 47,9 y 48 y entre 52 y 52,1 el Excel cae en esos rangos por la forma de sus IF; se conserva.) */
export function constantesK(api: number): { k0: number; k1: number } {
  if (api <= 37) return { k0: 103.872, k1: 0.2701 };
  if (api <= 47.9) return { k0: 330.301, k1: 0 };
  if (api >= 52 && api <= 85) return { k0: 192.4571, k1: 0.2438 };
  return { k0: -0.0018684, k1: 1489.067 };
}

/** Coeficiente de expansión térmica a 60 °F (α60). */
export function alfa60(api: number): number {
  const rho = densidad60(api);
  const { k0, k1 } = constantesK(api);
  return api >= 48 && api <= 52 ? k0 + k1 / (rho * rho) : (k0 + rho * k1) / (rho * rho);
}

/** Factor de corrección de volumen a 60 °F (VCF), redondeado a 4 decimales como en el Excel. */
export function vcf(api: number, tempF: number): number {
  const j = (tempF - 60) * alfa60(api);
  return redondear(Math.exp(-j * (1 + 0.8 * j)), 4);
}

/** Barriles por tonelada métrica a ese API (el Excel usa 0,9994 como factor de aire). */
export const barrilesPorTonelada = (api: number) => 1000 / ((141.5 / (api + 131.5)) * 0.9994) / 3.7854 / 42;

// ---------- aforo ----------

/** Tabla de aforo de un tanque: bbl[i] es el volumen a mm_inicial + i·paso_mm. */
export type Aforo = { mmInicial: number; pasoMm: number; bbl: readonly number[] };

/** Volumen de la tabla de aforo a una altura en mm. El Excel busca la fila exacta
 *  (VLOOKUP … FALSO): aquí también se exige un número entero de mm dentro de la tabla. */
export function volumenAforo(a: Aforo, mm: number): number | null {
  if (!Number.isInteger(mm)) return null;
  const k = (mm - a.mmInicial) / a.pasoMm;
  return Number.isInteger(k) && k >= 0 && k < a.bbl.length ? a.bbl[k] : null;
}

/** Última altura (mm) con volumen en la tabla. */
export const alturaMaxima = (a: Aforo) => a.mmInicial + (a.bbl.length - 1) * a.pasoMm;

export type MetodoAgua = 'volumen' | 'altura';

export type EntradaMedicion = {
  alturaMm: number;   // altura total de producto (incluye el agua de fondo)
  aguaMm: number;     // altura de agua de fondo
  api: number;
  tempF: number;
  metodoAgua: MetodoAgua;
};

export type ResultadoMedicion =
  | { ok: true; alturaLiquidadaMm: number; vcf: number; bblBrutos: number; bblNetos: number; barrilesPorTon: number; toneladas: number }
  | { ok: false; error: string };

/** Barriles brutos, netos a 60 °F y toneladas de un tanque. Cada cifra sale con el redondeo del Excel:
 *  brutos y netos a 2 decimales, VCF a 4, toneladas sin redondear (el Excel las muestra con formato). */
export function calcularMedicion(a: Aforo, m: EntradaMedicion): ResultadoMedicion {
  const { alturaMm, aguaMm, api, tempF } = m;
  if (![alturaMm, aguaMm, api, tempF].every(Number.isFinite)) return { ok: false, error: 'Faltan datos de la medición.' };
  if (!Number.isInteger(alturaMm) || !Number.isInteger(aguaMm)) return { ok: false, error: 'Las alturas se miden en mm enteros.' };
  if (aguaMm < 0 || aguaMm > alturaMm) return { ok: false, error: 'El agua no puede ser negativa ni mayor que la altura total.' };
  if (alturaMm > alturaMaxima(a)) return { ok: false, error: `La altura supera la tabla de aforo (máximo ${alturaMaxima(a)} mm).` };
  if (api <= 0 || api > 85) return { ok: false, error: 'API fuera de rango (0–85).' };
  if (tempF < 30 || tempF > 400) return { ok: false, error: 'Temperatura fuera de rango (30–400 °F).' };

  const liquidada = alturaMm - aguaMm;
  const bruto =
    m.metodoAgua === 'volumen'
      ? (volumenAforo(a, alturaMm) ?? NaN) - (volumenAforo(a, aguaMm) ?? NaN)
      : (volumenAforo(a, liquidada) ?? NaN);
  if (!Number.isFinite(bruto)) return { ok: false, error: 'La altura no está en la tabla de aforo.' };

  const bblBrutos = redondear(bruto, 2);
  const factor = vcf(api, tempF);
  const bblNetos = redondear(bblBrutos * factor, 2);
  const barrilesPorTon = barrilesPorTonelada(api);
  return { ok: true, alturaLiquidadaMm: liquidada, vcf: factor, bblBrutos, bblNetos, barrilesPorTon, toneladas: bblNetos / barrilesPorTon };
}

/** Sonda en pies y pulgadas → mm (conversión de la hoja de resumen del Excel). */
export const sondaAMm = (pies: number, pulgadas: number) => pies / 0.00328084 + pulgadas * 25.4;
