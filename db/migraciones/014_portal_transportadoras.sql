-- Portal de transportadoras (KAM-15, segunda parte).
-- 1. Usuario por transportadora: cada empresa queda registrada y sus usuarios quedan atados a ella.
--    Todos los usuarios de una misma empresa ven y reportan los viajes de la empresa (antes, cada
--    usuario solo veía los que él mismo había registrado).
-- 2. Documentos de vehículos y conductores con fecha de vencimiento (SOAT, revisión
--    técnico-mecánica, póliza de hidrocarburos, licencia, curso de mercancías peligrosas).
--    La plataforma avisa los vencidos y los que vencen en 15 días, y no deja cargar un viaje con un
--    documento vencido del vehículo o del conductor (lib/transporte.ts).

CREATE TABLE transportadoras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL UNIQUE,
  nit TEXT,
  contacto TEXT,
  activo INTEGER NOT NULL DEFAULT 1,
  ejemplo INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);

ALTER TABLE usuarios ADD COLUMN transportadora INTEGER REFERENCES transportadoras(id);

-- La transportadora de demostración: la cuenta demo queda atada a ella.
INSERT INTO transportadoras (nombre, nit, contacto, ejemplo) VALUES ('Transportadora (demo)', '900000000-0', 'Despachos · ejemplo', 1);
UPDATE usuarios SET transportadora = (SELECT id FROM transportadoras WHERE nombre = 'Transportadora (demo)')
 WHERE id = 'demo-transportadora';

-- Documentos con vencimiento. «sujeto» es la placa (documentos del vehículo) o la cédula del
-- conductor (documentos del conductor), en mayúsculas y sin espacios.
CREATE TABLE documentos_transporte (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transportadora INTEGER NOT NULL REFERENCES transportadoras(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('soat','tecnomecanica','poliza','licencia','mercancias_peligrosas')),
  sujeto TEXT NOT NULL,
  numero TEXT,
  vence TEXT NOT NULL CHECK (vence GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  ejemplo INTEGER NOT NULL DEFAULT 0,
  creado_por TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Un documento por tipo y sujeto: al renovarlo se actualiza la fecha.
CREATE UNIQUE INDEX documentos_transporte_unico ON documentos_transporte (transportadora, tipo, sujeto);
CREATE INDEX documentos_transporte_vence ON documentos_transporte (vence);

-- Ejemplo para la demostración: un vehículo con el SOAT vencido y otro con la póliza por vencer.
INSERT INTO documentos_transporte (transportadora, tipo, sujeto, numero, vence, ejemplo)
SELECT t.id, d.tipo, d.sujeto, d.numero, date('now', d.dias), 1
  FROM transportadoras t,
       (SELECT 'soat' tipo, 'TRX101' sujeto, 'SOAT-ej-1' numero, '-3 days' dias
        UNION ALL SELECT 'tecnomecanica', 'TRX101', 'RTM-ej-1', '+200 days'
        UNION ALL SELECT 'soat', 'TRX202', 'SOAT-ej-2', '+150 days'
        UNION ALL SELECT 'poliza', 'TRX202', 'POL-ej-2', '+9 days'
        UNION ALL SELECT 'licencia', '1047000000', 'LIC-ej-1', '+400 days') d
 WHERE t.nombre = 'Transportadora (demo)';

-- Cédula del conductor en el viaje, para revisar su licencia y su curso al cargar el viaje.
ALTER TABLE viajes ADD COLUMN conductor_cc TEXT;
