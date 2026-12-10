import { redirect } from 'next/navigation';
import { inicioDe } from '@/lib/roles';
import { usuarioActual } from '@/lib/usuarios';

export default async function Inicio() {
  const u = await usuarioActual();
  redirect(u ? inicioDe(u.rol) : '/login');
}
