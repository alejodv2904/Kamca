import { Alerta, Aps, Cabecera, Ejemplo, Pill, PorConectar, Nota, Recorte, Seccion } from '@/components/ui';
import { documentosTransporte, transportadoras, usuariosTransportadoras, viajes as viajesReales } from '@/lib/cadena-datos';
import { fmt, fmtFecha } from '@/lib/calculos';
import { mulas, ordenesCompra, type Mula } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import { diasHasta, estadoDocumento, TIPOS_DOCUMENTO, TIPOS_NOVEDAD, type TipoDocumento, type TipoNovedad } from '@/lib/transporte';
import Documentos from './Documentos';
import Empresas from './Empresas';
import NuevoViaje from './NuevoViaje';
import Novedad from './Novedad';

export const metadata = { title: 'Transporte y GPS · KAMCA' };

const SALIDAS_ORIGEN: Record<string, [number, number]> = {
  Meta: [-73.6, 4.1], Santander: [-73.85, 7.07], Casanare: [-72.4, 5.3],
};
const CONTORNO: [number, number][] = [[-77.4, 8.6], [-76.8, 8.4], [-76.2, 9.3], [-75.6, 9.6], [-75.5, 10.4], [-74.8, 11.0], [-74.2, 11.3], [-73.3, 11.3], [-72.2, 12.0], [-71.7, 12.4], [-71.2, 12.1], [-71.9, 11.6], [-72.3, 11.1], [-72.9, 10.4], [-72.8, 9.1], [-72.4, 8.2], [-72.3, 7.4], [-71.0, 7.0], [-69.4, 6.1], [-67.8, 6.2], [-67.5, 5.5], [-67.8, 4.3], [-67.3, 3.4], [-67.9, 2.8], [-67.4, 2.1], [-67.0, 1.2], [-69.8, 1.1], [-69.4, 0.4], [-70.0, -0.2], [-69.6, -1.0], [-69.9, -4.2], [-70.7, -3.8], [-72.0, -2.4], [-73.6, -1.2], [-75.2, -0.1], [-77.0, 0.6], [-78.8, 1.5], [-77.4, 4.0], [-77.3, 6.0], [-77.9, 7.2]];

const P = (lon: number, lat: number): [number, number] => [(lon + 79.5) * 25, (12.8 - lat) * 21.4];

function Mapa({ lista }: { lista: Mula[] }) {
  const ctg = P(-75.5, 10.4);
  const d = 'M' + CONTORNO.map((c) => P(...c).map((n) => n.toFixed(1)).join(',')).join('L') + 'Z';
  return (
    <svg viewBox="0 0 340 372" style={{ width: '100%', maxWidth: 440, display: 'block', margin: '0 auto' }} role="img"
      aria-label="Esquema de Colombia con rutas de ejemplo hacia Cartagena">
      <path d={d} className="map-co" />
      <text x={230} y={300} className="map-lbl" style={{ fontSize: 12, fill: 'var(--ink-3)' }}>Colombia · esquema</text>
      <circle cx={ctg[0]} cy={ctg[1]} r={20} className="map-geo" />
      {lista.map((t) => {
        const o = P(...(SALIDAS_ORIGEN[t.origen] ?? [-73.5, 5]));
        const cx = (o[0] + ctg[0]) / 2 - 30, cy = (o[1] + ctg[1]) / 2, tt = t.progreso;
        const x = (1 - tt) ** 2 * o[0] + 2 * (1 - tt) * tt * cx + tt * tt * ctg[0];
        const y = (1 - tt) ** 2 * o[1] + 2 * (1 - tt) * tt * cy + tt * tt * ctg[1];
        const col = t.estado_clase === 'alert' ? 'var(--alert)' : t.estado_clase === 'warn' ? 'var(--warn)' : 'var(--petrol)';
        return (
          <g key={t.id}>
            <path d={`M${o[0].toFixed(1)},${o[1].toFixed(1)} Q${cx},${cy} ${ctg[0].toFixed(1)},${ctg[1].toFixed(1)}`}
              className={`map-route ${t.estado_clase === 'alert' ? 'alert' : ''}`} />
            <circle cx={o[0]} cy={o[1]} r={3.5} className="map-city" />
            <text x={o[0] + 7} y={o[1] + 4} className="map-lbl">{t.origen} (ej.)</text>
            <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={6.5} fill={col} className="map-truck"
              data-tip={`<b>${t.id}</b> · ${t.origen}<br>${t.estado_txt} · ETA ${t.eta}`} />
          </g>
        );
      })}
      <rect x={ctg[0] - 5} y={ctg[1] - 5} width={10} height={10} className="map-plant" />
      <text x={ctg[0] + 24} y={ctg[1] - 6} className="map-lbl" style={{ fontWeight: 600, fill: 'var(--ink)' }}>Planta Mamonal</text>
      <text x={ctg[0] + 24} y={ctg[1] + 8} className="map-lbl">Cartagena · geocerca</text>
    </svg>
  );
}

