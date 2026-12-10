import Link from 'next/link';
import { Aps, Cabecera, Ir, Pill, PorConectar, Real, Nota, Seccion } from '@/components/ui';
import { fmt, fmtFecha } from '@/lib/calculos';
import { inicioTurnoUtc } from '@/lib/balance';
import { entradasPorTanque } from '@/lib/cadena-datos';
import { PRODUCTO, tanques, TURNOS, turnosDelDia, ultimasMediciones } from '@/lib/inventario-datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import MedicionTurno from './MedicionTurno';

export const metadata = { title: 'Inventario · KAMCA' };

const OPACIDAD: Record<string, number> = { crudo_especificacion: 0.85, crudo_reproceso: 0.7, nafta: 0.45, proceso: 0.6, sedimentos: 0.3 };

export default async function Inventario() {
  const u = await exigirModulo('inventario');
  const hace7 = new Date(Date.now() - 7 * 86400_000).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const [lista, medidas, entradas, deHoy] = await Promise.all([tanques(), ultimasMediciones(), entradasPorTanque(inicioTurnoUtc(hace7)), turnosDelDia(hoy)]);
  const entro = new Map(entradas.map((e) => [e.tanque, e]));
  const ultima = new Map(medidas.map((m) => [m.tanque, m]));
  const confirmar = lista.filter((t) => t.por_confirmar);
  const hora = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Bogota' })) % 24;
  const medibles = lista.filter((t) => t.activo && t.altura_max_mm != null)
    .map((t) => ({ id: t.id, producto: PRODUCTO[t.rol_planta], apiAnterior: ultima.get(t.id)?.api ?? null }));
  // Capacidad de almacenamiento: suma de capacidades nominales (20.000 bl según la visita del 10-DIC).
  const conCapacidad = lista.filter((t) => t.capacidad_nominal_bl);
  const capTotal = conCapacidad.reduce((a, t) => a + (t.capacidad_nominal_bl ?? 0), 0);
  const blActual = conCapacidad.reduce((a, t) => a + (ultima.get(t.id)?.bbl_netos ?? 0), 0);
  const tonActual = lista.reduce((a, t) => a + (ultima.get(t.id)?.toneladas ?? 0), 0);
  // Medición de turno de hoy: qué tanques ya se midieron a las 06:00 y a las 18:00.
  const aMedir = lista.filter((t) => t.activo && t.altura_max_mm != null);
  const medido = (tanque: string, turno: string) => deHoy.some((x) => x.tanque === tanque && x.turno === turno);
  const h = 130, top = 20;
  return (
    <section className="mod">
      <Cabecera eyebrow="Producción" titulo="Inventario de tanques" aps={['AP12', 'AP13']}>
        Nivel, barriles a 60 °F y toneladas por tanque desde la medición de turno (6:00 y 18:00) y la tabla de aforo de cada tanque, con la misma fórmula del Excel de Kamca (ASTM D1250).
      </Cabecera>
      <Nota tono="warn">Tanques, tablas de aforo y fórmula vienen del «Reporte inventarios tanques 09-DIC-2026» de Kamca. El nivel del dibujo es el porcentaje de la altura de la tabla de aforo. Capacidades nominales de la visita del 10-DIC: 8.000 bl el 101 y el 102, unos 800 bl cada tanque pequeño.</Nota>
      {capTotal > 0 && (
        <div className="tiles">
          <div className="tile">
            <div className="k">Capacidad de almacenamiento <Real /></div>
            <div className="v">{fmt(capTotal, 0)} <small>bl</small></div>
            <div className="s">{conCapacidad.length} tanques con capacidad nominal</div>
          </div>
          <div className="tile">
            <div className="k">Inventario actual <Aps list={['AP12']} /></div>
            <div className="v">{fmt(blActual, 0)} <small>bl netos</small></div>
            <div className="s">{fmt(tonActual, 1)} t · última medición de cada tanque</div>
          </div>
          <div className="tile">
            <div className="k">Ocupación de planta</div>
            <div className="v">{fmt((blActual / capTotal) * 100, 0)} <small>%</small></div>
            <div className="meter" role="img" aria-label={`${fmt((blActual / capTotal) * 100, 0)} % de ocupación`}><i style={{ width: `${Math.min(100, (blActual / capTotal) * 100).toFixed(2)}%` }} /></div>
            <div className="s">Espacio libre ≈ {fmt(Math.max(0, capTotal - blActual), 0)} bl</div>
          </div>
        </div>
      )}
      <div className="panel">
        <div className="panel-h"><h2>Medición de turno de hoy</h2><p>{hoy.split('-').reverse().join('/')} · {aMedir.length} tanques se miden a las 06:00 y a las 18:00</p></div>
        <div className="tbl"><table>
          <thead><tr><th>Turno</th>{aMedir.map((t) => <th key={t.id} className="mono" style={{ textAlign: 'center' }}>{t.id}</th>)}<th className="r">Medidos</th></tr></thead>
          <tbody>{TURNOS.map((tu) => {
            const n = aMedir.filter((t) => medido(t.id, tu)).length;
            const pasado = tu === '06:00' ? hora >= 7 : hora >= 19;
            return (
              <tr key={tu}>
                <td><b>{tu}</b></td>
                {aMedir.map((t) => <td key={t.id} style={{ textAlign: 'center' }}>
                  {medido(t.id, tu) ? <span title="Medido" style={{ color: 'var(--ok)' }}>✓</span>
                    : <span title={pasado ? 'Falta la medición' : 'Todavía no es la hora'} style={{ color: pasado ? 'var(--alert)' : 'var(--ink-3)' }}>{pasado ? '✗' : '·'}</span>}
                </td>)}
                <td className="r"><Pill tono={n === aMedir.length ? 'ok' : pasado ? 'alert' : 'neutral'}>{n} de {aMedir.length}</Pill></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      </div>
      {confirmar.length > 0 && (
        <Seccion titulo="Tanques por confirmar" resumen={<>{confirmar.length} tanques · {confirmar.map((t) => t.id).join(', ')} (KAM-19)</>} className="sec-warn">
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{confirmar.map((t) => <li key={t.id}><b>Tanque {t.id}</b> — {t.nota}</li>)}</ul>
        </Seccion>
      )}
      <div className="panel">
        <div className="tk-grid">
          {lista.map((t) => {
            const m = ultima.get(t.id);
            const l = m && t.altura_max_mm ? Math.min(100, Math.round((m.altura_mm / t.altura_max_mm) * 100)) : null;
            const fy = top + h * (1 - (l ?? 0) / 100);
            return (
              <div className="tk" key={t.id}>
                <Ir href={`/inventario/${t.id}`} titulo={`Ver la ficha completa del tanque ${t.id}`} />
                <svg viewBox="0 0 120 176" role="img" aria-label={`Tanque ${t.id}${l == null ? ' sin medición' : ` nivel ${l} % de la altura de aforo`}`}>
                  <rect x={10} y={top} width={100} height={h} rx={4} fill="var(--surface-2)" stroke="var(--ink-3)" />
                  {l != null && <>
                    <rect x={11} y={fy} width={98} height={top + h - fy - 1} fill="var(--petrol)" opacity={OPACIDAD[t.rol_planta] ?? 0.6} />
                    <line x1={10} x2={110} y1={fy} y2={fy} stroke="var(--petrol)" strokeWidth={2} />
                  </>}
                  <ellipse cx={60} cy={top} rx={50} ry={6} fill="var(--surface)" stroke="var(--ink-3)" />
                  <text x={60} y={Math.max(fy - 6, top + 18)} textAnchor="middle" style={{ fontSize: 15, fontWeight: 600, fill: 'var(--ink)' }}>{l == null ? '—' : `${l} %`}</text>
                  <text x={60} y={170} textAnchor="middle" className="ax">{PRODUCTO[t.rol_planta]}</text>
                </svg>
                <div style={{ textAlign: 'center' }}><b className="mono">{t.id}</b> {t.por_confirmar ? <PorConectar>por confirmar</PorConectar> : <Real />}</div>
                <div className="small muted" style={{ textAlign: 'center' }}>
                  {t.capacidad_nominal_bl ? `Capacidad ${fmt(t.capacidad_nominal_bl, 0)} bl` : <>Capacidad <PorConectar>por confirmar</PorConectar></>}
                  {t.bbl_max ? <><br />Tabla de aforo hasta {fmt(t.bbl_max, 0)} bl</> : <><br />Sin tabla de aforo</>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {puedeEscribir(u.rol, 'medicion') && <MedicionTurno tanques={medibles} hoy={hoy} turnoSugerido={hora < 12 ? '06:00' : '18:00'} />}
      <Seccion titulo="Última medición por tanque" resumen={<>{lista.length} tanques</>} aps={['AP13']}>
        <div className="tbl"><table>
          <thead><tr><th>Tanque</th><th>Producto</th><th>Fecha</th><th className="r">Altura mm</th><th className="r">Agua mm</th><th className="r">API</th><th className="r">Temp. °F</th><th className="r">VCF</th><th className="r">Bl brutos</th><th className="r">Bl netos 60 °F</th><th className="r">Toneladas</th><th className="r">Entradas 7 días</th><th className="r">Días de inventario</th></tr></thead>
          <tbody>
            {lista.map((t) => {
              const m = ultima.get(t.id);
              return (
                <tr key={t.id}>
                  <td className="mono"><Link href={`/inventario/${t.id}`}>{t.id}</Link></td>
                  <td>{PRODUCTO[t.rol_planta]}{t.obs_excel ? <div className="small muted">{t.obs_excel}</div> : null}</td>
                  {m ? <>
                    <td>{m.fecha.split('-').reverse().join('/')}{m.turno ? ` ${m.turno}` : ''}<div className="small muted">{m.origen === 'excel_09dic' ? 'Excel 09-DIC' : fmtFecha(m.creado)}</div></td>
                    <td className="r">{fmt(m.altura_mm, 0)}</td><td className="r">{fmt(m.agua_mm, 0)}</td>
                    <td className="r">{fmt(m.api, 1)}</td><td className="r">{fmt(m.temp_f, 0)}</td><td className="r">{fmt(m.vcf, 4)}</td>
                    <td className="r">{fmt(m.bbl_brutos)}</td><td className="r"><b>{fmt(m.bbl_netos)}</b></td><td className="r"><b>{fmt(m.toneladas)}</b></td>
                  </> : <td colSpan={9}>{t.activo ? <Pill tono="warn">Sin medición</Pill> : <Pill tono="neutral">No se mide (por confirmar)</Pill>}</td>}
                  <td className="r">{entro.has(t.id) ? <>{fmt(entro.get(t.id)!.toneladas)} t<div className="small muted">{entro.get(t.id)!.recepciones} recepción(es)</div></> : '—'}</td>
                  <td className="r"><PorConectar /></td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      </Seccion>
    </section>
  );
}
