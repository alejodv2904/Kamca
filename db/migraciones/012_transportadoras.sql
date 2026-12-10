-- KAM-15 (visita a planta, 10-DIC-2026): las transportadoras reportan en la plataforma de KAMCA.
-- En la visita, planta contó que las transportadoras reportan mulas que no son de KAMCA o que no
-- vienen a Mamonal, y ubicaciones falsas. Cada transportadora tendrá su propio usuario, cargará el
-- manifiesto de cada viaje (origen y destino) y reportará novedades en ruta. Lo que no viene para la
-- planta no se puede cargar (la validación está en transporte/acciones.ts).

-- Rol «transportadora». Mismo procedimiento que 006: SQLite no deja cambiar un CHECK con ALTER.
PRAGMA defer_foreign_keys = ON;
CREATE TABLE usuarios_respaldo AS SELECT * FROM usuarios;
DROP TABLE usuarios;
CREATE TABLE usuarios (
  id TEXT PRIMARY KEY,
  correo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('admin','gerencia','comercial','logistica','recepcion','laboratorio','produccion','despacho','operador','porteria','transportadora')),
  clave_hash TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO usuarios (id, correo, nombre, rol, clave_hash, activo, creado)
  SELECT id, correo, nombre, rol, clave_hash, activo, creado FROM usuarios_respaldo;
DROP TABLE usuarios_respaldo;

-- Cuenta del acceso directo (demostración). El nombre del usuario es el de la transportadora.
INSERT OR IGNORE INTO usuarios (id, correo, nombre, rol, clave_hash) VALUES
 ('demo-transportadora', 'transportadora@kamca.test', 'Transportadora (demo)', 'transportadora', '!');

-- Manifiesto de carga del viaje: quién transporta, número, origen y destino.
ALTER TABLE viajes ADD COLUMN transportadora TEXT;
ALTER TABLE viajes ADD COLUMN manifiesto TEXT;
ALTER TABLE viajes ADD COLUMN origen_carga TEXT;
ALTER TABLE viajes ADD COLUMN destino_carga TEXT;
CREATE UNIQUE INDEX viajes_manifiesto_unico ON viajes (transportadora, manifiesto) WHERE manifiesto IS NOT NULL;

-- Novedades en ruta: vehículo varado, desvío del corredor, retraso, documentos vencidos.
CREATE TABLE novedades_viaje (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  viaje INTEGER NOT NULL REFERENCES viajes(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('varado','desvio','retraso','documentos','otro')),
  detalle TEXT,
  creado_por TEXT REFERENCES usuarios(id),
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX novedades_viaje_idx ON novedades_viaje (viaje, id DESC);
