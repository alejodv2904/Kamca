import 'server-only';
import { consultar } from './db';
import { balanceDia, diaSiguiente, inicioTurnoUtc, TURNO_BALANCE, type EntradaBalance, type ResultadoBalance } from './balance';

// Lecturas de la cadena del crudo (KAM-13): OC → viaje → llegada → muestra → recepción → tanque → balance.

export type Viaje = {
  id: number; oc: string; placa: string; conductor: string | null; galones_origen: number; api_origen: number; kg_origen: number | null;
  conductor_cc: string | null; sellos: string; estado: 'en_ruta' | 'en_planta' | 'recibido'; llegada: string | null; creado: string;
  recepcion: number | null; tanque: string | null; muestra: number | null; muestra_estado: string | null; conforme: number | null; destino: string | null;
  transportadora: string | null; manifiesto: string | null; origen_carga: string | null; destino_carga: string | null;
  /** Última novedad en ruta (tipo y detalle) y cuántas hay. */
  novedad_tipo: string | null; novedad_detalle: string | null; novedades: number;
};

/** Viajes con su recepción, su última muestra de laboratorio y su última novedad: la traza completa de cada mula.
 *  `soloDe`: nombre de la empresa transportadora (un usuario externo solo ve los de su empresa). */
export const viajes = (limite = 30, soloDe?: string) =>
  consultar<Viaje>(`
    SELECT v.id, v.oc, v.placa, v.conductor, v.conductor_cc, v.galones_origen, v.api_origen, v.kg_origen, v.sellos, v.estado, v.llegada, v.creado,
           r.id AS recepcion, r.tanque,
           m.id AS muestra, m.estado AS muestra_estado, m.conforme, m.destino,
           v.transportadora, v.manifiesto, v.origen_carga, v.destino_carga,
           n.tipo AS novedad_tipo, n.detalle AS novedad_detalle,
           (SELECT COUNT(*) FROM novedades_viaje x WHERE x.viaje = v.id) AS novedades
      FROM viajes v
      LEFT JOIN recepciones r ON r.viaje = v.id
      LEFT JOIN muestras_lab m ON m.id = (SELECT x.id FROM muestras_lab x WHERE x.viaje = v.id ORDER BY x.id DESC LIMIT 1)
      LEFT JOIN novedades_viaje n ON n.id = (SELECT x.id FROM novedades_viaje x WHERE x.viaje = v.id ORDER BY x.id DESC LIMIT 1)
     WHERE ? IS NULL OR v.transportadora = ?
     ORDER BY (v.estado = 'recibido'), v.id DESC LIMIT ?`, [soloDe ?? null, soloDe ?? null, limite]);

/** Crudo en camino: viajes en ruta, sus galones de tiquete y cuántos tienen novedad. */
export const crudoEnCamino = async () =>
  (await consultar<{ viajes: number; galones: number | null; con_novedad: number }>(
    `SELECT COUNT(*) AS viajes, SUM(galones_origen) AS galones,
            SUM(EXISTS (SELECT 1 FROM novedades_viaje n WHERE n.viaje = v.id)) AS con_novedad
       FROM viajes v WHERE estado = 'en_ruta'`))[0] ?? { viajes: 0, galones: 0, con_novedad: 0 };

/** Toneladas que entraron a cada tanque por recepciones (crudo asignado por el laboratorio). */
export const entradasPorTanque = (desdeUtc: string) =>
  consultar<{ tanque: string; recepciones: number; toneladas: number }>(
    `SELECT tanque, COUNT(*) AS recepciones, SUM(neto_kg) / 1000.0 AS toneladas
       FROM recepciones WHERE tanque IS NOT NULL AND creado >= ? GROUP BY tanque`, [desdeUtc]);

/** Tanques del balance: los que se miden (activos y con tabla de aforo). */
const tanquesMedidos = async () =>
  (await consultar<{ id: string }>('SELECT t.id FROM tanques t JOIN aforo_tanque a ON a.tanque = t.id WHERE t.activo = 1 ORDER BY t.orden'))
    .map((t) => t.id);

/** Toneladas de la medición vigente de cada tanque en un día y turno (la última si hubo corrección). */
async function toneladasTurno(fecha: string, turno: string) {
  const filas = await consultar<{ tanque: string; toneladas: number }>(
    `SELECT m.tanque, m.toneladas FROM mediciones_tanque m
      WHERE m.id = (SELECT x.id FROM mediciones_tanque x WHERE x.tanque = m.tanque AND x.fecha = ? AND x.turno = ?
                     ORDER BY x.id DESC LIMIT 1)`, [fecha, turno]);
  return Object.fromEntries(filas.map((f) => [f.tanque, f.toneladas]));
}