export default async function Transporte() {
  const u = await exigirModulo('transporte');
  // La transportadora es externa: ve y reporta solo sus viajes, sin los resultados internos de planta.
  const externa = u.rol === 'transportadora';
  const empresa = externa ? u.transportadora : null;
  const [lista, viajes, ocs, empresas, docs, usuariosExt] = await Promise.all([
    mulas(), viajesReales(30, empresa?.nombre), ordenesCompra(), transportadoras(),
    documentosTransporte(empresa?.id), puedeEscribir(u.rol, 'transportadoras') ? usuariosTransportadoras() : Promise.resolve([]),
  ]);
  const enRuta = viajes.filter((v) => v.estado === 'en_ruta');
  const activas = empresas.filter((e) => e.activo).map((e) => ({ id: e.id, nombre: e.nombre }));
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const avisos = docs.map((d) => ({ ...d, estado: estadoDocumento(d.vence, hoy), dias: diasHasta(d.vence, hoy) })).filter((d) => d.estado !== 'vigente');
  return (
    <section className="mod">
      <Cabecera eyebrow="Transporte" titulo="Transporte y GPS" aps={['AP4', 'AP5', 'AP6']}>
        Mulas en tránsito desde los pozos hacia Mamonal, con ETA y alertas de geocerca. Hoy el seguimiento es por llamadas (~2 h/día); con la integración GPS bastan 0,5 h/día.
      </Cabecera>
      {externa
        ? <Nota>Registre aquí cada viaje con su manifiesto. Solo se aceptan los vehículos con destino a la planta KAMCA en Mamonal. Reporte en la misma pantalla cualquier novedad en ruta.</Nota>
        : <Nota>Las mulas en ruta, el mapa y las alertas de geocerca son <b>ejemplo</b> hasta conectar la API del GPS del transportador <PorConectar />. Los viajes registrados con manifiesto y sus novedades son datos reales.</Nota>}
      {avisos.length > 0 && (
        <div className="panel">
          <div className="panel-h"><h2>Documentos vencidos o por vencer <span className="cnt">{avisos.length}</span></h2><p>Un viaje con un documento vencido del vehículo o del conductor no se puede cargar</p></div>
          <Recorte n={4} texto="documentos más" envolver={(x) => <div className="alerts">{x}</div>} items={avisos.map((d) => (
            <Alerta key={d.id} sev={d.estado === 'vencido' ? 'crit' : 'warn'}
              etiqueta={d.estado === 'vencido' ? 'Vencido' : 'Por vencer'}
              titulo={`${TIPOS_DOCUMENTO[d.tipo as TipoDocumento]?.nombre ?? d.tipo} · ${d.sujeto}`}
              detalle={`${externa ? '' : d.empresa + ' · '}${d.estado === 'vencido' ? `venció hace ${-d.dias} día${d.dias === -1 ? '' : 's'}` : d.dias === 0 ? 'vence hoy' : `vence en ${d.dias} día${d.dias === 1 ? '' : 's'}`} (${d.vence.split('-').reverse().join('/')})${d.ejemplo ? ' · ejemplo' : ''}`} />
          ))} />
        </div>
      )}
      {puedeEscribir(u.rol, 'viaje') && <NuevoViaje ordenes={ocs.filter((o) => o.estado === 3).map((o) => o.id)} transportadora={empresa?.nombre} empresas={activas} />}
      {puedeEscribir(u.rol, 'novedad') && <Novedad viajes={enRuta.map((v) => ({ id: v.id, placa: v.placa, manifiesto: v.manifiesto }))} />}
      <Seccion titulo={externa ? 'Documentos de sus vehículos y conductores' : 'Documentos de vehículos y conductores'}
        resumen={<>{docs.length} documentos · SOAT, técnico-mecánica, póliza, licencia y curso · aviso {avisos.length ? `en ${avisos.length}` : 'sin pendientes'}</>}>
        {docs.length === 0 ? <p className="small muted">Todavía no hay documentos registrados.</p> : (
          <div className="tbl"><table>
            <thead><tr>{!externa && <th>Empresa</th>}<th>Documento</th><th>Placa o cédula</th><th>Número</th><th>Vence</th><th>Estado</th></tr></thead>
            <tbody>{docs.map((d) => {
              const est = estadoDocumento(d.vence, hoy);
              return (
                <tr key={d.id}>
                  {!externa && <td>{d.empresa}</td>}
                  <td>{TIPOS_DOCUMENTO[d.tipo as TipoDocumento]?.nombre ?? d.tipo}{d.ejemplo ? <> <Ejemplo /></> : null}</td>
                  <td className="mono">{d.sujeto}</td><td className="mono">{d.numero ?? '—'}</td>
                  <td>{d.vence.split('-').reverse().join('/')}</td>
                  <td><Pill tono={est === 'vencido' ? 'alert' : est === 'por_vencer' ? 'warn' : 'ok'}>{est === 'vencido' ? 'Vencido' : est === 'por_vencer' ? 'Por vencer' : 'Vigente'}</Pill></td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
        {puedeEscribir(u.rol, 'documento') && <div style={{ marginTop: 12 }}><Documentos empresas={externa ? undefined : activas} /></div>}
      </Seccion>
      {puedeEscribir(u.rol, 'transportadoras') && <Empresas empresas={empresas} usuarios={usuariosExt} />}
      <div className="panel">
        <div className="panel-h"><h2>{externa ? 'Sus viajes' : 'Viajes de crudo'}</h2><p>{externa ? 'Manifiesto → ruta → llegada a planta' : 'Manifiesto → mula → llegada → laboratorio → recepción → tanque'}</p></div>
        {viajes.length === 0 ? <p className="small muted">Todavía no hay viajes registrados. Se registran desde una orden de compra con el transporte programado.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>Viaje</th><th>OC</th><th>Placa</th><th>Transportadora · manifiesto</th><th>Origen</th><th className="r">Tiquete</th><th>Llegada</th><th>Novedad</th>{!externa && <><th>Laboratorio</th><th>Recepción</th><th>Tanque</th></>}</tr></thead>
            <tbody>
              {viajes.map((v) => (
                <tr key={v.id}>
                  <td className="mono">{v.id}</td><td className="mono">{v.oc}</td><td className="mono">{v.placa}</td>
                  <td>{v.transportadora ?? '—'}{v.manifiesto && <> · <span className="mono">{v.manifiesto}</span></>}</td>
                  <td>{v.origen_carga ?? '—'}</td>
                  <td className="r">{fmt(v.galones_origen, 0)} gal · API {fmt(v.api_origen, 1)}</td>
                  <td>{v.estado === 'en_ruta' ? <Pill tono="info">En ruta</Pill> : fmtFecha(v.llegada)}</td>
                  <td>{v.novedad_tipo
                    ? <span title={v.novedad_detalle ?? undefined}><Pill tono={v.estado === 'en_ruta' ? 'warn' : 'neutral'}>{TIPOS_NOVEDAD[v.novedad_tipo as TipoNovedad] ?? v.novedad_tipo}</Pill>{v.novedades > 1 && <span className="small muted"> +{v.novedades - 1}</span>}</span>
                    : '—'}</td>
                  {!externa && <><td>{!v.muestra ? '—' : v.muestra_estado === 'en_analisis' ? <Pill tono="info">En análisis</Pill> : <Pill tono={v.conforme ? 'ok' : 'alert'}>{v.conforme ? 'Conforme' : 'Reproceso'}</Pill>}</td>
                  <td>{v.recepcion ? <span className="mono">{v.recepcion}</span> : '—'}</td>
                  <td className="mono">{v.tanque ?? (v.recepcion ? 'espera lab.' : '—')}</td></>}
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      {!externa && <div className="grid g-main">
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="panel-h" style={{ margin: 0 }}><h2>Mulas en ruta</h2><Ejemplo /></div>
          <div className="tbl"><table>
            <thead><tr><th>Mula</th><th>Origen</th><th>OC</th><th className="r">Avance</th><th>ETA planta</th><th>Estado GPS</th></tr></thead>
            <tbody>
              {lista.map((t) => (
                <tr key={t.id}>
                  <td><b>{t.id}</b></td><td>{t.origen}</td><td className="mono">{t.oc}</td>
                  <td className="r">{Math.round(t.progreso * 100)} %</td><td>{t.eta}</td>
                  <td><Pill tono={t.estado_clase}>{t.estado_txt}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <h3>Alertas de geocerca <Aps list={['AP6']} /></h3>
          <Recorte n={1} texto="alertas más" envolver={(x) => <div className="alerts">{x}</div>} items={[
            <Alerta key="g0" sev="crit" etiqueta="Alerta · ejemplo" titulo="Mula ej. 2 · parada no autorizada" detalle="25 min detenida fuera de los puntos autorizados. Se avisa a Logística y se abre novedad." aps={['AP6']} />,
            <Alerta key="g1" sev="warn" etiqueta="Advertencia · ejemplo" titulo="Mula ej. 3 · salió del corredor de ruta" detalle="Desvío de la ruta asignada. Requiere confirmación del transportador." aps={['AP6']} />,
            <Alerta key="g2" sev="info" etiqueta="Aviso · ejemplo" titulo="Mula ej. 1 · ETA dentro de la cita" detalle="Entra a la geocerca de planta ≈ 16:40; portería la recibe con QR." aps={['AP6']} />,
          ]} />
          <Nota tono="apn"><b>Tiquete digital de origen (AP5):</b> peso, API, temperatura, sellos y fotos tomados en el pozo desde la app móvil, aun sin señal. Es la base de la conciliación al llegar a planta.</Nota>
        </div>
        <div className="panel">
          <div className="panel-h"><h2>Mapa esquemático</h2><p>No a escala · sin mapas externos</p></div>
          <Mapa lista={lista} />
        </div>
      </div>}
    </section>
  );
}
