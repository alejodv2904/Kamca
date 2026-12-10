-- Tablero comercial: producto en tanque, en tránsito y nominado.
-- Una nominación es el volumen que un cliente pide para una ventana de fechas (nafta por mulas,
-- IFO 380 por la barcaza). Comercial la registra y la lleva de «nominada» a «confirmada» y a
-- «cumplida» (o «cancelada»). Lo nominado pendiente (nominada + confirmada) se descuenta de lo que
-- hay en tanque para saber cuánto queda libre para nominar.
CREATE TABLE nominaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente TEXT NOT NULL,
  producto TEXT NOT NULL CHECK (producto IN ('nafta','ifo380')),
  cantidad_bl REAL NOT NULL CHECK (cantidad_bl > 0),
  desde TEXT NOT NULL,
  hasta TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'nominada' CHECK (estado IN ('nominada','confirmada','cumplida','cancelada')),
  referencia TEXT,
  nota TEXT,
  ejemplo INTEGER NOT NULL DEFAULT 0,
  creado_por TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado TEXT,
  CHECK (hasta >= desde)
);
CREATE INDEX nominaciones_estado_idx ON nominaciones (estado, desde);

-- Ejemplo para la demostración.
INSERT INTO nominaciones (cliente, producto, cantidad_bl, desde, hasta, estado, referencia, ejemplo) VALUES
 ('QUIMSAM Químicos SAS', 'nafta', 1500, date('now', '+2 days'), date('now', '+9 days'), 'confirmada', 'NOM-ej-01', 1),
 ('Cliente IFO (ejemplo)', 'ifo380', 4000, date('now', '+5 days'), date('now', '+12 days'), 'nominada', 'NOM-ej-02', 1);
