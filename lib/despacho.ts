// Despacho de nafta: campos de la plantilla, validación y revisión (alertas).
// Puro (sin Node): lo usan el formulario, las acciones de servidor, la ficha y el PDF.

import { conciliar, densidad15, fmt, fmtS } from './calculos';

export const PRODUCTOS_DESPACHO = ['Diluyente liviano', 'IFO 380'] as const;

export type Despacho = {
  id: number; fecha: string; cliente: string; producto: string; remision: string; guia: string | null;
  galones: number; kg_netos: number; api: number; base_60f: number; documentos_generados: number; real: number;
  creado: string; documentos_hora: string | null;
  orden_cargue: string | null; cliente_nit: string | null; destino: string | null;
  producto_plantilla: string | null; remision_escrita: string | null;
  placa: string | null; placa_tanque: string | null; transportadora: string | null;
  conductor: string | null; conductor_cc: string | null; hora_ingreso: string | null; checklist_ok: number | null;
  tara_kg: number | null; lleno_kg: number | null; hora_pesaje: string | null; operador_bascula: string | null;
  temp_f: number | null; color: string | null; densidad15: number | null;
  hora_inicio_cargue: string | null; hora_fin_cargue: string | null; operador_cargue: string | null;
  hora_contramuestra: string | null; responsable_muestra: string | null; precinto: string | null;
  sellos: string | null; vigencia_h: number | null; hora_salida: string | null; codigo_sicom: string | null;
  supervisor: string | null; analista_calidad: string | null; representante: string | null;
  tolerancia: number;
};

type Tipo = 'texto' | 'num' | 'hora' | 'fecha' | 'producto';

export type Campo = {
  k: keyof Despacho & string;
  et: string;
  tipo: Tipo;
  /** Sin él no se pueden generar los documentos (alerta crítica si falta). */
  doc?: boolean;
  /** Sin él no se puede ni guardar el registro. */
  guardar?: boolean;
  unidad?: string;
  dec?: number;
  nota?: string;
  ph?: string;
};

export type Seccion = { id: string; titulo: string; aps: string[]; campos: Campo[] };

/** Secciones en el orden de la plantilla de papel. */
export const SECCIONES: Seccion[] = [
  { id: 'enc', titulo: 'Encabezado', aps: ['AP15'], campos: [
    { k: 'fecha', et: 'Fecha', tipo: 'fecha', doc: true, guardar: true },
    { k: 'producto', et: 'Producto (maestro)', tipo: 'producto', doc: true, guardar: true },
    { k: 'cliente', et: 'Cliente', tipo: 'texto', doc: true, guardar: true, ph: 'Razón social' },
    { k: 'cliente_nit', et: 'NIT del cliente', tipo: 'texto', doc: true, ph: '900123456-7' },
    { k: 'destino', et: 'Destino', tipo: 'texto', doc: true, ph: 'Ciudad y dirección' },
    { k: 'orden_cargue', et: 'Orden de cargue', tipo: 'texto', doc: true },
    { k: 'remision', et: 'Remisión', tipo: 'texto', doc: true, guardar: true },
  ] },
  { id: 'veh', titulo: 'Vehículo e ingreso', aps: ['AP7'], campos: [
    { k: 'placa', et: 'Placa cabezote', tipo: 'texto', doc: true, ph: 'ABC-123' },
    { k: 'placa_tanque', et: 'Placa tanque', tipo: 'texto', ph: 'R-12345' },
    { k: 'transportadora', et: 'Transportadora', tipo: 'texto', doc: true },
    { k: 'conductor', et: 'Conductor', tipo: 'texto', doc: true },
    { k: 'conductor_cc', et: 'Cédula del conductor', tipo: 'texto', doc: true },
    { k: 'hora_ingreso', et: 'Ingreso a planta', tipo: 'hora' },
  ] },
  { id: 'pes', titulo: 'Pesaje', aps: ['AP9'], campos: [
    { k: 'tara_kg', et: 'Tara', tipo: 'num', unidad: 'kg', dec: 0, doc: true, guardar: true },
    { k: 'lleno_kg', et: 'Lleno', tipo: 'num', unidad: 'kg', dec: 0, doc: true, guardar: true },
    { k: 'hora_pesaje', et: 'Hora de pesaje', tipo: 'hora', doc: true, nota: 'La báscula integrada la registra sola' },
    { k: 'operador_bascula', et: 'Operador de báscula', tipo: 'texto', doc: true, nota: 'Se toma del usuario que pesa' },
  ] },
  { id: 'cal', titulo: 'Calidad', aps: ['AP10'], campos: [
    { k: 'api', et: 'API', tipo: 'num', unidad: '°API', dec: 1, doc: true, guardar: true },
    { k: 'temp_f', et: 'Temperatura', tipo: 'num', unidad: '°F', dec: 0, doc: true },
    { k: 'color', et: 'Color', tipo: 'texto' },
    { k: 'densidad15', et: 'Densidad a 15 °C', tipo: 'num', unidad: 'kg/m³', dec: 1, doc: true, nota: 'Se calcula del API' },
  ] },
  { id: 'car', titulo: 'Cargue y contramuestra', aps: ['AP10'], campos: [
    { k: 'galones', et: 'Cantidad (a 60 °F)', tipo: 'num', unidad: 'gal', dec: 0, doc: true, guardar: true },
    { k: 'hora_inicio_cargue', et: 'Inicio de cargue', tipo: 'hora' },
    { k: 'hora_fin_cargue', et: 'Fin de cargue', tipo: 'hora' },
    { k: 'operador_cargue', et: 'Operador de cargue', tipo: 'texto' },
    { k: 'hora_contramuestra', et: 'Contramuestra sellada', tipo: 'hora' },
    { k: 'responsable_muestra', et: 'Responsable de la muestra', tipo: 'texto' },
    { k: 'precinto', et: 'N.º de precinto', tipo: 'texto', doc: true, nota: 'Obligatorio para cerrar la contramuestra' },
  ] },
  { id: 'gui', titulo: 'Guía de transporte', aps: ['AP16'], campos: [
    { k: 'guia', et: 'Guía N.º', tipo: 'texto', doc: true },
    { k: 'sellos', et: 'Sellos', tipo: 'texto', doc: true, ph: '20381930–20381934' },
    { k: 'vigencia_h', et: 'Vigencia', tipo: 'num', unidad: 'h', dec: 0 },
    { k: 'hora_salida', et: 'Salida', tipo: 'hora' },
    { k: 'codigo_sicom', et: 'Código SICOM', tipo: 'texto', doc: true, nota: 'Se trae de SICOM (MinEnergía)' },
  ] },
  { id: 'apr', titulo: 'Aprobación', aps: [], campos: [
    { k: 'supervisor', et: 'Supervisor de cargue', tipo: 'texto' },
    { k: 'analista_calidad', et: 'Calidad', tipo: 'texto' },
    { k: 'representante', et: 'Representante de planta', tipo: 'texto' },
  ] },
];

