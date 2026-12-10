import 'server-only';
import { consultar, consultarUna } from './db';
import type { Aforo, MetodoAgua } from './inventario';

export type Tanque = {
  id: string; nombre: string; rol_planta: string; obs_excel: string | null; capacidad_nominal_bl: number | null;
  metodo_agua: MetodoAgua; activo: number; por_confirmar: number; nota: string | null; orden: number;
  /** Última altura de la tabla de aforo (mm) y su volumen; null si el tanque no tiene tabla. */
  altura_max_mm: number | null; bbl_max: number | null;
};

/** Nombre del producto según el rol del tanque en la planta. */
export const PRODUCTO: Record<string, string> = {
  crudo_especificacion: 'Crudo en especificación', crudo_reproceso: 'Crudo en reproceso', nafta: 'Nafta',
  proceso: 'Proceso', sedimentos: 'Sedimentos',
};

export const tanques = () =>
  consultar<Tanque>(`
    SELECT t.id, t.nombre, t.rol_planta, t.obs_excel, t.capacidad_nominal_bl, t.metodo_agua, t.activo, t.por_confirmar, t.nota, t.orden,
           a.mm_inicial + (json_array_length(a.bbl) - 1) * a.paso_mm AS altura_max_mm,
           json_extract(a.bbl, '$[' || (json_array_length(a.bbl) - 1) || ']') AS bbl_max
      FROM tanques t LEFT JOIN aforo_tanque a ON a.tanque = t.id
     ORDER BY t.orden`);

export const tanquePorId = (id: string) => consultarUna<Tanque>(
  `SELECT id, nombre, rol_planta, obs_excel, capacidad_nominal_bl, metodo_agua, activo, por_confirmar, nota, orden,
          NULL AS altura_max_mm, NULL AS bbl_max FROM tanques WHERE id = ?`, [id]);

// La tabla de un tanque pesa ~100 KB: se lee una vez por proceso y se guarda en memoria.
const memoria = globalThis as unknown as { __kamcaAforo?: Map<string, Aforo> };

export async function aforoDe(tanque: string): Promise<Aforo | null> {
  const cache = (memoria.__kamcaAforo ??= new Map());
  const guardado = cache.get(tanque);
  if (guardado) return guardado;
  const f = await consultarUna<{ mm_inicial: number; paso_mm: number; bbl: string }>(
    'SELECT mm_inicial, paso_mm, bbl FROM aforo_tanque WHERE tanque = ?', [tanque]);
  if (!f) return null;
  const aforo: Aforo = { mmInicial: f.mm_inicial, pasoMm: f.paso_mm, bbl: JSON.parse(f.bbl) };
  cache.set(tanque, aforo);
  return aforo;
}

export type Medicion = {
  id: number; tanque: string; fecha: string; turno: string | null; altura_mm: number; agua_mm: number; api: number; temp_f: number;
  vcf: number; bbl_brutos: number; bbl_netos: number; toneladas: number; origen: string; creado: string;
};

/** La medición vigente de cada tanque: la última por fecha, turno (18:00 después de 06:00) y registro. */
export const ultimasMediciones = () =>
  consultar<Medicion>(`
    SELECT m.* FROM mediciones_tanque m
     WHERE m.id = (SELECT x.id FROM mediciones_tanque x WHERE x.tanque = m.tanque
                    ORDER BY x.fecha DESC, COALESCE(x.turno, '') DESC, x.id DESC LIMIT 1)`);

/** Historial de un tanque, la más reciente primero (para la pantalla de medición de turno). */
export const medicionesDe = (tanque: string, limite = 30) =>
  consultar<Medicion>(
    `SELECT * FROM mediciones_tanque WHERE tanque = ? ORDER BY fecha DESC, COALESCE(turno, '') DESC, id DESC LIMIT ?`, [tanque, limite]);

/** Qué tanques ya tienen medición en cada turno de un día (06:00 y 18:00). */
export const turnosDelDia = (fecha: string) =>
  consultar<{ tanque: string; turno: string }>(
    'SELECT DISTINCT tanque, turno FROM mediciones_tanque WHERE fecha = ? AND turno IS NOT NULL', [fecha]);

export const TURNOS = ['06:00', '18:00'] as const;
