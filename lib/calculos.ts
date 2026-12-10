// Cálculos y formato de la plataforma. Puro: lo usan el servidor y el navegador.

export const L_GAL = 3.78541;

/** Densidad relativa a 60 °F a partir del API. */
export const DR = (api: number) => 141.5 / (131.5 + api);

/** Formato es-CO: punto de miles, coma decimal, signo menos tipográfico. */
export function fmt(n: number | null | undefined, d = 2): string {
  if (n == null || !isFinite(n)) return '—';
  const r = Number(n.toFixed(d));
  const neg = r < 0;
  const [ent, dec] = Math.abs(r).toFixed(d).split('.');
  const i = ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '−' : '') + i + (dec ? ',' + dec : '');
}

export function fmtS(n: number, d = 2): string {
  return (Number(n.toFixed(d)) > 0 ? '+' : '') + fmt(n, d);
}

/** Lee un número escrito a la colombiana ("3.216,01"). NaN si no se puede. */
export function num(v: unknown): number {
  let s = String(v ?? '').trim().replace(/\s/g, '').replace(/[−–]/g, '-');
  if (s === '') return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isNaN(n) ? NaN : n;
}

// ---------- compra de crudo ----------

export type ParametrosCompra = {
  brent: number; trm: number; vol: number; desc: number; fleteCop: number; proc: number;
  rN: number; rI: number; dN: number; dI: number; mMin: number;
};

export const PARAMETROS_EJEMPLO: ParametrosCompra = {
  brent: 101.55, trm: 3216.01, vol: 268.1, desc: 30, fleteCop: 650, proc: 5,
  rN: 20, rI: 76, dN: 0, dI: -6, mMin: 3,
};

export type Decision = 'Comprar' | 'Revisar' | 'No comprar';
export const CLASE_DECISION: Record<Decision, 'ok' | 'warn' | 'alert'> = {
  Comprar: 'ok', Revisar: 'warn', 'No comprar': 'alert',
};

export function calc(p: ParametrosCompra) {
  const compra = p.brent - p.desc;
  const fleteBl = (p.fleteCop * 42) / p.trm;
  const costo = compra + fleteBl + p.proc;
  const ingreso = (p.rN / 100) * (p.brent + p.dN) + (p.rI / 100) * (p.brent + p.dI);
  const margen = ingreso - costo;
  const mulaUS = margen * p.vol;
  const mulaCOP = mulaUS * p.trm;
  const descMin = p.desc - (margen - p.mMin);
  const dec: Decision = margen >= p.mMin ? 'Comprar' : margen >= 0 ? 'Revisar' : 'No comprar';
  return {
    compra, fleteBl, costo, ingreso, margen, mulaUS, mulaCOP, descMin, dec,
    sens: (p.rN + p.rI) / 100 - 1,
    merma: 0.001 * p.vol * costo,
  };
}

export const parametrosValidos = (p: ParametrosCompra) => Object.values(p).every((v) => Number.isFinite(v));

// ---------- conciliación (recepción y despacho) ----------

/** Kilos esperados por un volumen en galones a 60 °F y un API dado. */
export const kgEsperados = (galones: number, api: number) => galones * L_GAL * DR(api);

export function conciliar(netoKg: number, galones: number, api: number, tolPct: number) {
  const esp = kgEsperados(galones, api);
  const dif = ((netoKg - esp) / esp) * 100;
  const valido = [netoKg, galones, api, tolPct].every(Number.isFinite) && esp > 0;
  return { esp, dif, valido, dentro: valido && Math.abs(dif) <= tolPct };
}

// ---------- barcaza ----------

export type TanqueBarcaza = {
  t: string; cap: number; on: number; api: number; used: number | null; usedTxt?: string;
};

export function notaTanque(b: TanqueBarcaza): { flag: boolean; txt: string } {
  if (b.used == null) return { flag: true, txt: 'Factor copiado del 1B' };
  const d = b.used - DR(b.api);
  return Math.abs(d) > 0.00051
    ? { flag: true, txt: `Densidad no corresponde al API (Δ ${fmtS(d, 4)})` }
    : { flag: false, txt: 'ok' };
}

// ---------- laboratorio ----------

export const fAC = (f: number) => ((f - 32) * 5) / 9;
export const densidad15 = (api: number) => DR(api) * 999.0; // kg/m³

// Sellos del tiquete de origen del ejemplo de recepción (la plataforma los trae de AP5 cuando exista).
export const SELLOS_ORIGEN = ['5102341', '5102342', '5102343', '5102344', '5102345'];

// ---------- fechas ----------

/** Las marcas de la base (datetime('now')) están en UTC: se muestran en hora de Colombia. */
export function fmtFecha(utc: string | null | undefined): string {
  if (!utc) return '—';
  const d = new Date(utc.replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(utc) ? '' : 'Z'));
  if (isNaN(d.getTime())) return utc;
  return d.toLocaleString('es-CO', {
    timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).replace(',', '');
}
