import { Cabecera } from '@/components/ui';
import { tanquesBarcaza } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Barcaza from './Barcaza';

export const metadata = { title: 'Barcaza Opita · KAMCA' };

export default async function PaginaBarcaza() {
  const u = await exigirModulo('barcaza');
  const tanques = await tanquesBarcaza();
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 10 · IFO 380" titulo="Barcaza Opita" aps={['AP13']}>
        <p className="lede">Seis tanques, 1.400 t de capacidad. Densidad y factor por tanque calculados desde el API, sin fórmulas copiadas. Hoy medir y calcular toma 3 h por entrega.</p>
      </Cabecera>
      <Barcaza iniciales={tanques} puedeEditar={puedeEscribir(u.rol, 'barcaza')} />
    </section>
  );
}
