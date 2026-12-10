-- KAM-13: cadena del crudo conectada: orden de compra → viaje (mula) → llegada en portería →
-- muestra de laboratorio → recepción → tanque (inventario) → balance automático.

-- Viaje de una mula con crudo de una orden de compra. La tabla «mulas» sigue siendo la vista
-- de ejemplo del GPS; esta es el registro de negocio. Tiquete de origen: galones, API, kg y sellos.
CREATE TABLE viajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  oc TEXT NOT NULL REFERENCES ordenes_compra(id),
  placa TEXT NOT NULL,
  conductor TEXT,
  galones_origen REAL NOT NULL,
  api_origen REAL NOT NULL,
  kg_origen REAL,
  sellos TEXT NOT NULL DEFAULT '[]',   -- JSON: números de sello del tiquete de origen
  estado TEXT NOT NULL DEFAULT 'en_ruta' CHECK (estado IN ('en_ruta','en_planta','recibido')),
  llegada TEXT,                        -- UTC, la registra portería
  creado_por TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now')),
  llegada_por TEXT REFERENCES usuarios(id)
);
CREATE INDEX viajes_estado_idx ON viajes (estado, creado DESC);

-- La recepción se ata a su viaje (una por viaje) y al tanque que fija el laboratorio
-- (101 si cumple, 102 si no). tanque NULL = descargada, pendiente del resultado del laboratorio.
ALTER TABLE recepciones ADD COLUMN viaje INTEGER REFERENCES viajes(id);
ALTER TABLE recepciones ADD COLUMN placa TEXT;
ALTER TABLE recepciones ADD COLUMN tanque TEXT REFERENCES tanques(id);
ALTER TABLE recepciones ADD COLUMN muestra INTEGER REFERENCES muestras_lab(id);
CREATE UNIQUE INDEX recepciones_viaje_unico ON recepciones (viaje) WHERE viaje IS NOT NULL;

-- La muestra de un carrotanque puede tomarse antes de cerrar la recepción: se ata al viaje.
ALTER TABLE muestras_lab ADD COLUMN viaje INTEGER REFERENCES viajes(id);

-- Balance automático: el día (de 06:00 a 06:00 del día siguiente) y el detalle del cálculo.
ALTER TABLE balances ADD COLUMN fecha TEXT;
ALTER TABLE balances ADD COLUMN automatico INTEGER NOT NULL DEFAULT 0;
ALTER TABLE balances ADD COLUMN detalle TEXT;
