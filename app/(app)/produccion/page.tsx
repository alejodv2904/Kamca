import { Cabecera } from '@/components/ui';
import { calc, fmt, fmtFecha } from '@/lib/calculos';
import { calcularBalanceDia, ultimoDiaBalanceable } from '@/lib/cadena-datos';
import { balances, parametrosCompra, recepciones } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Balance from './Balance';

export const metadata = { title: 'Producción · KAMCA' };

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export default async function Produccion({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const u = await exigirModulo('produccion');
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const pedida = (await searchParams).fecha;
  // Por omisión, el último día con mediciones de las 06:00 en ese día y el siguiente; si no hay, ayer.
  const fecha = pedida && FECHA.test(pedida) && !isNaN(Date.parse(pedida)) ? pedida
    : (await ultimoDiaBalanceable()) ?? new Date(Date.parse(hoy) - 86400_000).toISOString().slice(0, 10);
  const [p, hechos, b, recs] = await Promise.all([parametrosCompra(), balances(), calcularBalanceDia(fecha), recepciones()]);
  const r = calc(p);
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 08 · Producción" titulo="Producción y balance de masa" aps={['AP14']}>
        <p className="lede">El balance diario sale solo de las mediciones de turno, las recepciones y los despachos: inventario inicial + entradas − salidas − inventario final = merma. Hoy toma 3 h en Excel; con la plataforma, 10 min.</p>
      </Cabecera>
      <Balance b={b} hoy={hoy} puedeGuardar={puedeEscribir(u.rol, 'balance')} costo={{ merma: r.merma, costo: r.costo }}
        recepcionesDentro={{ dentro: recs.filter((x) => x.concilia_ok).length, total: recs.length }} />
      <div className="panel">
        <div className="panel-h"><h2>Balances guardados</h2><p>Los últimos 10</p></div>
        {hechos.length === 0 ? <p className="small muted">Todavía no hay balances guardados.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>N.º</th><th>Guardado</th><th>Día</th><th className="r">Inicial t</th><th className="r">Entradas t</th><th className="r">Salidas t</th><th className="r">Final t</th><th className="r">Merma t</th><th className="r">Merma %</th></tr></thead>
            <tbody>
              {hechos.map((h) => (
                <tr key={h.id}>
                  <td className="mono">{h.id}</td><td>{fmtFecha(h.creado)}</td><td>{h.fecha ? h.fecha.split('-').reverse().join('/') : 'a mano'}</td>
                  <td className="r">{fmt(h.inicial, 1)}</td><td className="r">{fmt(h.entradas, 1)}</td><td className="r">{fmt(h.salidas, 1)}</td><td className="r">{fmt(h.final, 1)}</td>
                  <td className="r"><b>{fmt(h.merma, 1)}</b></td><td className="r">{h.entradas > 0 ? fmt(h.merma_pct, 2) + ' %' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </section>
  );
}
