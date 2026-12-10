import { Aps, Cabecera, Nota, Plegable, Seccion } from '@/components/ui';
import { dibujarFlujo } from '@/lib/flujograma';
import { exigirModulo } from '@/lib/usuarios';

export const metadata = { title: 'Flujograma · KAMCA' };

// [proceso, [desde, hasta] horas hoy, texto hoy, horas con plataforma, texto plataforma, reducción]
const SUM: [string, [number, number], string, number, string, string][] = [
  ['Compra (oferta → OC → transporte)', [0, 9], '9 h', 1.6, '1,6 h', '−82 %'],
  ['Recepción por mula (total)', [0, 4.3], '4,3 h', 2.5, '2,5 h', '−42 %'],
  ['Recepción por mula (solo administrativo)', [0, 140 / 60], '140 min', 50 / 60, '50 min', '−64 %'],
  ['Producción (gestión diaria)', [0, 9], '9 h', 130 / 60, '2,2 h', '−76 %'],
  ['Despacho nafta (llegada → salida)', [0, 137 / 60], '137 min', 1, '60 min', '−56 %'],
  ['Entrega IFO 380 (gestión)', [0, 6.75], '6,75 h', 1.6, '1,6 h', '−76 %'],
  ['Factura', [8, 24], '8–24 h', 1, '< 1 h', '−88 % a −96 %'],
];
const MAX = 24;
const pc = (v: number) => ((v / MAX) * 100).toFixed(2) + '%';

export default async function Flujograma() {
  await exigirModulo('flujograma');
  const { W, H, html } = dibujarFlujo();
  return (
    <section className="mod">
      <Cabecera eyebrow="Proceso" titulo="Flujograma y tiempos" aps={['AP1–AP17']}>
        Del ofrecimiento del pozo a la factura. Cada actividad muestra el tiempo de hoy, el tiempo con la plataforma, el responsable y su punto de automatización.
      </Cabecera>
      <div className="panel">
        <div className="panel-h"><h2>Tiempo de gestión por proceso</h2>
          <div className="legend">
            <span><i style={{ background: 'var(--s-hoy)' }} />Hoy</span>
            <span><i style={{ background: 'var(--s-plat)' }} />Con plataforma</span>
            <span><i style={{ background: 'repeating-linear-gradient(135deg,var(--s-hoy) 0 3px,transparent 3px 5px)', border: '1px solid var(--s-hoy)' }} />Rango</span>
          </div>
        </div>
        <div className="bars">
          {SUM.map((r) => (
            <FilaBarras key={r[0]} r={r} />
          ))}
          <div className="axis">{[0, 6, 12, 18, 24].map((t) => <span key={t} style={{ left: pc(t) }}>{t} h</span>)}</div>
        </div>
      </div>

      <Seccion titulo="Flujograma del proceso" resumen="5 etapas, del pozo a la factura · cada actividad con tiempo hoy → con plataforma, responsable y AP">
      <div className="fc-legend">
        <span><svg width="34" height="18"><rect x="1" y="2" width="32" height="14" rx="7" className="fc-term" /></svg>Inicio / fin</span>
        <span><svg width="34" height="18"><rect x="1" y="2" width="32" height="14" className="fc-box" /></svg>Actividad</span>
        <span><svg width="26" height="20"><polygon points="13,1 25,10 13,19 1,10" className="fc-dec" /></svg>Decisión</span>
        <span><svg width="34" height="18"><rect x="1" y="2" width="32" height="14" className="fc-side" /></svg>Salida de excepción</span>
        <span><Aps list={['AP']} />&nbsp; punto de automatización</span>
        <span>Hoy → <b style={{ color: 'var(--petrol)' }}>con plataforma</b></span>
        <span><svg width="44" height="16"><g className="fc-med"><rect x="1" y="2" width="42" height="12" rx="2" /><text x="22" y="11" textAnchor="middle">medido</text></g></svg>tiempo medido el 30/09</span>
      </div>
      {/* El trazado lo genera lib/flujograma.ts con texto fijo del proceso (sin datos de usuarios). */}
      <div className="fc-wrap">
        <svg role="img" aria-label="Flujograma del proceso de KAMCA" viewBox={`0 0 ${W} ${H}`} dangerouslySetInnerHTML={{ __html: html }} />
      </div>
      </Seccion>

      <div className="grid g2">
        <Seccion titulo="Resumen por proceso" resumen={<>7 procesos · hoy, con plataforma y reducción</>}>
          <div className="tbl"><table>
            <thead><tr><th>Proceso</th><th className="r">Hoy</th><th className="r">Con plataforma</th><th className="r">Reducción</th></tr></thead>
            <tbody>{SUM.map((r) => <tr key={r[0]}><td>{r[0]}</td><td className="r">{r[2]}</td><td className="r">{r[4]}</td><td className="r"><b>{r[5]}</b></td></tr>)}</tbody>
          </table></div>
        </Seccion>
        <Seccion titulo="Qué está medido" resumen={<>medido el 30/09 vs estimado</>}>
          <Nota><b>Medidos</b> en la plantilla del 30/09: espera de ingreso <b>17 min</b> (10:43 → 11:00), cargue <b>45 min</b> (11:00 → 11:45), contramuestra sellada a las <b>11:40</b> durante el cargue y despacho completo de <b>137 min</b> (10:43 → ≈13:00; la hora de salida de la guía está por confirmar).</Nota>
          <Nota tono="warn"><b>Estimados</b> a validar en campo: todos los demás tiempos de hoy y todos los tiempos con plataforma. La Fase 0 mide dos semanas de línea base antes de invertir.</Nota>
          <Plegable className="small muted">Despacho de nafta (llegada → salida, 5.3–5.9): 137 min hoy → 60 min (−56 %). Con pedido y orden de cargue: 3,8 h → 1,3 h, sin contar la factura. Producción: 9 h → 2,2 h (30 + 3×15 + 45 + 10 min).</Plegable>
        </Seccion>
      </div>
    </section>
  );
}

function FilaBarras({ r }: { r: (typeof SUM)[number] }) {
  const [nombre, [a, b], hoy, plat, platTxt, red] = r;
  return (
    <>
      <div className="lab">{nombre}</div>
      <div className="plot">
        {[6, 12, 18, 24].map((t) => <span key={t} className="gl" style={{ left: pc(t) }} />)}
        <div className="bar-row" data-tip={`<b>${nombre}</b><br>Hoy: ${hoy}`}>
          {a > 0 ? (
            <>
              <div className="bar hoy" style={{ left: 0, width: pc(a) }} />
              <div className="bar range" style={{ left: pc(a), width: pc(b - a) }} />
            </>
          ) : <div className="bar hoy" style={{ left: 0, width: pc(b) }} />}
          <span className="bar-v" style={b > 20 ? { left: 'auto', right: 0, paddingRight: 4, color: 'var(--ink)' } : { left: pc(b) }}>{hoy}</span>
        </div>
        <div className="bar-row" data-tip={`<b>${nombre}</b><br>Con plataforma: ${platTxt}`}>
          <div className="bar plat" style={{ left: 0, width: pc(plat) }} />
          <span className="bar-v" style={{ left: pc(plat) }}>{platTxt}</span>
        </div>
      </div>
      <div className="red">{red}</div>
    </>
  );
}
