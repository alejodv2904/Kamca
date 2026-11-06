import 'server-only';
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import { promisify } from 'node:util';

// Contraseñas con scrypt (incluido en Node). Formato guardado:
//   scrypt:N:r:p:<sal hex>:<derivada hex>
const scryptAsync = promisify(scrypt) as (
  clave: string, sal: Buffer, largo: number, opciones: ScryptOptions
) => Promise<Buffer>;

const N = 16384, R = 8, P = 1, LARGO = 64;

export async function cifrarClave(clave: string): Promise<string> {
  const sal = randomBytes(16);
  const d = await scryptAsync(clave.normalize('NFKC'), sal, LARGO, { N, r: R, p: P });
  return ['scrypt', N, R, P, sal.toString('hex'), d.toString('hex')].join(':');
}

export async function verificarClave(clave: string, almacenado: string | null): Promise<boolean> {
  if (!almacenado) return false;
  const partes = almacenado.split(':');
  if (partes.length !== 6 || partes[0] !== 'scrypt') return false;
  const [, n, r, p, salHex, dHex] = partes;
  const esperada = Buffer.from(dHex, 'hex');
  try {
    const calculada = await scryptAsync(clave.normalize('NFKC'), Buffer.from(salHex, 'hex'), esperada.length, {
      N: Number(n), r: Number(r), p: Number(p),
    });
    return calculada.length === esperada.length && timingSafeEqual(calculada, esperada);
  } catch {
    return false;
  }
}
