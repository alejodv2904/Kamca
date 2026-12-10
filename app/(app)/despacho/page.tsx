import Link from 'next/link';
import type { ReactNode } from 'react';
import { Aps, Cabecera, Pill, Real, Nota, Seccion, Recorte, Plegable } from '@/components/ui';
import { DR, fmt, fmtFecha } from '@/lib/calculos';
import { despachos, remisionesRepetidas } from '@/lib/datos';
import {
  CHECKLIST, SECCIONES, criticas, densidadCalculada, eventos, minutos, revisar, type Alerta, type Campo, type Despacho as TDespacho,
} from '@/lib/despacho';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import { BotonGenerar, Conciliacion } from './Cliente';

export const metadata = { title: 'Despacho · KAMCA' };

const fechaCorta = (f: string) => f.split('-').reverse().join('/');

function valor(d: TDespacho, c: Campo): ReactNode {
  const v = d[c.k];
  if (v == null || String(v).trim() === '') return null;
  if (c.tipo === 'fecha') return fechaCorta(String(v));
  if (c.tipo === 'num') return `${fmt(Number(v), c.dec ?? 2)}${c.unidad ? ' ' + c.unidad : ''}`;
  if (['remision', 'guia', 'orden_cargue', 'placa', 'placa_tanque', 'sellos', 'precinto', 'codigo_sicom'].includes(c.k)) return <span className="mono">{String(v)}</span>;
  return String(v);
}

function Ficha({ d, alertas, escribe }: { d: TDespacho; alertas: Alerta[]; escribe: boolean }) {
  const marcados = new Set(alertas.filter((a) => a.nivel === 'crit' && a.campo).map((a) => a.campo));
  return (
    <>
      {SECCIONES.map((s) => {
        // Las secciones completas y sin observaciones quedan plegadas: solo se ve lo que hay que atender.
        const problemas = s.campos.filter((c) => (valor(d, c) == null && c.doc) || marcados.has(c.k)).length;
        return (
        <details className="sheet-sec" key={s.id} open={problemas > 0}>
          <summary>
            <span className="sec-ch" aria-hidden="true" />
            <h3>{s.titulo} {s.aps.length > 0 && <Aps list={s.aps} />}</h3>
            <span className={'sec-r' + (problemas ? ' mal' : '')}>{problemas ? `${problemas} por atender` : `${s.campos.length} campos completos`}</span>
          </summary>
          <div className="fields">
            {s.campos.map((c) => {
              const v = valor(d, c);
              const vacio = v == null && c.doc;
              let nota = c.nota;
              if (c.k === 'densidad15') nota = `Calculada: ≈ ${fmt(densidadCalculada(d.api), 1)} kg/m³ (DR ${fmt(DR(d.api), 4)})`;
              if (c.k === 'producto' && d.producto_plantilla && d.producto_plantilla !== d.producto) nota = `En la plantilla: «${d.producto_plantilla}»`;
              if (c.k === 'remision' && d.remision_escrita && d.remision_escrita !== d.remision) nota = `Escrita a mano como ${d.remision_escrita}`;
              const flag = !vacio && marcados.has(c.k);
              const clase = `f${vacio ? ' vacio' : flag ? ' flag' : ''}`;
              const cuerpo = <><span>{c.et}</span><b>{v ?? (c.doc ? 'Vacío' : '—')}</b>{(vacio || flag) && nota && <em className="small">{nota}</em>}</>;
              // Con permiso de escritura, el recuadro abre el formulario en ese mismo campo.
              return escribe
                ? <Link key={c.k} className={clase} href={`/despacho/${d.id}/editar#d-${c.k}`} title={`Abrir «${c.et}» en el formulario`}>{cuerpo}</Link>
                : <div key={c.k} className={clase} title={nota ?? undefined}>{cuerpo}</div>;
            })}
          </div>
          {s.id === 'veh' && (
            <div style={{ marginTop: 10 }} className="small">
              <b>Lista de chequeo:</b> {CHECKLIST.join(' · ')} — <span className={(d.checklist_ok ?? 0) === CHECKLIST.length ? 'seal-ok' : ''}>{d.checklist_ok ?? 0} de {CHECKLIST.length} «Sí»</span>
            </div>
          )}
        </details>
        );
      })}
    </>
  );
}

