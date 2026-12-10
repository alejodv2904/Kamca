import { redirect } from 'next/navigation';
import Shell from '@/components/Shell';
import { accesoDirectoActivo } from '@/lib/acceso';
import { ETIQUETA_ROL, modulosDe, puedeEscribir } from '@/lib/roles';
import { usuarioActual } from '@/lib/usuarios';

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const u = await usuarioActual();
  if (!u) redirect('/login');
  const modulos = modulosDe(u.rol).map(([ruta, nombre, ap]) => ({ ruta, nombre, ap }));
  const reiniciar = accesoDirectoActivo() && puedeEscribir(u.rol, 'demo_reiniciar');
  return <Shell modulos={modulos} nombre={u.nombre} rol={ETIQUETA_ROL[u.rol]} reiniciar={reiniciar}>{children}</Shell>;
}
