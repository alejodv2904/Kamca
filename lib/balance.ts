// Balance de masa de la planta (toneladas). Puro: servidor y navegador.
//   inventario inicial + entradas − salidas − inventario final = merma
// Inicial y final salen de la medición de turno de las 06:00 (lib/inventario.ts) de dos días
// seguidos; entradas, de las recepciones de crudo; salidas, de los despachos. Nadie los escribe a mano.

/** Las mediciones de turno se toman a las 06:00 y 18:00 en Cartagena (UTC−5, sin horario de verano). */
export const TURNO_BALANCE = '06:00';
const DESFASE_COLOMBIA_H = 5;

/** Instante UTC (formato de datetime('now') de SQLite) de las 06:00 de Cartagena de un día AAAA-MM-DD. */
export function inicioTurnoUtc(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d, 6 + DESFASE_COLOMBIA_H)).toISOString().slice(0, 19).replace('T', ' ');
}

/** Día siguiente (AAAA-MM-DD). */
export function diaSiguiente(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
}

export type EntradaBalance = {
  /** Tanques que se miden (activos y con tabla de aforo). */
  tanques: string[];
  /** Toneladas de la medición vigente de cada tanque al inicio y al final; falta = no se midió. */
  inicial: Record<string, number | undefined>;
  final: Record<string, number | undefined>;
  /** Recepciones de crudo ya asignadas a un tanque, en kg netos de báscula. */
  entradasKg: number[];
  /** Despachos (mulas de nafta), en kg netos de báscula. */
  salidasKg: number[];
  /** Salidas que existen pero todavía no se registran en la plataforma (p. ej. transferencias a la barcaza). */
  salidasSinRegistro: string[];
};

export type ResultadoBalance = {
  inicial: number; entradas: number; salidas: number; final: number;
  merma: number; mermaPct: number | null;
  /** Tanques sin medición al inicio o al final: sin ellas el balance no se puede guardar. */
  faltan: { tanque: string; cuando: 'inicial' | 'final' }[];
  completo: boolean;
  avisos: string[];
};

const suma = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

export function balanceDia(e: EntradaBalance): ResultadoBalance {
  const faltan: ResultadoBalance['faltan'] = [];
  let inicial = 0, final = 0;
  for (const t of e.tanques) {
    const i = e.inicial[t], f = e.final[t];
    if (i == null || !Number.isFinite(i)) faltan.push({ tanque: t, cuando: 'inicial' }); else inicial += i;
    if (f == null || !Number.isFinite(f)) faltan.push({ tanque: t, cuando: 'final' }); else final += f;
  }
  const entradas = suma(e.entradasKg) / 1000;
  const salidas = suma(e.salidasKg) / 1000;
  const merma = inicial + entradas - salidas - final;
  const avisos: string[] = [];
  if (e.salidasSinRegistro.length) {
    avisos.push(`Salidas sin registrar en la plataforma: ${e.salidasSinRegistro.join(', ')}. La merma incluye lo que haya salido por ahí.`);
  }
  if (faltan.length === 0 && merma < 0) avisos.push('Merma negativa: revisar mediciones o una entrada sin registrar.');
  return {
    inicial, entradas, salidas, final, merma,
    mermaPct: entradas > 0 ? (merma / entradas) * 100 : null,
    faltan, completo: faltan.length === 0, avisos,
  };
}