/** Línea de tiempo con las horas registradas: espera, cargue y lo que sigue hasta la salida. */
function Linea({ d }: { d: TDespacho }) {
  const ev = eventos(d);
  if (ev.length < 2) return <p className="small muted">Registre al menos dos horas (ingreso, cargue, salida) para ver la línea de tiempo.</p>;
  const t0 = ev[0].m - 15, t1 = Math.max(ev[ev.length - 1].m + 30, t0 + 60);
  const X = (m: number) => (((m - t0) / (t1 - t0)) * 100).toFixed(2) + '%';
  const ing = minutos(d.hora_ingreso), ini = minutos(d.hora_inicio_cargue), fin = minutos(d.hora_fin_cargue), sal = minutos(d.hora_salida);
  const seg = (a: number | null, b: number | null, fondo: string, tip: string) =>
    a != null && b != null && b > a ? <div className="tseg" style={{ left: X(a), width: `calc(${X(b)} - ${X(a)})`, background: fondo }} data-tip={tip} /> : null;
  return (
    <div className="timeline"><div className="tl">
      <div className="track" />
      {seg(ing, ini, 'var(--warn)', `Espera de ingreso: <b>${ing != null && ini != null ? ini - ing : 0} min</b>`)}
      {seg(ini, fin, 'var(--petrol)', `Cargue: <b>${ini != null && fin != null ? fin - ini : 0} min</b>`)}
      {seg(fin, sal ?? t1, 'repeating-linear-gradient(135deg,var(--line) 0 4px,transparent 4px 8px)',
        sal != null ? `Pesaje, documentos y salida: <b>${sal - (fin ?? 0)} min</b>` : 'Sin hora de salida registrada')}
      {ev.map((e, i) => <div key={e.texto} className={`ev ${i % 2 ? '' : 'up'}`} style={{ left: X(e.m) }}><i /><b>{e.hora}</b><span>{e.texto}</span></div>)}
      {sal == null && <div className="ev unk" style={{ left: X(t1 - 8) }}><i /><b style={{ color: 'var(--alert)' }}>¿?</b><span>Salida</span></div>}
    </div></div>
  );
}

function resumenTiempos(d: TDespacho) {
  const ing = minutos(d.hora_ingreso), ini = minutos(d.hora_inicio_cargue), fin = minutos(d.hora_fin_cargue), sal = minutos(d.hora_salida);
  const p: string[] = [];
  if (ing != null && sal != null) p.push(`Llegada → salida ${sal - ing} min`);
  if (ing != null && ini != null) p.push(`espera ${ini - ing} min`);
  if (ini != null && fin != null) p.push(`cargue ${fin - ini} min`);
  if (sal == null) p.push('salida sin registrar');
  return p.join(' · ');
}

