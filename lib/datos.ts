import 'server-only';
import { consultar, consultarUna } from './db';
import { PARAMETROS_EJEMPLO, type ParametrosCompra, type TanqueBarcaza } from './calculos';
import type { Despacho } from './despacho';

export async function parametrosCompra(): Promise<ParametrosCompra> {
  const f = await consultarUna<{ datos: string }>('SELECT datos FROM parametros_compra WHERE id = 1');
  return f ? { ...PARAMETROS_EJEMPLO, ...JSON.parse(f.datos) } : PARAMETROS_EJEMPLO;
}

export type Oferta = { id: string; pozo: string; volumen_bl: number; api: string; descuento: number; ejemplo: number };
export const ofertas = () => consultar<Oferta>('SELECT * FROM ofertas ORDER BY id');

export type OrdenCompra = { id: string; oferta: string; estado: number; ejemplo: number };
export const ordenesCompra = () => consultar<OrdenCompra>('SELECT id, oferta, estado, ejemplo FROM ordenes_compra ORDER BY id');

export type Mula = {
  id: string; origen: string; oc: string; progreso: number; eta: string; estado_clase: 'ok' | 'warn' | 'alert'; estado_txt: string;
};
export const mulas = () => consultar<Mula>('SELECT id, origen, oc, progreso, eta, estado_clase, estado_txt FROM mulas ORDER BY id');

export type { Despacho } from './despacho';
export const despachos = () => consultar<Despacho>('SELECT * FROM despachos ORDER BY fecha DESC, id DESC');
export const ultimoDespacho = () => consultarUna<Despacho>('SELECT * FROM despachos ORDER BY fecha DESC, id DESC LIMIT 1');
export const despachoPorId = (id: number) => consultarUna<Despacho>('SELECT * FROM despachos WHERE id = ?', [id]);
/** Remisiones que aparecen en más de un despacho. */
export async function remisionesRepetidas(): Promise<Set<string>> {
  const f = await consultar<{ remision: string }>('SELECT remision FROM despachos GROUP BY remision HAVING COUNT(*) > 1');
  return new Set(f.map((x) => x.remision));
}

export async function tanquesBarcaza(): Promise<(TanqueBarcaza & { ejemplo: number })[]> {
  const filas = await consultar<{
    t: string; cap: number; toneladas: number; api: number; densidad_usada: number | null; texto_usado: string | null; ejemplo: number;
  }>('SELECT * FROM barcaza_tanques ORDER BY t');
  return filas.map((f) => ({
    t: f.t, cap: f.cap, on: f.toneladas, api: f.api, used: f.densidad_usada,
    usedTxt: f.texto_usado ?? undefined, ejemplo: f.ejemplo,
  }));
}

export type Recepcion = {
  id: number; llegada: string | null; neto_kg: number; galones: number; api: number; dif_pct: number;
  concilia_ok: number; docs_ok: number; sellos_ok: number; cumple_spec: number; creado: string;
};
export const recepciones = () =>
  consultar<Recepcion>('SELECT id, llegada, neto_kg, galones, api, dif_pct, concilia_ok, docs_ok, sellos_ok, cumple_spec, creado FROM recepciones ORDER BY id DESC LIMIT 20');

export type AnalisisLab = { id: number; producto: string; color: string; api: number; temp_f: number; conforme: number; creado: string };
export const analisisLab = () =>
  consultar<AnalisisLab>('SELECT id, producto, color, api, temp_f, conforme, creado FROM analisis_lab ORDER BY id DESC LIMIT 10');

export type Balance = { id: number; inicial: number; entradas: number; salidas: number; final: number; merma: number; merma_pct: number; creado: string };
export const balances = () => consultar<Balance>('SELECT id, inicial, entradas, salidas, final, merma, merma_pct, creado FROM balances ORDER BY id DESC LIMIT 10');
