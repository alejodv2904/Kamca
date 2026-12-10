import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Shell from '@/components/Shell';
import { accesoDirectoActivo } from '@/lib/acceso';
import { ETIQUETA_ROL, gruposDe, puedeEscribir } from '@/lib/roles';
import { COOKIE_LATERAL, COOKIE_TEMA, leerPlegado, leerTema } from '@/lib/tema';
import { usuarioActual } from '@/lib/usuarios';

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const u = await usuarioActual();
  if (!u) redirect('/login');
  const reiniciar = accesoDirectoActivo() && puedeEscribir(u.rol, 'demo_reiniciar');
  const galletas = await cookies();
  const tema = leerTema(galletas.get(COOKIE_TEMA)?.value);
  const plegado = leerPlegado(galletas.get(COOKIE_LATERAL)?.value);
  return (
    <Shell grupos={gruposDe(u.rol)} nombre={u.nombre} rol={ETIQUETA_ROL[u.rol]} reiniciar={reiniciar} tema={tema} plegado={plegado}>
      {children}
    </Shell>
  );
}