export default async function Despacho({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const u = await exigirModulo('despacho');
  const [lista, repetidas, sp] = await Promise.all([despachos(), remisionesRepetidas(), searchParams]);
  const escribe = puedeEscribir(u.rol, 'despacho');

  const cabecera = (
    <Cabecera eyebrow="Venta de nafta" titulo="Despacho de nafta" aps={['AP7', 'AP9', 'AP10', 'AP11', 'AP15', 'AP16']}>
      La plantilla &quot;Control y calidad – Proceso de cargue&quot; en digital. Lo vacío o inconsistente se marca en rojo y bloquea la emisión de guía, remisión y certificado.
    </Cabecera>
  );
  if (!lista.length) {
    return (
      <section className="mod">{cabecera}
        <div className="panel"><p>No hay despachos registrados.</p>{escribe && <p style={{ marginTop: 10 }}><Link className="btn" href="/despacho/nuevo">+ Nuevo despacho</Link></p>}</div>
      </section>
    );
  }

  const revisiones = new Map(lista.map((x) => [x.id, revisar(x, { remisionRepetida: repetidas.has(x.remision) })]));
  const d = lista.find((x) => String(x.id) === sp.id) ?? lista[0];
  const alertas = revisiones.get(d.id)!;
  const crit = criticas(alertas);
  const vacios = crit.filter((a) => a.texto.startsWith('Falta')).length;
  const otras = crit.length - vacios;
  const generados = !!d.documentos_generados;

  return (
    <section className="mod">
      {cabecera}

      <div className="panel">
        <div className="panel-h">
          <h2>Despachos</h2>
          {escribe && <Link className="btn sm" href="/despacho/nuevo" style={{ textDecoration: 'none' }}>+ Nuevo despacho</Link>}
        </div>
        <div className="tbl"><table className="desp-lista">
          <thead><tr><th>Fecha</th><th>Cliente</th><th>Remisión</th><th>Placa</th><th className="r">Galones</th><th>Revisión</th><th>Documentos</th></tr></thead>
          <tbody>
            {lista.map((x) => {
              const c = criticas(revisiones.get(x.id)!).length;
              return (
                <tr key={x.id} className={x.id === d.id ? 'sel' : ''}>
                  <td><Link href={`/despacho?id=${x.id}`}>{fechaCorta(x.fecha)}</Link></td>
                  <td>{x.cliente}</td><td className="mono">{x.remision}</td><td className="mono">{x.placa ?? '—'}</td>
                  <td className="r">{fmt(x.galones, 0)}</td>
                  <td>{c ? <Pill tono="alert">{c} por resolver</Pill> : <Pill tono="ok">Completo</Pill>}</td>
                  <td>{x.documentos_generados ? <Pill tono="info">Emitidos</Pill> : <Pill tono="neutral">Pendientes</Pill>}</td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      </div>

      <Seccion titulo="Tiempos registrados" resumen={<>{resumenTiempos(d)}</>}>
        <Linea d={d} />
      </Seccion>

      <div className="sheet">
        <div className="sheet-h">
          <div>
            <div className="eyebrow">Control y calidad · proceso de cargue {d.real ? <Real>datos de la plantilla</Real> : null}</div>
            <h2>{fechaCorta(d.fecha)} · KAMCA Energy S.A.S. → {d.cliente}</h2>
          </div>
          <div className="acciones-desp">
            {vacios > 0 && <Pill tono="alert">{vacios} campo{vacios > 1 ? 's' : ''} vacío{vacios > 1 ? 's' : ''}</Pill>}
            {otras > 0 && <Pill tono="warn">{otras} inconsistencia{otras > 1 ? 's' : ''}</Pill>}
            {!crit.length && <Pill tono="ok">Sin alertas que bloqueen</Pill>}
            {escribe && <Link className="btn ghost sm" href={`/despacho/${d.id}/editar`}>{crit.length ? 'Completar y corregir' : 'Editar'}</Link>}
          </div>
        </div>
        <div className="sheet-b"><Ficha d={d} alertas={alertas} escribe={escribe} /></div>
      </div>

      <div className="grid g-calc">
        <Conciliacion kg={d.kg_netos} galones={d.galones} api={d.api} tempF={d.temp_f} tol={d.tolerancia} />
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="panel-h" style={{ margin: 0 }}><h2>Documentos de un solo registro</h2><Aps list={['AP16']} /></div>
          <Plegable className="small muted">Guía, remisión y certificado de calidad salen del mismo dato: un nombre de producto, una numeración. Las alertas rojas bloquean la emisión.</Plegable>
          {alertas.length > 0 && (
            <Recorte n={4} texto="alertas más" envolver={(x) => <ul className="rev-lista">{x}</ul>} items={alertas.map((a, i) => <li key={i} className={a.nivel}>{a.texto}</li>)} />
          )}
          {generados ? (
            <Nota><b>Documentos emitidos</b> el {fmtFecha(d.documentos_hora)}. La factura electrónica sale de aquí cuando se conecte la DIAN <span className="pc">[por conectar]</span>.</Nota>
          ) : crit.length ? (
            <Nota tono="alert"><b>Emisión bloqueada.</b> {escribe ? 'Use «Completar y corregir» para resolver las alertas rojas.' : 'Quien despacha debe resolver las alertas rojas.'}</Nota>
          ) : null}
          <div className="acciones-desp">
            <BotonGenerar id={d.id} generados={generados} puede={escribe} bloqueos={crit.length} />
            <a className={`btn${generados ? '' : ' ghost'}`} href={`/despacho/${d.id}/pdf`} target="_blank" rel="noopener">
              {generados ? 'Descargar PDF' : 'Vista previa (borrador)'}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
