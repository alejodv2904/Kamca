import { Aps, Cabecera, Pill, PorConectar } from '@/components/ui';
import { fmt, fmtS } from '@/lib/calculos';
import { parametrosCompra } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Calculadora from './Calculadora';

export const metadata = { title: 'Indicadores de compra · KAMCA' };

type Serie = { k: string; u: string; v: number; d: number; date: string; src: string; s: [number, number, string][] };

// Cierres citados por el prototipo; la conexión automática (EIA, datos.gov.co) está por hacer.
const IND: Serie[] = [
  { k: 'Brent', u: 'US$/bl', v: 101.55, d: 2, date: '7 oct 2026', src: 'Prensa (euribor.com.es / preciopetroleo)', s: [[0, 105.28, '30/09'], [1, 96.88, '01/10 (apertura)'], [5, 101.31, '05/10'], [6, 100.22, '06/10'], [7, 101.55, '07/10']] },
  { k: 'WTI', u: 'US$/bl', v: 88.35, d: 2, date: '6 oct 2026', src: 'euribor.com.es', s: [[0, 92.6, '30/09'], [1, 89.15, '01/10'], [6, 88.35, '06/10']] },
  { k: 'TRM', u: 'COP/US$', v: 3216.01, d: 2, date: '7 oct 2026', src: 'Superfinanciera vía prensa', s: [[0, 3341.23, '30/09'], [6, 3209.78, '06/10'], [7, 3216.01, '07/10']] },
];

function Spark({ x }: { x: Serie }) {
  const W = 260, H = 56, pl = 4, pr = 8, pt = 8, pb = 14;
  const ys = x.s.map((p) => p[1]);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = (hi - lo) * 0.15 || 1; lo -= pad; hi += pad;
  const X = (t: number) => pl + (t / 7) * (W - pl - pr);
  const Y = (v: number) => pt + ((hi - v) / (hi - lo)) * (H - pt - pb);
  const pts = x.s.map((p) => [X(p[0]), Y(p[1])]);
  const linea = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
  const area = linea + `L${pts[pts.length - 1][0].toFixed(1)},${H - pb}L${pts[0][0].toFixed(1)},${H - pb}Z`;
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Tendencia de ${x.k} del 30/09 al 07/10`}>
      <path d={area} fill="var(--petrol)" opacity=".09" />
      <line x1={pl} x2={W - pr} y1={H - pb} y2={H - pb} className="gridl" />
      <path d={linea} fill="none" stroke="var(--petrol)" strokeWidth={2} strokeLinejoin="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 4 : 2.5}
          fill={i === pts.length - 1 ? 'var(--petrol)' : 'var(--surface)'} stroke="var(--petrol)" strokeWidth={1.5} />
      ))}
      <text x={pl} y={H - 2} className="ax">30/09</text>
      <text x={W - pr} y={H - 2} className="ax" textAnchor="end">07/10</text>
      {pts.map((p, i) => (
        <rect key={i} x={p[0] - 12} y={0} width={24} height={H} fill="transparent"
          data-tip={`${x.k} ${x.s[i][2]}: <b>${fmt(x.s[i][1], 2)}</b> ${x.u}`} />
      ))}
    </svg>
  );
}

export default async function Indicadores() {
  const u = await exigirModulo('indicadores');
  const p = await parametrosCompra();
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 02 · Compra" titulo="Indicadores de compra" aps={['AP2']}>
        <p className="lede">Brent, WTI y TRM con su fecha, y la calculadora que dice cuánto pagar por una mula de crudo antes de comprometer la compra.</p>
      </Cabecera>

      <div className="grid g3">
        {IND.map((x) => {
          const prev = x.s[x.s.length - 2], last = x.s[x.s.length - 1];
          const d = last[1] - prev[1], f = last[1] - x.s[0][1];
          return (
            <div className="panel ind" key={x.k}>
              <div className="panel-h" style={{ margin: 0 }}><h3>{x.k}</h3><Aps list={['AP2']} /></div>
              <div className="v">{fmt(x.v, x.d)}<small>{x.u}</small></div>
              <div className="small muted">{x.date} · {x.src}</div>
              <div className={`delta ${d >= 0 ? 'up' : 'dn'}`}>
                {fmtS(d, 2)} vs {prev[2].replace(' (apertura)', '')} · {fmtS((f / x.s[0][1]) * 100, 1)} % desde el 30/09
              </div>
              <Spark x={x} />
            </div>
          );
        })}
      </div>

      <Calculadora inicial={p} puedeGuardar={puedeEscribir(u.rol, 'parametros')} />

      <div className="panel">
        <div className="panel-h"><h2>Indicadores por conectar</h2><p>Fuente propuesta para cada dato</p></div>
        <div className="tbl"><table>
          <thead><tr><th>Indicador</th><th className="r">Valor hoy</th><th>Fuente propuesta</th><th>Estado</th></tr></thead>
          <tbody>
            <tr><td>TRM</td><td className="r">3.216,01 COP/US$</td><td>API datos.gov.co (Superfinanciera)</td><td><Pill tono="info">Conectable</Pill></td></tr>
            <tr><td>Brent</td><td className="r">101,55 US$/bl</td><td>EIA Open Data (diario) o proveedor comercial</td><td><Pill tono="info">Conectable</Pill></td></tr>
            <tr><td>WTI</td><td className="r">88,35 US$/bl</td><td>EIA Open Data (diario) o proveedor comercial</td><td><Pill tono="info">Conectable</Pill></td></tr>
            <tr><td>Diferencial Castilla / Vasconia vs Brent</td><td className="r"><PorConectar /></td><td>Argus o Platts (suscripción)</td><td><Pill tono="neutral">Sin dato</Pill></td></tr>
            <tr><td>IFO 380 (Cartagena / Panamá)</td><td className="r"><PorConectar /></td><td>Ship &amp; Bunker / Platts (suscripción)</td><td><Pill tono="neutral">Sin dato</Pill></td></tr>
            <tr><td>Nafta</td><td className="r"><PorConectar /></td><td>Contratos propios / Platts</td><td><Pill tono="neutral">Sin dato</Pill></td></tr>
            <tr><td>Flete por ruta</td><td className="r"><PorConectar /></td><td>Tarifas de las transportadoras (por definir con la empresa)</td><td><Pill tono="neutral">Sin dato</Pill></td></tr>
          </tbody>
        </table></div>
      </div>
    </section>
  );
}
