-- KAM-11: tanques reales de la planta Mamonal (visita del 10-dic-2026), tabla de aforo y
-- mediciones de turno. Reemplaza a los tanques de ejemplo (TK-C1, TK-C2, TK-N1, TK-I1).

CREATE TABLE tanques (
  id TEXT PRIMARY KEY,                 -- número de tanque tal como lo llama la planta: '101'
  nombre TEXT NOT NULL,
  rol_planta TEXT NOT NULL CHECK (rol_planta IN ('crudo_especificacion','crudo_reproceso','nafta','proceso','sedimentos')),
  obs_excel TEXT,                      -- columna OBS del Excel de Kamca, tal cual
  capacidad_nominal_bl REAL,           -- NULL = por confirmar (solo se conoce la de los tanques 101 y 102)
  -- Cómo resta el Excel el agua de fondo:
  --   'volumen' → aforo(altura total) − aforo(altura de agua)   (hojas 101, 102, 103, 104, 105)
  --   'altura'  → aforo(altura total − altura de agua)          (hojas 111 y 112)
  metodo_agua TEXT NOT NULL DEFAULT 'volumen' CHECK (metodo_agua IN ('volumen','altura')),
  activo INTEGER NOT NULL DEFAULT 1,   -- 0 = no se mide (sin tabla de aforo o fuera de servicio)
  por_confirmar INTEGER NOT NULL DEFAULT 0,
  nota TEXT,
  orden INTEGER NOT NULL
);

-- Una fila por tanque: bbl es un arreglo JSON; el índice i corresponde a mm_inicial + i * paso_mm.
CREATE TABLE aforo_tanque (
  tanque TEXT PRIMARY KEY REFERENCES tanques(id),
  mm_inicial INTEGER NOT NULL DEFAULT 0,
  paso_mm INTEGER NOT NULL DEFAULT 1,
  bbl TEXT NOT NULL
);

-- Medición de nivel (a mano, 6:00 y 18:00: las señales no llegan al SCADA). Las cifras de
-- barriles y toneladas las calcula el servidor con lib/inventario.ts; no se confía en el navegador.
-- Una corrección es una fila nueva: la vigente es la última de cada (tanque, fecha, turno).
CREATE TABLE mediciones_tanque (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanque TEXT NOT NULL REFERENCES tanques(id),
  fecha TEXT NOT NULL,                 -- día de Colombia, AAAA-MM-DD
  turno TEXT CHECK (turno IN ('06:00','18:00')),  -- NULL = fuera de turno / dato importado
  altura_mm INTEGER NOT NULL,          -- altura total de producto
  agua_mm INTEGER NOT NULL DEFAULT 0,  -- altura de agua de fondo
  api REAL NOT NULL,
  temp_f REAL NOT NULL,
  vcf REAL NOT NULL,
  bbl_brutos REAL NOT NULL,
  bbl_netos REAL NOT NULL,
  toneladas REAL NOT NULL,
  origen TEXT NOT NULL DEFAULT 'plataforma',      -- 'plataforma' | 'excel_09dic'
  usuario TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX mediciones_tanque_idx ON mediciones_tanque (tanque, fecha DESC, id DESC);

INSERT INTO tanques (id, nombre, rol_planta, obs_excel, capacidad_nominal_bl, metodo_agua, activo, por_confirmar, nota, orden) VALUES
 ('101', 'Tanque 101', 'crudo_especificacion', 'BASE PARA IFO', 8000, 'volumen', 1, 0, NULL, 1),
 ('102', 'Tanque 102', 'crudo_reproceso', 'ALBERTA-TAPIR-CARRIZALES-MATEGUAFA', 8000, 'volumen', 1, 0, NULL, 2),
 ('103', 'Tanque 103', 'nafta', 'NAFTA OSCURA', NULL, 'volumen', 1, 0, NULL, 3),
 ('104', 'Tanque 104', 'nafta', 'NAFTA AMARILLA', NULL, 'volumen', 1, 0, NULL, 4),
 ('105', 'Tanque 105', 'nafta', 'NAFTA NEGRA', NULL, 'volumen', 1, 1,
  'Por confirmar con René (KAM-19): el informe lo da en mantenimiento, el Excel lo trae con nafta negra.', 5),
 ('110', 'Tanque 110', 'sedimentos', NULL, NULL, 'volumen', 0, 1,
  'Tanque de sedimentos. No aparece en el Excel ni tiene tabla de aforo: no se mide hasta confirmarlo (KAM-19).', 6),
 ('111', 'Tanque 111', 'proceso', 'BASE PARA IFO', NULL, 'altura', 1, 1,
  'El Excel resta el agua por altura (no por volumen) en 111 y 112: confirmar que es intencional.', 7),
 ('112', 'Tanque 112', 'proceso', 'BASE PARA IFO PARA REPROCESSO', NULL, 'altura', 1, 1,
  'El Excel resta el agua por altura (no por volumen) en 111 y 112: confirmar que es intencional.', 8);
