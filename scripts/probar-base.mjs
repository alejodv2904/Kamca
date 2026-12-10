// Prueba la base real antes de conectarla en Vercel (o después, para revisarla).
//   KAMCA_DB_URL=libsql://... KAMCA_DB_TOKEN=... npm run probar-base
// 1. Se conecta y mide cuánto tarda.  2. Aplica las migraciones que falten (como el servidor al arrancar).
// 3. Revisa que estén las tablas y los datos base.  4. Escribe y borra una fila dentro de una
//    transacción que se deshace (no deja rastro).  5. Avisa lo que falta para usarla con datos reales.
import { createClient } from '@libsql/client';
import { readdirSync } from 'node:fs';

const url = process.env.KAMCA_DB_URL?.trim();
const token = process.env.KAMCA_DB_TOKEN?.trim();
let fallas = 0, avisos = 0;
const ok = (t) => console.log('OK     ' + t);
const falla = (t) => { fallas++; console.log('FALLA  ' + t); };
const aviso = (t) => { avisos++; console.log('AVISO  ' + t); };

if (!url) { console.error('Falta KAMCA_DB_URL (la URL libsql:// de Turso). Vea README, «Pasar a la base real».'); process.exit(1); }
if (url.startsWith('file:')) aviso(`KAMCA_DB_URL es un archivo local (${url}): sirve para probar, no es la base real.`);
else if (!token) aviso('Falta KAMCA_DB_TOKEN: Turso lo pide para conectarse.');

const db = createClient({ url, authToken: token });
try {
  const t0 = Date.now();
  await db.execute('SELECT 1');
  ok(`conexión (${Date.now() - t0} ms)`);
} catch (e) {
  falla('no se pudo conectar: ' + (e?.message ?? e));
  process.exit(1);
}

// Migraciones: mismo script que `npm run migrar`, con las mismas variables.
await import('./migrar.mjs');
const hechas = new Set((await db.execute('SELECT nombre FROM migraciones')).rows.map((r) => r.nombre));
const archivos = readdirSync('db/migraciones').filter((f) => f.endsWith('.sql'));
const faltan = archivos.filter((f) => !hechas.has(f));
faltan.length ? falla('migraciones sin aplicar: ' + faltan.join(', ')) : ok(`${archivos.length} migraciones aplicadas`);

const tablas = new Set((await db.execute("SELECT name FROM sqlite_master WHERE type = 'table'")).rows.map((r) => r.name));
const necesarias = ['usuarios', 'auditoria', 'tanques', 'aforo_tanque', 'mediciones_tanque', 'viajes', 'recepciones', 'muestras_lab',
  'reprocesos', 'despachos', 'transportadoras', 'documentos_transporte', 'nominaciones'];
const sinTabla = necesarias.filter((t) => !tablas.has(t));
sinTabla.length ? falla('faltan tablas: ' + sinTabla.join(', ')) : ok('tablas principales');

const n = async (sql) => Number((await db.execute(sql)).rows[0]?.n ?? 0);
const tanques = await n('SELECT COUNT(*) n FROM tanques');
const aforo = await n('SELECT COUNT(*) n FROM aforo_tanque');
tanques >= 8 && aforo >= 6 ? ok(`${tanques} tanques y ${aforo} tablas de aforo`) : falla(`tanques (${tanques}) o tablas de aforo (${aforo}) incompletos`);
const capacidad = await n('SELECT SUM(capacidad_nominal_bl) n FROM tanques');
capacidad === 20000 ? ok('capacidad de planta 20.000 bl') : aviso(`capacidad de planta ${capacidad} bl (se esperaban 20.000)`);

// Escritura de prueba: se deshace al final, no queda nada en la base.
try {
  const tx = await db.transaction('write');
  await tx.execute({ sql: 'INSERT INTO auditoria (usuario, accion, detalle) VALUES (NULL, ?, ?)', args: ['prueba_base', 'probar-base.mjs'] });
  const leida = await tx.execute("SELECT COUNT(*) n FROM auditoria WHERE accion = 'prueba_base'");
  await tx.rollback();
  tx.close();
  Number(leida.rows[0].n) > 0 ? ok('escribe y lee (prueba deshecha)') : falla('escribió pero no pudo leer');
} catch (e) {
  falla('no se pudo escribir: ' + (e?.message ?? e));
}

// Lo que falta para usarla con datos reales.
const conClave = await n("SELECT COUNT(*) n FROM usuarios WHERE activo = 1 AND clave_hash LIKE 'scrypt:%' AND rol IN ('admin','gerencia')");
conClave ? ok(`${conClave} usuario(s) de administración o gerencia con clave`) : aviso('no hay administrador con clave: cree uno con `npm run crear-admin` (mismas variables).');
const ejemplo = await n("SELECT (SELECT COUNT(*) FROM ordenes_compra WHERE ejemplo = 1) + (SELECT COUNT(*) FROM nominaciones WHERE ejemplo = 1) + (SELECT COUNT(*) FROM documentos_transporte WHERE ejemplo = 1) n");
if (ejemplo) aviso(`${ejemplo} filas de ejemplo (órdenes, nominaciones, documentos): se ven marcadas «ejemplo» en la plataforma.`);
if (process.env.KAMCA_ACCESO_DIRECTO !== '0') aviso('en Vercel ponga KAMCA_ACCESO_DIRECTO=0: con el acceso directo cualquiera entra sin clave.');

db.close();
console.log(`\n${fallas ? `${fallas} falla(s)` : 'Base lista'}${avisos ? ` · ${avisos} aviso(s)` : ''}.`);
process.exitCode = fallas ? 1 : 0;
