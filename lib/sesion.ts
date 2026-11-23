import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { accesoDirectoActivo } from './acceso';

// Sesión: JWT firmado en una cookie HttpOnly. Solo lleva id y rol; el resto se
// consulta en la base (lib/usuarios.ts), así que quitar el acceso a alguien
// surte efecto en la siguiente petición.

export const COOKIE_SESION = 'sesion_kamca';
const HORAS = 10;

export type Sesion = { id: string; rol: string };

function llave(): Uint8Array {
  let s = process.env.SESSION_SECRET?.trim();
  // Sin SESSION_SECRET y con el acceso directo activo (demostración): clave de respaldo.
  if (!s && accesoDirectoActivo()) s = 'kamca-demostracion-sin-secreto-0123456789';
  if (!s) throw new Error('Falta SESSION_SECRET (ver .env.example).');
  return new TextEncoder().encode(s);
}

export async function firmarSesion(sesion: Sesion): Promise<{ token: string; vence: Date }> {
  const vence = new Date(Date.now() + HORAS * 3600_000);
  const token = await new SignJWT({ id: sesion.id, rol: sesion.rol })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(vence)
    .sign(llave());
  return { token, vence };
}

export async function verificarToken(token: string | undefined): Promise<Sesion | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, llave(), { algorithms: ['HS256'] });
    const { id, rol } = payload as Record<string, unknown>;
    return typeof id === 'string' && typeof rol === 'string' ? { id, rol } : null;
  } catch {
    return null;
  }
}

export const opcionesCookie = (vence: Date) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  expires: vence,
  path: '/',
});