export const CAMPOS: Campo[] = SECCIONES.flatMap((s) => s.campos);
export const CAMPO = Object.fromEntries(CAMPOS.map((c) => [c.k, c])) as Record<string, Campo>;

/** Lo que guarda el formulario: cada campo como texto o número, más los extras. */
export type DatosDespacho = Record<string, string | number | null>;

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Limpia lo que llega del navegador. Devuelve los valores listos para la base, o
 * el primer error. kg_netos lo calcula aquí; checklist y los campos del papel van aparte.
 */
export function limpiarDespacho(d: DatosDespacho): { ok: true; v: Record<string, string | number | null> } | { ok: false; error: string } {
  const v: Record<string, string | number | null> = {};
  for (const c of CAMPOS) {
    const crudo = d?.[c.k];
    const vacio = crudo == null || String(crudo).trim() === '';
    if (vacio) {
      if (c.guardar) return { ok: false, error: `Falta «${c.et}».` };
      v[c.k] = null;
      continue;
    }
    if (c.tipo === 'num') {
      const n = Number(crudo);
      if (!Number.isFinite(n) || n < 0) return { ok: false, error: `«${c.et}» debe ser un número positivo.` };
      v[c.k] = n;
    } else {
      const s = String(crudo).trim().slice(0, 120);
      if (c.tipo === 'hora' && !HORA.test(s)) return { ok: false, error: `«${c.et}» debe ser una hora HH:MM.` };
      if (c.tipo === 'fecha' && (!FECHA.test(s) || isNaN(Date.parse(s)))) return { ok: false, error: 'La fecha no es válida.' };
      if (c.tipo === 'producto' && !(PRODUCTOS_DESPACHO as readonly string[]).includes(s)) return { ok: false, error: 'Producto no válido.' };
      v[c.k] = s;
    }
  }
  const tara = v.tara_kg as number, lleno = v.lleno_kg as number;
  if (lleno <= tara) return { ok: false, error: 'El peso lleno debe ser mayor que la tara.' };
  if ((v.galones as number) <= 0) return { ok: false, error: 'La cantidad debe ser mayor que cero.' };
  const api = v.api as number;
  if (api <= 0 || api > 100) return { ok: false, error: 'El API debe estar entre 0 y 100.' };
  v.kg_netos = lleno - tara;

  const chk = Number(d?.checklist_ok);
  v.checklist_ok = Number.isInteger(chk) && chk >= 0 && chk <= CHECKLIST.length ? chk : 0;
  const tol = Number(d?.tolerancia);
  v.tolerancia = Number.isFinite(tol) && tol > 0 && tol <= 5 ? tol : 0.5;
  for (const k of ['producto_plantilla', 'remision_escrita'] as const) {
    const s = String(d?.[k] ?? '').trim().slice(0, 60);
    v[k] = s || null;
  }
  return { ok: true, v };
}

