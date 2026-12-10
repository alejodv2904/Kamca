-- KAM-14: roles «operador» y «porteria». SQLite no deja cambiar un CHECK con ALTER,
-- así que se reconstruye `usuarios`: se respalda, se borra, se vuelve a crear con el CHECK
-- ampliado y se reinsertan las filas. Las demás tablas apuntan a usuarios(id) por nombre y
-- no cambian; defer_foreign_keys (válido dentro de la transacción de lib/migrar.ts) pospone
-- la comprobación de llaves al COMMIT, cuando las mismas filas ya están de vuelta.
PRAGMA defer_foreign_keys = ON;
CREATE TABLE usuarios_respaldo AS SELECT * FROM usuarios;
DROP TABLE usuarios;
CREATE TABLE usuarios (
  id TEXT PRIMARY KEY,
  correo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('admin','gerencia','comercial','logistica','recepcion','laboratorio','produccion','despacho','operador','porteria')),
  clave_hash TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO usuarios (id, correo, nombre, rol, clave_hash, activo, creado)
  SELECT id, correo, nombre, rol, clave_hash, activo, creado FROM usuarios_respaldo;
DROP TABLE usuarios_respaldo;

-- Cuentas del acceso directo (demostración), como las demás: solo entran con el clic.
INSERT OR IGNORE INTO usuarios (id, correo, nombre, rol, clave_hash) VALUES
 ('demo-operador', 'operador@kamca.test', 'Operador', 'operador', '!'),
 ('demo-porteria', 'porteria@kamca.test', 'Portería', 'porteria', '!');
