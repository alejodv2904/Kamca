import { redirect } from 'next/navigation';
import { Cabecera } from '@/components/ui';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Formulario from '../Formulario';

export const metadata = { title: 'Nuevo despacho · KAMCA' };

export default async function NuevoDespacho() {
  const u = await exigirModulo('despacho');
  if (!puedeEscribir(u.rol, 'despacho')) redirect('/despacho');
  return (
    <section className="mod">
      <Cabecera eyebrow="Despacho · registro" titulo="Nuevo despacho">
        <p className="lede">La plantilla de control y calidad del cargue, en digital. Lo que falte o no cuadre aparece a la derecha mientras se escribe.</p>
      </Cabecera>
      <Formulario />
    </section>
  );
}