export const CHECKLIST = ['Documentos', 'EPP', 'Inspección externa', 'Limpieza', 'Residuos', 'Foto'];

// ---------- revisión ----------

export type Alerta = { nivel: 'crit' | 'warn'; texto: string; campo?: string };

/** «Código SICOM» → «código SICOM»; las siglas (API) se dejan igual. */
const minuscula = (s: string) => (/^[A-ZÁÉÍÓÚÑ]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const vacio = (x: unknown) => x == null || String(x).trim() === '';
const min = (h: string | null) => (h && HORA.test(h) ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : null);

/** Densidad a 15 °C que corresponde al API (kg/m³). */
export const densidadCalculada = (api: number) => densidad15(api);

/**
 * Revisa un despacho como lo haría quien firma la plantilla. Las críticas
 * bloquean la emisión de documentos; las advertencias solo avisan.
 */
export function revisar(d: Despacho, otros: { remisionRepetida?: boolean } = {}): Alerta[] {
  const a: Alerta[] = [];
  for (const c of CAMPOS) if (c.doc && vacio(d[c.k])) a.push({ nivel: 'crit', campo: c.k, texto: `Falta ${minuscula(c.et)}` });

  if (d.producto_plantilla && d.producto_plantilla !== d.producto) {
    a.push({ nivel: 'crit', campo: 'producto', texto: `Producto con dos nombres: «${d.producto_plantilla}» en la plantilla y «${d.producto}» en guía y remisión` });
  }
  if (d.remision_escrita && d.remision_escrita !== d.remision) {
    a.push({ nivel: 'crit', campo: 'remision', texto: `Remisión ${d.remision} escrita a mano como ${d.remision_escrita}` });
  }
  if (otros.remisionRepetida) a.push({ nivel: 'crit', campo: 'remision', texto: `La remisión ${d.remision} ya está en otro despacho` });

  const c = conciliar(d.kg_netos, d.galones, d.api, d.tolerancia);
  if (c.valido && !c.dentro) {
    a.push({ nivel: 'crit', campo: 'lleno_kg', texto: `Báscula y volumen no concilian: ${fmtS(c.dif, 2)} % (tolerancia ±${fmt(d.tolerancia, 2)} %)` });
  }
  if (d.densidad15 != null && Math.abs(d.densidad15 - densidadCalculada(d.api)) > 1) {
    a.push({ nivel: 'crit', campo: 'densidad15', texto: `Densidad ${fmt(d.densidad15, 1)} kg/m³ no corresponde al API ${fmt(d.api, 1)} (≈ ${fmt(densidadCalculada(d.api), 1)})` });
  }

  if (vacio(d.hora_salida)) a.push({ nivel: 'warn', campo: 'hora_salida', texto: 'Hora de salida sin registrar' });
  if ((d.checklist_ok ?? 0) < CHECKLIST.length) a.push({ nivel: 'warn', texto: `Lista de chequeo: ${d.checklist_ok ?? 0} de ${CHECKLIST.length} en «Sí»` });
  const orden: [keyof Despacho, string][] = [
    ['hora_ingreso', 'ingreso'], ['hora_inicio_cargue', 'inicio de cargue'], ['hora_fin_cargue', 'fin de cargue'], ['hora_salida', 'salida'],
  ];
  let previo: [number, string] | null = null;
  for (const [k, n] of orden) {
    const m = min(d[k] as string | null);
    if (m == null) continue;
    if (previo && m < previo[0]) a.push({ nivel: 'warn', campo: k, texto: `La hora de ${n} es anterior a la de ${previo[1]}` });
    previo = [m, n];
  }
  return a;
}

export const criticas = (a: Alerta[]) => a.filter((x) => x.nivel === 'crit');

// ---------- tiempos ----------

export type Evento = { m: number; hora: string; texto: string };

/** Hitos del despacho con hora, en orden. */
export function eventos(d: Despacho): Evento[] {
  const ev: [string | null, string][] = [
    [d.hora_ingreso, 'Ingreso a planta'], [d.hora_inicio_cargue, 'Inicio de cargue'],
    [d.hora_contramuestra, 'Contramuestra sellada'], [d.hora_fin_cargue, 'Fin de cargue'],
    [d.hora_pesaje, 'Pesaje lleno'], [d.hora_salida, 'Salida'],
  ];
  return ev.flatMap(([h, texto]) => { const m = min(h); return m == null ? [] : [{ m, hora: h!, texto }]; }).sort((x, y) => x.m - y.m);
}

export const minutos = min;

/** Galones netos a 60 °F si los declarados fueran brutos a la temperatura medida
 *  (coeficiente aproximado para nafta liviana; el real sale de ASTM D1250). */
export const galonesA60 = (galones: number, tempF: number) => galones * (1 - 0.000566 * (tempF - 60));
