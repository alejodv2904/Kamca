import Link from 'next/link';
import { Alerta, Aps, Ir, Cabecera, Plegable, Recorte, Seccion, Ejemplo, Pill, PorConectar, Real, type Severidad } from '@/components/ui';
import { BotonSupuestos } from '@/components/Shell';
import { CLASE_DECISION, calc, conciliar, fmt, fmtS } from '@/lib/calculos';
import { crudoEnCamino, documentosTransporte } from '@/lib/cadena-datos';
import { parametrosCompra, tanquesBarcaza, ultimoDespacho } from '@/lib/datos';
import { tanques as tanquesPlanta, TURNOS, turnosDelDia, ultimasMediciones } from '@/lib/inventario-datos';
import { estadoDocumento } from '@/lib/transporte';
import { exigirModulo } from '@/lib/usuarios';

export const metadata = { title: 'Tablero · KAMCA' };

const ALERTAS: { s: Severidad; t: string; d: string; ap: string[]; go: string }[] = [
  { s: 'crit', t: 'Remisión 654 escrita a mano como 684', d: 'Despacho del 30/09 a QUIMSAM. La remisión impresa es la 654; la plantilla dice 684.', ap: ['AP16'], go: 'despacho' },
  { s: 'crit', t: '5 campos vacíos en la plantilla del 30/09', d: 'Densidad a 15 °C, N.º de precinto de la contramuestra, hora de pesaje, operador de báscula y código SICOM.', ap: ['AP9', 'AP10', 'AP16'], go: 'despacho' },
  { s: 'warn', t: 'Producto con dos nombres', d: '"Diluyente liviano" en guía y remisión; "Nafta" en la plantilla de control y calidad.', ap: ['AP16'], go: 'despacho' },
  { s: 'warn', t: 'Tanque 3B: la densidad no corresponde al API', d: 'La hoja usa 0,9653 con API 17,3. La correcta es 141,5 / 148,8 = 0,9509.', ap: ['AP13'], go: 'barcaza' },
  { s: 'warn', t: 'Tanque 3E: factor copiado del 1B', d: 'Usa 279,70 gal/t con la densidad del 1B. Con API 17,1 la densidad es 0,9522.', ap: ['AP13'], go: 'barcaza' },
  { s: 'info', t: 'Conciliación −0,24 % sujeta a la base de 60 °F', d: 'Vale si los 11.260 gal están corregidos a 60 °F. Si fueran brutos a 89 °F, la diferencia sería ≈ +1,4 % y saldría de la tolerancia.', ap: ['AP11'], go: 'despacho' },
];

const CUELLOS: [string, string, string, string[]][] = [
  ['Factura después del despacho', 'Retrasa el recaudo', '8–24 h', ['AP16']],
  ['Aprobación de la orden de compra', 'La oferta puede irse a otro comprador', '4 h', ['AP3']],
  ['Medición y cálculo de la barcaza', 'Fórmulas copiadas', '3 h', ['AP13']],
  ['Balance de masa diario', 'En Excel', '3 h', ['AP14']],
  ['Conciliación de recepción', 'Pesos en notas adhesivas · por mula', '45 min', ['AP11']],
  ['Espera de ingreso del vehículo', 'Sin cita programada · medido 30/09', '17 min', ['AP7']],
];

const KPIS: [React.ReactNode, React.ReactNode, string][] = [
  ['Tiempo de recepción por mula', '4,3 h', '≤ 2,5 h'],
  ['Tiempo de despacho de nafta (llegada → salida)', '2,3 h (137 min, medido; salida por confirmar)', '≤ 1,0 h'],
  ['Tiempo de despacho a factura', '8–24 h', '< 1 h'],
  ['Merma pozo → planta (% en masa)', <span className="pc" key="a">sin medir</span>, '≤ 0,3 %'],
  ['Merma de planta (% en masa)', <span className="pc" key="b">sin medir</span>, 'Meta tras 3 meses de datos'],
  ['Conciliaciones dentro de tolerancia', <span className="pc" key="c">sin medir</span>, '≥ 95 %'],
  ['Documentos con error o campo vacío', '5 en 1 despacho revisado', '0 %'],
  [<>Horas-persona administrativas por mula<br /><span className="small muted">Esfuerzo de personal; distinto del tiempo transcurrido administrativo del flujograma (140 → 50 min)</span></>, '1,6 h-persona', '0,4 h-persona'],
  ['Margen por mula vs Brent', 'sin calcular', 'Visible antes de cada compra'],
];

