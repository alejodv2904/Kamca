-- KAM-12: laboratorio de crudo con flash point, agua y densidad, por carrotanque y por tanque,
-- destino 101/102 y registro de reprocesos. La tabla analisis_lab (API del despacho) no cambia.

-- Una muestra se toma (estado 'en_analisis') y el resultado llega 1 a 2 días después ('terminada').
-- Destino, conformidad y criterios los fija el servidor (lib/laboratorio.ts); los criterios usados
-- se copian en la fila para que un cambio futuro de criterio no reescriba el pasado.
CREATE TABLE muestras_lab (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  origen TEXT NOT NULL CHECK (origen IN ('carrotanque','tanque')),
  recepcion INTEGER REFERENCES recepciones(id),   -- carrotanque: la recepción, si ya existe (KAM-13)
  placa TEXT,                                     -- carrotanque: placa de la mula
  tanque TEXT REFERENCES tanques(id),             -- tanque muestreado
  tipo_muestra TEXT NOT NULL DEFAULT 'compuesta' CHECK (tipo_muestra IN ('compuesta','fondo','medio','cima','puntual')),
  estado TEXT NOT NULL DEFAULT 'en_analisis' CHECK (estado IN ('en_analisis','terminada')),
  flash_c REAL,
  agua_pct REAL,
  densidad15 REAL,                                -- kg/m³ a 15 °C
  conforme INTEGER,
  destino TEXT REFERENCES tanques(id),            -- 101 en especificación / 102 reproceso
  motivo TEXT,                                    -- por qué no cumple (texto del servidor)
  criterios TEXT,                                 -- JSON con los criterios aplicados
  nota TEXT,
  tomada_por TEXT REFERENCES usuarios(id),
  tomada TEXT NOT NULL DEFAULT (datetime('now')),
  analizada_por TEXT REFERENCES usuarios(id),
  analizada TEXT,
  CHECK ((origen = 'carrotanque' AND (recepcion IS NOT NULL OR placa IS NOT NULL)) OR (origen = 'tanque' AND tanque IS NOT NULL))
);
CREATE INDEX muestras_lab_estado_idx ON muestras_lab (estado, tomada DESC);

-- Un reproceso nace solo cuando una muestra no cumple. Se cierra con una muestra posterior conforme
-- (o con una nota, si se decide otra cosa).
CREATE TABLE reprocesos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  muestra INTEGER NOT NULL UNIQUE REFERENCES muestras_lab(id),
  tanque TEXT NOT NULL REFERENCES tanques(id),     -- adonde va el crudo a reprocesar (102)
  motivo TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto','cerrado')),
  muestra_cierre INTEGER REFERENCES muestras_lab(id),
  nota_cierre TEXT,
  creado TEXT NOT NULL DEFAULT (datetime('now')),
  cerrado_por TEXT REFERENCES usuarios(id),
  cerrado TEXT
);
