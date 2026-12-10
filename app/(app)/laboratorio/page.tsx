import { Cabecera, Pill, PorConectar } from '@/components/ui';
import { fmt, fmtFecha } from '@/lib/calculos';
import { analisisLab } from '@/lib/datos';
import { CRITERIOS_LAB } from '@/lib/laboratorio';
import { muestrasLab, reprocesos } from '@/lib/laboratorio-datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import Analisis from './Analisis';

export const metadata = { title: 'Laboratorio · KAMCA' };

export default async function Laboratorio() {
  const u = await exigirModulo('laboratorio');
  const [hechos, muestras, reps] = await Promise.all([analisisLab(), muestrasLab(), reprocesos()]);
  const c = CRITERIOS_LAB;
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 06 · Calidad" titulo="Laboratorio" aps={['AP10']}>
        <p className="lede">Crudo: flash point, agua y densidad por carrotanque y por tanque, con destino 101 o 102 y registro de reprocesos. Despacho: API y temperatura de la muestra con la densidad calculada en el momento. En la plantilla del 30/09 la casilla &quot;Densidad @15 °C&quot; quedó vacía; aquí no puede quedar en blanco.</p>
      </Cabecera>
      <div className="panel">
        <div className="panel-h"><h2>Crudo: flash point, agua y densidad</h2><p>Muestra compuesta (fondo, medio y cima) por carrotanque o por tanque · el lote tarda 1 a 2 días</p></div>
        <p className="small muted">Se acepta con flash point de {c.flashMinC} a {c.flashMaxC} °C (inclusive) → tanque 101; fuera de ese rango → tanque 102 y se abre un reproceso. Agua y densidad se registran; sus límites están <PorConectar>por confirmar</PorConectar> con Kamca, igual que la unidad del flash point (°C).</p>
        {muestras.length === 0 ? <p className="small muted">Todavía no hay muestras de crudo.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>N.º</th><th>Tomada</th><th>Origen</th><th>Muestra</th><th className="r">Flash °C</th><th className="r">Agua %</th><th className="r">Dens. 15 °C</th><th>Resultado</th><th>Destino</th></tr></thead>
            <tbody>
              {muestras.map((m) => (
                <tr key={m.id}>
                  <td className="mono">{m.id}</td><td>{fmtFecha(m.tomada)}</td>
                  <td>{m.origen === 'tanque' ? `Tanque ${m.tanque}` : `Mula ${m.placa ?? ''}${m.recepcion ? ` · recepción ${m.recepcion}` : ''}`}</td>
                  <td>{m.tipo_muestra}</td>
                  {m.estado === 'en_analisis' ? <td colSpan={5}><Pill tono="info">En análisis</Pill></td> : <>
                    <td className="r">{fmt(m.flash_c, 1)}</td><td className="r">{fmt(m.agua_pct, 2)}</td><td className="r">{fmt(m.densidad15, 1)}</td>
                    <td><Pill tono={m.conforme ? 'ok' : 'alert'}>{m.conforme ? 'Conforme' : 'Reproceso'}</Pill>{m.motivo ? <div className="small muted">{m.motivo}</div> : null}</td>
                    <td className="mono">{m.destino}</td>
                  </>}
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      <div className="panel">
        <div className="panel-h"><h2>Reprocesos</h2><p>Se abren solos cuando una muestra no cumple</p></div>
        {reps.length === 0 ? <p className="small muted">No hay reprocesos.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>N.º</th><th>Abierto</th><th>Muestra</th><th>Tanque</th><th>Motivo</th><th>Estado</th></tr></thead>
            <tbody>
              {reps.map((r) => (
                <tr key={r.id}>
                  <td className="mono">{r.id}</td><td>{fmtFecha(r.creado)}</td>
                  <td>#{r.muestra} · {r.origen === 'tanque' ? `tanque ${r.tanque_muestra}` : `mula ${r.placa ?? ''}`}</td>
                  <td className="mono">{r.tanque}</td><td>{r.motivo}</td>
                  <td><Pill tono={r.estado === 'abierto' ? 'warn' : 'ok'}>{r.estado === 'abierto' ? 'Abierto' : 'Cerrado'}</Pill>
                    {r.estado === 'cerrado' ? <div className="small muted">{fmtFecha(r.cerrado)}{r.muestra_cierre ? ` · muestra #${r.muestra_cierre}` : ''}{r.nota_cierre ? ` · ${r.nota_cierre}` : ''}</div> : null}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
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
