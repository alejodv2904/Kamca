import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Shell from '@/components/Shell';
import { ETIQUETA_ROL, modulosDe } from '@/lib/roles';
import { usuarioActual } from '@/lib/usuarios';
import { COOKIE_TEMA, leerTema } from '@/lib/tema';

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const u = await usuarioActual();
  if (!u) redirect('/login');
  const modulos = modulosDe(u.rol).map(([ruta, nombre, ap]) => ({ ruta, nombre, ap }));
  const tema = leerTema((await cookies()).get(COOKIE_TEMA)?.value);
  return <Shell modulos={modulos} nombre={u.nombre} rol={ETIQUETA_ROL[u.rol]} tema={tema}>{children}</Shell>;
}
