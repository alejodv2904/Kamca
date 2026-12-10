import { notFound, redirect } from 'next/navigation';
import { Cabecera } from '@/components/ui';
import { despachoPorId } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Formulario from '../../Formulario';

export const metadata = { title: 'Corregir despacho · KAMCA' };

export default async function EditarDespacho({ params }: { params: Promise<{ id: string }> }) {
  const u = await exigirModulo('despacho');
  const { id } = await params;
  if (!puedeEscribir(u.rol, 'despacho')) redirect(`/despacho?id=${encodeURIComponent(id)}`);
  const d = /^\d+$/.test(id) ? await despachoPorId(Number(id)) : null;
  if (!d) notFound();
  return (
    <section className="mod">
      <Cabecera eyebrow="Despacho · corregir" titulo={`Remisión ${d.remision} · ${d.cliente}`}>
        <p className="lede">Complete lo que falta y corrija lo que no cuadra. Cada cambio queda en la auditoría.</p>
      </Cabecera>
      <Formulario inicial={d} />
    </section>
  );
}
