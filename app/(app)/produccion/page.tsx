import { Cabecera } from '@/components/ui';
import { calc, fmt, fmtFecha } from '@/lib/calculos';
import { balances, parametrosCompra } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Balance from './Balance';

export const metadata = { title: 'Producción · KAMCA' };

export default async function Produccion() {
  const u = await exigirModulo('produccion');
  const [p, hechos] = await Promise.all([parametrosCompra(), balances()]);
  const r = calc(p);
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 08 · Producción" titulo="Producción y balance de masa" aps={['AP14']}>
        <p className="lede">El balance diario sale solo de las mediciones y las básculas: inventario inicial + entradas − salidas − inventario final = merma. Hoy toma 3 h en Excel; con la plataforma, 10 min.</p>
      </Cabecera>
      <Balance puedeGuardar={puedeEscribir(u.rol, 'balance')} costo={{ merma: r.merma, costo: r.costo }} />
      <div className="panel">
        <div className="panel-h"><h2>Balances guardados</h2><p>Los últimos 10</p></div>
        {hechos.length === 0 ? <p className="small muted">Todavía no hay balances guardados.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>N.º</th><th>Fecha</th><th className="r">Inicial t</th><th className="r">Entradas t</th><th className="r">Salidas t</th><th className="r">Final t</th><th className="r">Merma t</th><th className="r">Merma %</th></tr></thead>
            <tbody>
              {hechos.map((b) => (
                <tr key={b.id}>
                  <td className="mono">{b.id}</td><td>{fmtFecha(b.creado)}</td>
                  <td className="r">{fmt(b.inicial, 1)}</td><td className="r">{fmt(b.entradas, 1)}</td><td className="r">{fmt(b.salidas, 1)}</td><td className="r">{fmt(b.final, 1)}</td>
                  <td className="r"><b>{fmt(b.merma, 1)}</b></td><td className="r">{fmt(b.merma_pct, 2)} %</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </section>
  );
}
