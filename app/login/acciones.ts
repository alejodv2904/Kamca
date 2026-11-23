'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { auditar, consultarUna } from '@/lib/db';
import { verificarClave } from '@/lib/claves';
import { accesoDirectoActivo } from '@/lib/acceso';
import { COOKIE_SESION, firmarSesion, opcionesCookie } from '@/lib/sesion';

export type EstadoLogin = { error?: string; ok?: boolean; nombre?: string };

// Hash de relleno para que el tiempo de respuesta no delate si el correo existe.
const RELLENO = 'scrypt:16384:8:1:00000000000000000000000000000000:' + '00'.repeat(64);

export async function ingresar(_: EstadoLogin, datos: FormData): Promise<EstadoLogin> {
  const correo = String(datos.get('correo') ?? '').trim().toLowerCase();
  const clave = String(datos.get('clave') ?? '');
  const u = await consultarUna<{ id: string; rol: string; nombre: string; clave_hash: string; activo: number }>(
    'SELECT id, rol, nombre, clave_hash, activo FROM usuarios WHERE correo = ?', [correo]
  );
  const ok = await verificarClave(clave, u?.clave_hash ?? RELLENO);
  if (!u || !u.activo || !ok) {
    await auditar(null, 'login_fallido', correo);
    return { error: 'Correo o clave incorrectos.' };
  }
  const { token, vence } = await firmarSesion({ id: u.id, rol: u.rol });
  (await cookies()).set(COOKIE_SESION, token, opcionesCookie(vence));
  await auditar(u.id, 'login');
  // La pantalla de ingreso reproduce su animación de bienvenida y luego navega.
  return { ok: true, nombre: u.nombre };
}

/** Acceso directo (demostración): entrar con un clic, sin clave. */
export async function ingresarDirecto(id: string): Promise<EstadoLogin> {
  if (!accesoDirectoActivo()) return { error: 'El acceso directo está desactivado.' };
  const u = await consultarUna<{ id: string; rol: string; nombre: string; activo: number }>(
    'SELECT id, rol, nombre, activo FROM usuarios WHERE id = ?', [String(id)]
  );
  if (!u || !u.activo) return { error: 'Usuario no disponible.' };
  const { token, vence } = await firmarSesion({ id: u.id, rol: u.rol });
  (await cookies()).set(COOKIE_SESION, token, opcionesCookie(vence));
  await auditar(u.id, 'login_directo');
  return { ok: true, nombre: u.nombre };
}

export async function salir() {
  (await cookies()).delete(COOKIE_SESION);
  redirect('/login');
}
