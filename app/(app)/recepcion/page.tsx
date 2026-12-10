import { Cabecera, Pill } from '@/components/ui';
import { fmt, fmtFecha, fmtS } from '@/lib/calculos';
import { recepciones } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Asistente from './Asistente';

export const metadata = { title: 'Recepción · KAMCA' };

export default async function Recepcion() {
  const u = await exigirModulo('recepcion');
  const hechas = await recepciones();
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 05 · Recepción en planta" titulo="Recepción de crudo por mula" aps={['AP7', 'AP8', 'AP9', 'AP10', 'AP11']}>
        <p className="lede">Los pasos 3.1 a 3.11 en una sola pantalla de tablet. Hoy una mula tarda 260 min (4,3 h); con la plataforma, 150 min. La parte administrativa baja de 140 a 50 min.</p>
      </Cabecera>
      <div className="note">Pesos, galones y API vienen prellenados con las cifras del despacho del 30/09 (<b>ejemplo</b>) para mostrar el cálculo. En la operación real llegan del tiquete de origen (AP5) y de la báscula (AP9). Cambie cualquier valor y la conciliación se recalcula. Al cerrar, el servidor vuelve a calcularla y guarda la recepción.</div>

      <Asistente puedeCerrar={puedeEscribir(u.rol, 'recepcion')} />

      <div className="panel">
        <div className="panel-h"><h2>Recepciones cerradas</h2><p>Las últimas 20</p></div>
        {hechas.length === 0 ? <p className="small muted">Todavía no hay recepciones registradas.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>N.º</th><th>Fecha</th><th>Llegada</th><th className="r">Neto kg</th><th className="r">Galones</th><th className="r">API</th><th className="r">Diferencia</th><th>Docs · sellos · spec</th><th>Resultado</th></tr></thead>
            <tbody>
              {hechas.map((r) => (
                <tr key={r.id}>
                  <td className="mono">{r.id}</td><td>{fmtFecha(r.creado)}</td><td>{r.llegada ?? '—'}</td>
                  <td className="r">{fmt(r.neto_kg, 0)}</td><td className="r">{fmt(r.galones, 0)}</td><td className="r">{fmt(r.api, 1)}</td>
                  <td className="r">{fmtS(r.dif_pct, 2)} %</td>
                  <td>{r.docs_ok ? '✓' : '✗'} · {r.sellos_ok ? '✓' : '✗'} · {r.cumple_spec ? '✓' : '✗'}</td>
                  <td><Pill tono={r.concilia_ok ? 'ok' : 'alert'}>{r.concilia_ok ? 'Concilia' : 'Fuera de tolerancia'}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </section>
  );
}
