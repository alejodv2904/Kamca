import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { consultarUna } from './db';
import { COOKIE_SESION, verificarToken } from './sesion';
import { inicioDe, puedeEscribir, puedeVer, type Accion, type IdModulo, type Rol } from './roles';

export type Usuario = { id: string; correo: string; nombre: string; rol: Rol };

/** El usuario de la petición, comprobado contra la base (no solo contra la cookie). */
export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const sesion = await verificarToken((await cookies()).get(COOKIE_SESION)?.value);
  if (!sesion) return null;
  const u = await consultarUna<Usuario & { activo: number }>(
    'SELECT id, correo, nombre, rol, activo FROM usuarios WHERE id = ?', [sesion.id]
  );
  return u && u.activo ? { id: u.id, correo: u.correo, nombre: u.nombre, rol: u.rol } : null;
});

/** Para páginas: sin sesión va al ingreso; sin permiso sobre el módulo, a la pantalla de entrada de su rol. */
export async function exigirModulo(modulo: IdModulo): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u) redirect('/login');
  if (!puedeVer(u.rol, modulo)) redirect(inicioDe(u.rol) + '?sin-permiso=' + modulo);
  return u;
}

/** Para acciones de servidor: lanza si la persona no puede escribir. */
export async function exigirEscritura(accion: Accion): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u) throw new Error('Sesión vencida. Ingrese de nuevo.');
  if (!puedeEscribir(u.rol, accion)) throw new Error('Su rol no puede hacer esto.');
  return u;
}

/** Como exigirEscritura, pero devuelve el motivo en vez de lanzar: así la pantalla
 *  muestra «Sesión vencida…» junto al botón en lugar de caer en la página de error. */
export async function permisoEscritura(accion: Accion): Promise<{ usuario: Usuario } | { error: string }> {
  try {
    return { usuario: await exigirEscritura(accion) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No se pudo comprobar el permiso.' };
  }
}
