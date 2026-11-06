CREATE TABLE usuarios (
  id TEXT PRIMARY KEY,
  correo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('admin','gerencia','comercial','logistica','recepcion','laboratorio','produccion','despacho')),
  clave_hash TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Parámetros vigentes de la calculadora de compra (una sola fila).
CREATE TABLE parametros_compra (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  datos TEXT NOT NULL,
  actualizado_por TEXT REFERENCES usuarios(id),
  actualizado TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE ofertas (
  id TEXT PRIMARY KEY,
  pozo TEXT NOT NULL,
  volumen_bl REAL NOT NULL,
  api TEXT NOT NULL,
  descuento REAL NOT NULL,
  ejemplo INTEGER NOT NULL DEFAULT 1
);

-- estado: 0 borrador, 1 en aprobación, 2 aprobada y firmada, 3 transporte programado
CREATE TABLE ordenes_compra (
  id TEXT PRIMARY KEY,
  oferta TEXT NOT NULL,
  estado INTEGER NOT NULL DEFAULT 0 CHECK (estado BETWEEN 0 AND 3),
  ejemplo INTEGER NOT NULL DEFAULT 1,
  actualizado_por TEXT REFERENCES usuarios(id),
  actualizado TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE mulas (
  id TEXT PRIMARY KEY,
  origen TEXT NOT NULL,
  oc TEXT NOT NULL,
  progreso REAL NOT NULL,
  eta TEXT NOT NULL,
  estado_clase TEXT NOT NULL,
  estado_txt TEXT NOT NULL,
  ejemplo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE recepciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  llegada TEXT,
  docs_ok INTEGER NOT NULL,
  sellos TEXT NOT NULL,
  sellos_ok INTEGER NOT NULL,
  lleno_kg REAL NOT NULL,
  tara_kg REAL NOT NULL,
  neto_kg REAL NOT NULL,
  galones REAL NOT NULL,
  api REAL NOT NULL,
  tolerancia REAL NOT NULL,
  cumple_spec INTEGER NOT NULL,
  esperado_kg REAL NOT NULL,
  dif_pct REAL NOT NULL,
  concilia_ok INTEGER NOT NULL,
  usuario TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE despachos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha TEXT NOT NULL,
  cliente TEXT NOT NULL,
  producto TEXT NOT NULL,
  remision TEXT NOT NULL,
  guia TEXT,
  galones REAL NOT NULL,
  kg_netos REAL NOT NULL,
  api REAL NOT NULL,
  base_60f INTEGER NOT NULL DEFAULT 1,
  documentos_generados INTEGER NOT NULL DEFAULT 0,
  real INTEGER NOT NULL DEFAULT 0,
  usuario TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE barcaza_tanques (
  t TEXT PRIMARY KEY,
  cap REAL NOT NULL,
  toneladas REAL NOT NULL,
  api REAL NOT NULL,
  densidad_usada REAL,
  texto_usado TEXT,
  ejemplo INTEGER NOT NULL DEFAULT 1,
  actualizado TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE analisis_lab (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  producto TEXT NOT NULL,
  color TEXT NOT NULL,
  api REAL NOT NULL,
  temp_f REAL NOT NULL,
  api_min REAL NOT NULL,
  api_max REAL NOT NULL,
  conforme INTEGER NOT NULL,
  usuario TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE balances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inicial REAL NOT NULL,
  entradas REAL NOT NULL,
  salidas REAL NOT NULL,
  final REAL NOT NULL,
  merma REAL NOT NULL,
  merma_pct REAL NOT NULL,
  usuario TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario TEXT,
  accion TEXT NOT NULL,
  detalle TEXT,
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
