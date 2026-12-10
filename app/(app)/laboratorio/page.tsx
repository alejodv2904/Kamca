import { Cabecera, Pill } from '@/components/ui';
import { fmt, fmtFecha } from '@/lib/calculos';
import { analisisLab } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Analisis from './Analisis';

export const metadata = { title: 'Laboratorio · KAMCA' };

export default async function Laboratorio() {
  const u = await exigirModulo('laboratorio');
  const hechos = await analisisLab();
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 06 · Calidad" titulo="Laboratorio" aps={['AP10']}>
        <p className="lede">API y temperatura de la muestra con la densidad calculada en el momento. En la plantilla del 30/09 la casilla &quot;Densidad @15 °C&quot; quedó vacía; aquí no puede quedar en blanco.</p>
      </Cabecera>
      <Analisis puedeGuardar={puedeEscribir(u.rol, 'laboratorio')} />
      <div className="panel">
        <div className="panel-h"><h2>Análisis guardados</h2><p>Los últimos 10</p></div>
        {hechos.length === 0 ? <p className="small muted">Todavía no hay análisis guardados.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>N.º</th><th>Fecha</th><th>Producto</th><th>Color</th><th className="r">API</th><th className="r">Temp. °F</th><th>Resultado</th></tr></thead>
            <tbody>
              {hechos.map((a) => (
                <tr key={a.id}>
                  <td className="mono">{a.id}</td><td>{fmtFecha(a.creado)}</td><td>{a.producto}</td><td>{a.color}</td>
                  <td className="r">{fmt(a.api, 1)}</td><td className="r">{fmt(a.temp_f, 0)}</td>
                  <td><Pill tono={a.conforme ? 'ok' : 'alert'}>{a.conforme ? 'Conforme' : 'No conforme'}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </section>
  );
}
