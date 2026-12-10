import { redirect } from 'next/navigation';
import { usuarioActual } from '@/lib/usuarios';
import { consultar } from '@/lib/db';
import { accesoDirectoActivo } from '@/lib/acceso';
import { ETIQUETA_ROL, inicioDe, type Rol } from '@/lib/roles';
import LoginPantalla from './LoginPantalla';
import './login.css';

export const metadata = { title: 'Ingreso · KAMCA' };

export default async function Login() {
  const u = await usuarioActual();
  if (u) redirect(inicioDe(u.rol));
  let cuentas: { id: string; nombre: string; rol: string }[] = [];
  if (accesoDirectoActivo()) {
    const filas = await consultar<{ id: string; nombre: string; rol: Rol }>(
      'SELECT id, nombre, rol FROM usuarios WHERE activo = 1 ORDER BY nombre'
    );
    cuentas = filas.map((f) => ({ id: f.id, nombre: f.nombre, rol: ETIQUETA_ROL[f.rol] ?? f.rol }));
  }
  return <LoginPantalla cuentas={cuentas} />;
}
