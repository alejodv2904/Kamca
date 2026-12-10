import { Aps, Cabecera, Pill, PorConectar, Real, Nota, Seccion } from '@/components/ui';
import { fmt, fmtFecha } from '@/lib/calculos';
import { inicioTurnoUtc } from '@/lib/balance';
import { entradasPorTanque } from '@/lib/cadena-datos';
import { tanques, ultimasMediciones } from '@/lib/inventario-datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import MedicionTurno from './MedicionTurno';

export const metadata = { title: 'Inventario · KAMCA' };

const PRODUCTO: Record<string, string> = {
  crudo_especificacion: 'Crudo en especificación', crudo_reproceso: 'Crudo en reproceso', nafta: 'Nafta',
  proceso: 'Proceso', sedimentos: 'Sedimentos',
};
const OPACIDAD: Record<string, number> = { crudo_especificacion: 0.85, crudo_reproceso: 0.7, nafta: 0.45, proceso: 0.6, sedimentos: 0.3 };

export default async function Inventario() {
  const u = await exigirModulo('inventario');
  const hace7 = new Date(Date.now() - 7 * 86400_000).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const [lista, medidas, entradas] = await Promise.all([tanques(), ultimasMediciones(), entradasPorTanque(inicioTurnoUtc(hace7))]);
  const entro = new Map(entradas.map((e) => [e.tanque, e]));
  const ultima = new Map(medidas.map((m) => [m.tanque, m]));
  const confirmar = lista.filter((t) => t.por_confirmar);
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const hora = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Bogota' })) % 24;
  const medibles = lista.filter((t) => t.activo && t.altura_max_mm != null)
    .map((t) => ({ id: t.id, producto: PRODUCTO[t.rol_planta], apiAnterior: ultima.get(t.id)?.api ?? null }));
  const h = 130, top = 20;
  return (
    <section className="mod">
      <Cabecera eyebrow="Producción" titulo="Inventario de tanques" aps={['AP12', 'AP13']}>
        Nivel, barriles a 60 °F y toneladas por tanque desde la medición de turno (6:00 y 18:00) y la tabla de aforo de cada tanque, con la misma fórmula del Excel de Kamca (ASTM D1250).
      </Cabecera>
      <Nota tono="warn">Tanques, tablas de aforo y fórmula vienen del «Reporte inventarios tanques 09-DIC-2026» de Kamca. El nivel del dibujo es el porcentaje de la altura de la tabla de aforo, no de la capacidad nominal (solo se conoce la de los tanques 101 y 102).</Nota>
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
                  <td className="mono">{t.id}</td>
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