export type BalanceCalculado = ResultadoBalance & {
  fecha: string; desdeUtc: string; hastaUtc: string;
  recepciones: { id: number; placa: string | null; tanque: string; neto_kg: number }[];
  despachos: { id: number; remision: string; producto: string; kg_netos: number }[];
  porTanque: { tanque: string; inicial?: number; final?: number }[];
  pendientesLab: number;
};

/** Balance de un día: de la medición de las 06:00 de `fecha` a la de las 06:00 del día siguiente. */
export async function calcularBalanceDia(fecha: string): Promise<BalanceCalculado> {
  const siguiente = diaSiguiente(fecha);
  const desdeUtc = inicioTurnoUtc(fecha), hastaUtc = inicioTurnoUtc(siguiente);
  const [tanques, inicial, final, recepciones, despachos, pendientes] = await Promise.all([
    tanquesMedidos(),
    toneladasTurno(fecha, TURNO_BALANCE),
    toneladasTurno(siguiente, TURNO_BALANCE),
    consultar<{ id: number; placa: string | null; tanque: string; neto_kg: number }>(
      'SELECT id, placa, tanque, neto_kg FROM recepciones WHERE tanque IS NOT NULL AND creado >= ? AND creado < ? ORDER BY id', [desdeUtc, hastaUtc]),
    // Los despachos solo tienen fecha (sin hora): cuentan los del mismo día.
    consultar<{ id: number; remision: string; producto: string; kg_netos: number }>(
      'SELECT id, remision, producto, kg_netos FROM despachos WHERE fecha = ? ORDER BY id', [fecha]),
    consultar<{ n: number }>(
      'SELECT COUNT(*) AS n FROM recepciones WHERE viaje IS NOT NULL AND tanque IS NULL AND creado >= ? AND creado < ?', [desdeUtc, hastaUtc]),
  ]);
  const entrada: EntradaBalance = {
    tanques, inicial, final,
    entradasKg: recepciones.map((r) => r.neto_kg),
    salidasKg: despachos.map((d) => d.kg_netos),
    salidasSinRegistro: ['transferencias de IFO 380 a la barcaza Opita'],
  };
  const r = balanceDia(entrada);
  const pendientesLab = pendientes[0]?.n ?? 0;
  if (pendientesLab) r.avisos.unshift(`${pendientesLab} recepción(es) del día esperan el resultado del laboratorio: todavía no cuentan como entrada.`);
  return {
    ...r, fecha, desdeUtc, hastaUtc, recepciones, despachos, pendientesLab,
    porTanque: tanques.map((t) => ({ tanque: t, inicial: inicial[t], final: final[t] })),
  };
}

/** Último día con medición de las 06:00 en ese día y en el siguiente (para abrir la pantalla en él). */
export async function ultimoDiaBalanceable(): Promise<string | null> {
  const f = await consultar<{ fecha: string }>(
    `SELECT a.fecha FROM mediciones_tanque a
      WHERE a.turno = ? AND EXISTS (SELECT 1 FROM mediciones_tanque b WHERE b.turno = ? AND b.fecha = date(a.fecha, '+1 day'))
      ORDER BY a.fecha DESC LIMIT 1`, [TURNO_BALANCE, TURNO_BALANCE]);
  return f[0]?.fecha ?? null;
}

// ---------- Portal de transportadoras ----------

export type Transportadora = { id: number; nombre: string; nit: string | null; contacto: string | null; activo: number; ejemplo: number; usuarios: number };
export const transportadoras = () => consultar<Transportadora>(`
  SELECT t.id, t.nombre, t.nit, t.contacto, t.activo, t.ejemplo,
         (SELECT COUNT(*) FROM usuarios u WHERE u.transportadora = t.id AND u.activo = 1) AS usuarios
    FROM transportadoras t ORDER BY t.activo DESC, t.nombre`);

export type UsuarioTransportadora = { id: string; correo: string; nombre: string; activo: number; transportadora: number };
export const usuariosTransportadoras = () => consultar<UsuarioTransportadora>(
  `SELECT id, correo, nombre, activo, transportadora FROM usuarios WHERE rol = 'transportadora' ORDER BY nombre`);

export type DocumentoTransporte = {
  id: number; transportadora: number; empresa: string; tipo: string; sujeto: string; numero: string | null; vence: string; ejemplo: number;
};
/** Documentos de vehículos y conductores, el que vence primero arriba. `empresa`: solo los de una transportadora. */
export const documentosTransporte = (empresa?: number) => consultar<DocumentoTransporte>(`
  SELECT d.id, d.transportadora, t.nombre AS empresa, d.tipo, d.sujeto, d.numero, d.vence, d.ejemplo
    FROM documentos_transporte d JOIN transportadoras t ON t.id = d.transportadora
   WHERE ? IS NULL OR d.transportadora = ?
   ORDER BY d.vence, t.nombre, d.sujeto`, [empresa ?? null, empresa ?? null]);
