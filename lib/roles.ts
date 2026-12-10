// Roles y permisos. Puro (sin Node): lo usan servidor y navegador.

export const ROLES = [
  'admin', 'gerencia', 'comercial', 'logistica', 'recepcion', 'laboratorio', 'produccion', 'despacho',
  'operador', 'porteria', 'transportadora',
] as const;
export type Rol = (typeof ROLES)[number];

export const ETIQUETA_ROL: Record<Rol, string> = {
  admin: 'Administrador', gerencia: 'Gerencia', comercial: 'Comercial', logistica: 'Logística',
  recepcion: 'Recepción', laboratorio: 'Laboratorio', produccion: 'Producción', despacho: 'Despacho',
  operador: 'Operador', porteria: 'Portería', transportadora: 'Transportadora',
};

/** Módulos de la plataforma, en el orden del menú: [ruta, nombre, puntos de automatización]. */
export const MODULOS = [
  ['tablero', 'Tablero', 'AP17'],
  ['comercial', 'Tablero comercial', 'AP17'],
  ['indicadores', 'Indicadores de compra', 'AP2'],
  ['compras', 'Compras', 'AP1·3'],
  ['transporte', 'Transporte y GPS', 'AP4–6'],
  ['recepcion', 'Recepción en planta', 'AP7–11'],
  ['laboratorio', 'Laboratorio', 'AP10'],
  ['inventario', 'Inventario de tanques', 'AP12·13'],
  ['produccion', 'Producción y balance', 'AP14'],
  ['despacho', 'Despacho de nafta', 'AP15·16'],
  ['barcaza', 'Barcaza Opita', 'AP13'],
  ['documentos', 'Documentos y factura', 'AP16'],
  ['flujograma', 'Flujograma y tiempos', 'AP1–17'],
] as const;
export type IdModulo = (typeof MODULOS)[number][0];

/** Menú compacto: los módulos que comparten información se agrupan y quedan como pestañas.
 *  [id del grupo, nombre, [[módulo, nombre de la pestaña], …]]. El icono del grupo es el de su primer módulo. */
export const GRUPOS: readonly (readonly [string, string, readonly (readonly [IdModulo, string])[]])[] = [
  ['inicio', 'Inicio', [['tablero', 'Tablero'], ['comercial', 'Tablero comercial'], ['flujograma', 'Flujograma y tiempos']]],
  ['compra', 'Compras', [['indicadores', 'Mercado y margen'], ['compras', 'Ofertas y órdenes']]],
  ['recepcion', 'Transporte y recepción', [['transporte', 'Transporte y GPS'], ['recepcion', 'Recepción en planta'], ['laboratorio', 'Laboratorio']]],
  ['tanques', 'Tanques y producción', [['inventario', 'Tanques de planta'], ['barcaza', 'Barcaza Opita'], ['produccion', 'Balance de masa']]],
  ['despacho', 'Despacho y factura', [['despacho', 'Despacho de nafta'], ['documentos', 'Documentos y factura']]],
];

export type GrupoMenu = { id: string; nombre: string; pestanas: { ruta: string; nombre: string }[] };

/** Grupos del menú con solo las pestañas que el rol puede ver (los grupos vacíos no salen). */
export function gruposDe(rol: string): GrupoMenu[] {
  return GRUPOS.map(([id, nombre, ps]) => ({
    id, nombre,
    pestanas: ps.filter(([m]) => puedeVer(rol, m)).map(([ruta, n]) => ({ ruta, nombre: n })),
  })).filter((g) => g.pestanas.length > 0);
}

/** Quién puede ENTRAR a cada módulo (admin y gerencia entran a todos). */
const VER: Record<IdModulo, Rol[]> = {
  // La transportadora es externa: solo entra a Transporte (sus viajes), no al tablero interno.
  tablero: ROLES.filter((r) => r !== 'transportadora'),
  flujograma: ROLES.filter((r) => r !== 'transportadora'),
  // Producto en tanque, en tránsito y nominado: lo que comercial necesita para nominar sin llamar a planta.
  comercial: ['comercial', 'despacho'],
  indicadores: ['comercial'],
  compras: ['comercial'],
  transporte: ['comercial', 'logistica', 'transportadora'],
  recepcion: ['recepcion', 'laboratorio', 'logistica', 'porteria'],
  laboratorio: ['laboratorio', 'recepcion', 'produccion', 'operador'],
  inventario: ['recepcion', 'produccion', 'laboratorio', 'operador'],
  produccion: ['produccion', 'laboratorio', 'operador'],
  despacho: ['despacho', 'comercial', 'laboratorio', 'porteria'],
  barcaza: ['produccion', 'despacho', 'operador'],
  documentos: ['despacho', 'comercial'],
};

/** Quién puede ESCRIBIR (acciones de servidor). Quien no figura aquí solo mira. */
export type Accion =
  | 'parametros' | 'oc_enviar' | 'oc_aprobar' | 'oc_programar'
  | 'recepcion' | 'laboratorio' | 'balance' | 'despacho' | 'barcaza' | 'demo_reiniciar'
  | 'medicion'   // nivel de tanques en la medición de turno (6:00 y 18:00)
  | 'viaje'      // registrar el viaje de una mula con su tiquete de origen
  | 'porteria'   // registro de ingreso y salida de vehículos en portería
  | 'reproceso' // cerrar un reproceso de crudo
  | 'novedad'   // reportar una novedad de un viaje en ruta (varado, desvío, retraso, documentos)
  | 'documento' // registrar o renovar documentos de vehículos y conductores (SOAT, póliza, licencia…)
  | 'transportadoras' // registrar transportadoras y crear sus usuarios
  | 'nominacion'; // registrar y actualizar nominaciones de producto (tablero comercial)

const ESCRIBIR: Record<Accion, Rol[]> = {
  parametros: ['comercial'],
  oc_enviar: ['comercial'],
  oc_aprobar: [], // solo gerencia / admin
  oc_programar: ['logistica', 'comercial'],
  recepcion: ['recepcion'],
  laboratorio: ['laboratorio'],
  balance: ['produccion'],
  despacho: ['despacho'],
  barcaza: ['produccion'],
  demo_reiniciar: [], // solo gerencia / admin, y solo con la demo activa
  medicion: ['operador', 'produccion'],
  viaje: ['logistica', 'comercial', 'transportadora'],
  porteria: ['porteria', 'recepcion'],
  reproceso: ['laboratorio', 'produccion'],
  novedad: ['transportadora', 'logistica', 'comercial'],
  documento: ['transportadora', 'logistica', 'comercial'],
  transportadoras: ['logistica'],
  nominacion: ['comercial'],
};

const TODO: Rol[] = ['admin', 'gerencia'];

export const puedeVer = (rol: string, m: IdModulo) =>
  TODO.includes(rol as Rol) || VER[m].includes(rol as Rol);

export const puedeEscribir = (rol: string, a: Accion) =>
  TODO.includes(rol as Rol) || ESCRIBIR[a].includes(rol as Rol);

export const modulosDe = (rol: string) => MODULOS.filter((m) => puedeVer(rol, m[0]));

/** Pantalla de entrada del rol: el primer módulo que puede ver (Tablero para todos los internos). */
export const inicioDe = (rol: string) => '/' + (modulosDe(rol)[0]?.[0] ?? 'tablero');
