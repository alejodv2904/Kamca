// Crea (o actualiza la clave de) un usuario.
//   npm run crear-admin                      → pide correo, nombre y clave por teclado
//   npm run crear-usuario -- <rol>           → igual, con otro rol
// La clave se escribe sin eco; no queda en el historial ni en ningún archivo.
// Solo para automatizar (pruebas): KAMCA_CLAVE=... en el entorno.
import { createClient } from '@libsql/client';
import { randomBytes, randomUUID, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import readline from 'node:readline';

const ROLES = ['admin', 'gerencia', 'comercial', 'logistica', 'recepcion', 'laboratorio', 'produccion', 'despacho'];
const rol = process.argv[2] || 'admin';
if (!ROLES.includes(rol)) { console.error('Rol inválido. Opciones:', ROLES.join(', ')); process.exit(1); }

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const preguntar = (q) => new Promise((r) => rl.question(q, r));
function preguntarOculto(q) {
  return new Promise((resolve) => {
    process.stdout.write(q);
    const escribir = rl._writeToOutput;
    rl._writeToOutput = () => {};
    rl.question('', (v) => { rl._writeToOutput = escribir; process.stdout.write('\n'); resolve(v); });
  });
}

const correo = (process.env.KAMCA_CORREO || await preguntar('Correo: ')).trim().toLowerCase();
const nombre = (process.env.KAMCA_NOMBRE || await preguntar('Nombre: ')).trim();
const clave = process.env.KAMCA_CLAVE || await preguntarOculto('Clave (mínimo 10 caracteres): ');
if (!process.env.KAMCA_CLAVE) {
  const otra = await preguntarOculto('Repita la clave: ');
  if (otra !== clave) { console.error('No coinciden.'); process.exit(1); }
}
rl.close();
if (!correo.includes('@') || !nombre || clave.length < 10) { console.error('Datos inválidos (clave de al menos 10 caracteres).'); process.exit(1); }

const sal = randomBytes(16);
const d = await promisify(scrypt)(clave.normalize('NFKC'), sal, 64, { N: 16384, r: 8, p: 1 });
const hash = ['scrypt', 16384, 8, 1, sal.toString('hex'), d.toString('hex')].join(':');

const db = createClient({ url: process.env.KAMCA_DB_URL?.trim() || 'file:data/kamca.sqlite', authToken: process.env.KAMCA_DB_TOKEN?.trim() });
await db.execute({
  sql: `INSERT INTO usuarios (id, correo, nombre, rol, clave_hash) VALUES (?,?,?,?,?)
        ON CONFLICT(correo) DO UPDATE SET nombre = excluded.nombre, rol = excluded.rol, clave_hash = excluded.clave_hash, activo = 1`,
  args: [randomUUID(), correo, nombre, rol, hash],
});
console.log(`Listo: ${correo} (${rol}).`);
