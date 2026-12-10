import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Cabecera, Nota, Pill, PorConectar, Real } from '@/components/ui';
import { fmt, fmtFecha } from '@/lib/calculos';
import { inicioTurnoUtc } from '@/lib/balance';
import { entradasPorTanque } from '@/lib/cadena-datos';
import { medicionesDe, PRODUCTO, tanques } from '@/lib/inventario-datos';
import { exigirModulo } from '@/lib/usuarios';

export const metadata = { title: 'Tanque · KAMCA' };

const fecha = (m: { fecha: string; turno: string | null }) => `${m.fecha.split('-').reverse().join('/')}${m.turno ? ` ${m.turno}` : ''}`;

/** Ficha completa de un tanque: datos de la tabla de aforo, última medición, entradas y su historial. */
export default async function FichaTanque({ params }: { params: Promise<{ id: string }> }) {
  await exigirModulo('inventario');
  const { id } = await params;
  const t = (await tanques()).find((x) => x.id === id);
  if (!t) notFound();
  const hace7 = new Date(Date.now() - 7 * 86400_000).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const [hist, entradas] = await Promise.all([medicionesDe(id, 30), entradasPorTanque(inicioTurnoUtc(hace7))]);
  const m = hist[0];
  const e = entradas.find((x) => x.tanque === id);
  const nivel = m && t.altura_max_mm ? Math.min(100, Math.round((m.altura_mm / t.altura_max_mm) * 100)) : null;

  return (
    <section className="mod">
      <nav className="small"><Link href="/inventario">← Tanques de planta</Link></nav>
      <Cabecera eyebrow="Tanque de planta" titulo={`Tanque ${t.id} · ${PRODUCTO[t.rol_planta] ?? t.rol_planta}`}
        extra={t.por_confirmar ? <PorConectar>por confirmar</PorConectar> : <Real />}>
        {t.nombre}{t.obs_excel ? ` · ${t.obs_excel}` : ''}
      </Cabecera>
      {t.nota && <Nota tono="warn">{t.nota}</Nota>}

      <div className="tiles" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))' }}>
        <div className="tile"><div className="k">Nivel</div><div className="v">{nivel == null ? '—' : <>{nivel} <small>%</small></>}</div><div className="s">de la altura de la tabla de aforo</div></div>
        <div className="tile"><div className="k">Bl netos 60 °F</div><div className="v">{m ? fmt(m.bbl_netos) : '—'}</div><div className="s">{m ? `${fmt(m.bbl_brutos)} bl brutos` : 'Sin medición'}</div></div>
        <div className="tile"><div className="k">Toneladas</div><div className="v">{m ? fmt(m.toneladas) : '—'} <small>t</small></div><div className="s">{m ? `API ${fmt(m.api, 1)} · ${fmt(m.temp_f, 0)} °F` : ''}</div></div>
        <div className="tile"><div className="k">Entradas 7 días</div><div className="v">{e ? fmt(e.toneladas) : '0'} <small>t</small></div><div className="s">{e ? `${e.recepciones} recepción(es)` : 'Sin recepciones'}</div></div>
      </div>

      <div className="grid g2">
        <div className="panel">
          <div className="panel-h"><h2>Datos del tanque</h2></div>
          <div className="out-row"><span>Producto</span><b>{PRODUCTO[t.rol_planta] ?? t.rol_planta}</b></div>
          <div className="out-row"><span>Capacidad nominal</span><b>{t.capacidad_nominal_bl ? `${fmt(t.capacidad_nominal_bl, 0)} bl` : <PorConectar>por confirmar</PorConectar>}</b></div>
          <div className="out-row"><span>Tabla de aforo</span><b>{t.bbl_max ? `hasta ${fmt(t.bbl_max, 0)} bl · ${fmt(t.altura_max_mm, 0)} mm` : 'Sin tabla de aforo'}</b></div>
          <div className="out-row"><span>Agua libre</span><b>{t.metodo_agua === 'altura' ? 'Se descuenta por altura' : 'Se descuenta por volumen'}</b></div>
          <div className="out-row"><span>Se mide en turno</span><b>{t.activo ? 'Sí' : 'No (por confirmar)'}</b></div>
          <div className="out-row"><span>Días de inventario</span><b><PorConectar /></b></div>
        </div>
        <div className="panel">
          <div className="panel-h"><h2>Última medición</h2>{m && <span className="small muted">{fecha(m)} · {m.origen === 'excel_09dic' ? 'Excel 09-DIC' : fmtFecha(m.creado)}</span>}</div>
          {m ? <>
            <div className="out-row"><span>Altura total</span><b>{fmt(m.altura_mm, 0)} mm</b></div>
            <div className="out-row"><span>Agua</span><b>{fmt(m.agua_mm, 0)} mm</b></div>
            <div className="out-row"><span>API · temperatura</span><b>{fmt(m.api, 1)} · {fmt(m.temp_f, 0)} °F</b></div>
            <div className="out-row"><span>VCF</span><b>{fmt(m.vcf, 4)}</b></div>
            <div className="out-row"><span>Bl brutos → netos 60 °F</span><b>{fmt(m.bbl_brutos)} → {fmt(m.bbl_netos)}</b></div>
            <div className="out-row"><span>Toneladas</span><b>{fmt(m.toneladas)} t</b></div>
          </> : <p className="small muted">{t.activo ? <Pill tono="warn">Sin medición</Pill> : 'Este tanque no se mide.'}</p>}
        </div>
      </div>

      <div className="panel">
        <div className="panel-h"><h2>Historial de mediciones</h2><span className="small muted">últimas {hist.length}</span></div>
        {hist.length ? (
          <div className="tbl"><table>
            <thead><tr><th>Fecha</th><th>Registro</th><th className="r">Altura mm</th><th className="r">Agua mm</th><th className="r">API</th><th className="r">Temp. °F</th><th className="r">VCF</th><th className="r">Bl brutos</th><th className="r">Bl netos 60 °F</th><th className="r">Toneladas</th></tr></thead>
            <tbody>{hist.map((x) => (
              <tr key={x.id}>
                <td>{fecha(x)}</td><td className="small muted">{x.origen === 'excel_09dic' ? 'Excel 09-DIC' : fmtFecha(x.creado)}</td>
                <td className="r">{fmt(x.altura_mm, 0)}</td><td className="r">{fmt(x.agua_mm, 0)}</td><td className="r">{fmt(x.api, 1)}</td>
                <td className="r">{fmt(x.temp_f, 0)}</td><td className="r">{fmt(x.vcf, 4)}</td><td className="r">{fmt(x.bbl_brutos)}</td>
                <td className="r"><b>{fmt(x.bbl_netos)}</b></td><td className="r"><b>{fmt(x.toneladas)}</b></td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <p className="small muted">Todavía no hay mediciones de este tanque.</p>}
      </div>
    </section>
  );
}
