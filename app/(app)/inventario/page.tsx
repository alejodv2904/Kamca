import { Aps, Cabecera, Ejemplo, PorConectar } from '@/components/ui';
import { exigirModulo } from '@/lib/usuarios';

export const metadata = { title: 'Inventario · KAMCA' };

const TANQUES = [
  { id: 'TK-C1', p: 'Crudo', l: 62 }, { id: 'TK-C2', p: 'Crudo', l: 35 },
  { id: 'TK-N1', p: 'Nafta', l: 48 }, { id: 'TK-I1', p: 'IFO 380', l: 71 },
];

export default async function Inventario() {
  await exigirModulo('inventario');
  const h = 130, top = 20;
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 07 · Producción" titulo="Inventario de tanques" aps={['AP12', 'AP13']}>
        <p className="lede">Nivel, volumen a 60 °F y toneladas por tanque desde la medición de turno y la tabla de aforo. Hoy se mide con sondeo y Excel (1 h por turno); con la plataforma, 15 min.</p>
      </Cabecera>
      <div className="note warn">Los tanques, nombres y niveles son <b>ejemplo</b>. Volúmenes, capacidades y tablas de aforo quedan <PorConectar /> hasta recibir el inventario de equipos (Fase 0).</div>
      <div className="panel">
        <div className="tk-grid">
          {TANQUES.map((t) => {
            const fy = top + h * (1 - t.l / 100);
            return (
              <div className="tk" key={t.id}>
                <svg viewBox="0 0 120 176" role="img" aria-label={`${t.id} nivel ${t.l} % ejemplo`}>
                  <rect x={10} y={top} width={100} height={h} rx={4} fill="var(--surface-2)" stroke="var(--ink-3)" />
                  <rect x={11} y={fy} width={98} height={top + h - fy - 1} fill="var(--petrol)" opacity={t.p === 'Crudo' ? 0.85 : t.p === 'Nafta' ? 0.45 : 0.65} />
                  <line x1={10} x2={110} y1={fy} y2={fy} stroke="var(--petrol)" strokeWidth={2} />
                  <ellipse cx={60} cy={top} rx={50} ry={6} fill="var(--surface)" stroke="var(--ink-3)" />
                  <text x={60} y={Math.max(fy - 6, top + 18)} textAnchor="middle" style={{ fontSize: 15, fontWeight: 600, fill: 'var(--ink)' }}>{t.l} %</text>
                  <text x={60} y={170} textAnchor="middle" className="ax">{t.p}</text>
                </svg>
                <div style={{ textAlign: 'center' }}><b className="mono">{t.id}</b> <Ejemplo /></div>
                <div className="small muted" style={{ textAlign: 'center' }}>Capacidad <PorConectar /></div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="panel">
        <div className="panel-h"><h2>Medición de turno</h2><Aps list={['AP13']} /></div>
        <div className="tbl"><table>
          <thead><tr><th>Tanque</th><th>Producto</th><th className="r">Sondeo</th><th className="r">Temp.</th><th className="r">API</th><th className="r">Vol. a 60 °F</th><th className="r">Toneladas</th><th className="r">Días de inventario</th></tr></thead>
          <tbody>
            {TANQUES.map((t) => (
              <tr key={t.id}>
                <td className="mono">{t.id}</td><td>{t.p}</td>
                {Array.from({ length: 6 }, (_, i) => <td className="r" key={i}><PorConectar /></td>)}
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </section>
  );
}