export default async function Tablero({ searchParams }: { searchParams: Promise<{ 'sin-permiso'?: string }> }) {
  await exigirModulo('tablero');
  const sinPermiso = (await searchParams)['sin-permiso'];
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const [p, tanques, desp, mediciones, tPlanta, camino, deHoy, docs] = await Promise.all([
    parametrosCompra(), tanquesBarcaza(), ultimoDespacho(), ultimasMediciones(), tanquesPlanta(), crudoEnCamino(), turnosDelDia(hoy), documentosTransporte(),
  ]);
  // Medición de turno de hoy (06:00 y 18:00) sobre los tanques que se miden.
  const aMedir = tPlanta.filter((t) => t.activo && t.altura_max_mm != null).map((t) => t.id);
  const turnoHoy = TURNOS.map((tu) => ({ tu, n: aMedir.filter((id) => deHoy.some((x) => x.tanque === id && x.turno === tu)).length }));
  // Documentos de transportadoras vencidos o por vencer.
  const docsVencidos = docs.filter((d) => estadoDocumento(d.vence, hoy) === 'vencido').length;
  const docsPorVencer = docs.filter((d) => estadoDocumento(d.vence, hoy) === 'por_vencer').length;
  // Inventario de planta: la medición vigente de cada tanque activo (la misma que ve Inventario),
  // para que gerencia y comercial lo consulten sin llamar a planta ni esperar el pantallazo.
  const activos = new Map(tPlanta.filter((t) => t.activo).map((t) => [t.id, t.rol_planta]));
  const vigentes = mediciones.filter((m) => activos.has(m.tanque));
  const tonCrudo = vigentes.filter((m) => String(activos.get(m.tanque)).startsWith('crudo')).reduce((a, m) => a + m.toneladas, 0);
  const tonTotal = vigentes.reduce((a, m) => a + m.toneladas, 0);
  const capPlanta = tPlanta.reduce((a, t) => a + (t.capacidad_nominal_bl ?? 0), 0);
  const blPlanta = vigentes.filter((m) => tPlanta.find((t) => t.id === m.tanque)?.capacidad_nominal_bl).reduce((a, m) => a + m.bbl_netos, 0);
  const ultima = vigentes.map((m) => `${m.fecha} ${m.turno ?? ''}`.trim()).sort().at(-1) ?? '';
  const ultimaMed = ultima.slice(0, 10).split('-').reverse().join('/') + ultima.slice(10);
  const r = calc(p);
  const total = tanques.reduce((s, t) => s + t.on, 0);
  const cap = tanques.reduce((s, t) => s + t.cap, 0);
  const ocup = (total / cap) * 100;
  const conc = desp ? conciliar(desp.kg_netos, desp.galones, desp.api, 0.5) : null;

  return (
    <section className="mod">
      <Cabecera eyebrow="Gerencia" titulo="Tablero de operaciones" aps={['AP17']}
        extra={<BotonSupuestos>Supuestos a confirmar · 7</BotonSupuestos>}>
        Miércoles 7 de octubre de 2026 · Planta Mamonal, Km 12 Cra. 56 No. 02-100. Las cifras reales vienen de los documentos del despacho del 30/09 y de la hoja de la barcaza; lo demás está marcado como ejemplo o por conectar.
      </Cabecera>

      {sinPermiso && <div className="note alert" role="alert">Su rol no tiene acceso al módulo «{sinPermiso}».</div>}

      <div className="tiles t6">
        <div className="tile">
          <Ir href="/barcaza" titulo="Ver la barcaza Opita tanque por tanque" />
          <div className="k">Ocupación barcaza Opita <Aps list={['AP13']} /></div>
          <div className="v">{fmt(ocup, 0)} <small>%</small></div>
          <div className="meter" role="img" aria-label={`${fmt(ocup, 0)} % de ocupación`}><i style={{ width: `${ocup.toFixed(2)}%` }} /></div>
          <div className="s">{fmt(total, 1)} t de {fmt(cap, 0)} t · total real <Link href="/barcaza">Ver barcaza</Link></div>
        </div>
        <div className="tile">
          <Ir href={desp ? `/despacho?id=${desp.id}` : '/despacho'} titulo="Ver la ficha completa del despacho" />
          <div className="k">Último despacho de nafta <Real /></div>
          {desp && conc ? (
            <>
              <div className="v">{fmt(desp.galones, 0)} <small>gal</small></div>
              <div className="s">{desp.fecha.split('-').reverse().join('/')} · {desp.cliente} · remisión {desp.remision} · {fmt(desp.kg_netos, 0)} kg netos</div>
              <div><Pill tono={Math.abs(conc.dif) <= 0.5 ? 'ok' : 'alert'}>Conciliación {fmtS(conc.dif, 2)} %</Pill> <span className="small muted">sujeta a 60 °F</span></div>
            </>
          ) : <div className="s">Sin despachos registrados.</div>}
        </div>
        <div className="tile">
          <Ir href="/indicadores" titulo="Abrir la calculadora de margen" />
          <div className="k">Margen por mula <Ejemplo /></div>
          <div className="v">US$ {fmt(r.mulaUS, 0)}<small>/mula</small></div>
          <div className="s">{fmt(r.margen, 2)} US$/bl · COP {fmt(r.mulaCOP / 1e6, 1)} M</div>
          <div><Pill tono={CLASE_DECISION[r.dec]}>{r.dec}</Pill> <Link className="small" href="/indicadores">Calculadora</Link></div>
        </div>
        <div className="tile">
          <Ir href="/indicadores" titulo="Ver precios y margen" />
          <div className="k">Brent · TRM hoy <Aps list={['AP2']} /></div>
          <div className="v">{fmt(p.brent, 2)} <small>US$/bl</small></div>
          <div className="s">TRM {fmt(p.trm, 2)} COP/US$ · 7 oct 2026</div>
        </div>
        <div className="tile">
          <Ir href="/inventario" titulo="Ver el inventario de tanques" />
          <div className="k">Inventario en tanques <Aps list={['AP12']} /></div>
          {vigentes.length ? (
            <>
              <div className="v">{fmt(tonTotal, 1)} <small>t</small></div>
              <div className="s">{fmt(tonCrudo, 1)} t de crudo · {vigentes.length} tanques medidos · última medición {ultimaMed}</div>
              {capPlanta > 0 && <div className="s">{fmt(blPlanta, 0)} bl de {fmt(capPlanta, 0)} bl de capacidad ({fmt((blPlanta / capPlanta) * 100, 0)} %)</div>}
              <div className="s">Turno de hoy: {turnoHoy.map((x) => `${x.tu} ${x.n}/${aMedir.length}`).join(' · ')}</div>
            </>
          ) : <div className="s">Sin mediciones de turno registradas.</div>}
        </div>
        <div className="tile">
          <Ir href="/transporte" titulo="Ver transporte y GPS" />
          <div className="k">Crudo en camino <Aps list={['AP6']} /></div>
          <div className="v">{camino.viajes} <small>{camino.viajes === 1 ? 'mula' : 'mulas'}</small></div>
          <div className="s">{fmt(camino.galones ?? 0, 0)} gal de tiquete con manifiesto hacia planta · posición GPS <span className="pc">[por conectar]</span></div>
          {(camino.con_novedad > 0 || docsVencidos > 0 || docsPorVencer > 0) && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {camino.con_novedad > 0 && <Pill tono="warn">{camino.con_novedad} con novedad en ruta</Pill>}
            {docsVencidos > 0 && <Pill tono="alert">{docsVencidos} documento{docsVencidos === 1 ? '' : 's'} vencido{docsVencidos === 1 ? '' : 's'}</Pill>}
            {docsPorVencer > 0 && <Pill tono="warn">{docsPorVencer} por vencer</Pill>}
          </div>}
        </div>
      </div>

      <div className="grid g-main">
        <div className="panel">
          <div className="panel-h"><h2>Alertas abiertas <span className="cnt">{ALERTAS.length}</span></h2><p>De la revisión de documentos del 30/09 y la hoja de la barcaza</p></div>
          <Recorte n={3} texto="alertas más" envolver={(x) => <div className="alerts">{x}</div>} items={ALERTAS.map((a) => (
            <Alerta key={a.t} sev={a.s} titulo={a.t} detalle={a.d} aps={a.ap} enlace={{ href: '/' + a.go, texto: 'Ver →' }} />
          ))} />
        </div>
        <div className="panel">
          <div className="panel-h"><h2>Cuellos de botella hoy</h2><p>Tiempo de gestión actual</p></div>
          <Recorte n={3} envolver={(x) => <ol className="rank">{x}</ol>} items={CUELLOS.map((b, i) => (
            <li key={b[0]}>
              <span className="i">{i + 1}</span>
              <div><div className="rk-t">{b[0]} <Aps list={b[3]} /></div><div className="small muted">{b[1]}</div></div>
              <span className="tm">{b[2]}</span>
            </li>
          ))} />
          <Plegable className="small muted" style={{ marginTop: 8 }}>Solo los 17 min de espera están medidos (30/09). Los demás tiempos son estimados a validar en campo.</Plegable>
        </div>
      </div>

      <Seccion titulo="Indicadores de gestión" resumen={`${KPIS.length} indicadores · hoy (estimado) y meta con la plataforma`}>
        <div className="tbl"><table>
          <thead><tr><th>Indicador</th><th>Hoy</th><th>Meta</th></tr></thead>
          <tbody>{KPIS.map((k, i) => <tr key={i}><td>{k[0]}</td><td>{k[1]}</td><td><b>{k[2]}</b></td></tr>)}</tbody>
        </table></div>
      </Seccion>
    </section>
  );
}
