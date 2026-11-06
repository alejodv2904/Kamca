import { redirect } from 'next/navigation';
import { usuarioActual } from '@/lib/usuarios';
import LoginPantalla from './LoginPantalla';
import './login.css';

export const metadata = { title: 'Ingreso · KAMCA' };

export default async function Login() {
  if (await usuarioActual()) redirect('/tablero');
  return <LoginPantalla />;
}
