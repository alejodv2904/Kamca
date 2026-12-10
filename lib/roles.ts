// Roles y permisos. Puro (sin Node): lo usan servidor y navegador.

export const ROLES = [
  'admin', 'gerencia', 'comercial', 'logistica', 'recepcion', 'laboratorio', 'produccion', 'despacho',
  'operador', 'porteria',
] as const;
export type Rol = (typeof ROLES)[number];

export const ETIQUETA_ROL: Record<Rol, string> = {
  admin: 'Administrador', gerencia: 'Gerencia', comercial: 'Comercial', logistica: 'Logística',
  recepcion: 'Recepción', laboratorio: 'Laboratorio', produccion: 'Producción', despacho: 'Despacho',
  operador: 'Operador', porteria: 'Portería',
};

/** Módulos de la plataforma, en el orden del menú: [ruta, nombre, puntos de automatización]. */
export const MODULOS = [
  ['tablero', 'Tablero', 'AP17'],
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

/** Quién puede ENTRAR a cada módulo (admin y gerencia entran a todos). */
const VER: Record<IdModulo, Rol[]> = {
  tablero: [...ROLES],
  flujograma: [...ROLES],
  indicadores: ['comercial'],
  compras: ['comercial'],
  transporte: ['comercial', 'logistica'],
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
  | 'reproceso'; // cerrar un reproceso de crudo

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
  viaje: ['logistica', 'comercial'],
  porteria: ['porteria', 'recepcion'],
  reproceso: ['laboratorio', 'produccion'],
};

const TODO: Rol[] = ['admin', 'gerencia'];

export const puedeVer = (rol: string, m: IdModulo) =>
  TODO.includes(rol as Rol) || VER[m].includes(rol as Rol);

export const puedeEscribir = (rol: string, a: Accion) =>
  TODO.includes(rol as Rol) || ESCRIBIR[a].includes(rol as Rol);

export const modulosDe = (rol: string) => MODULOS.filter((m) => puedeVer(rol, m[0]));
