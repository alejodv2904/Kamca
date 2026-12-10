import Link from 'next/link';
import { Aps, Cabecera, Ir, Pill, PorConectar, Seccion } from '@/components/ui';
import { fmtFecha } from '@/lib/calculos';
import { despachos, remisionesRepetidas } from '@/lib/datos';
import { criticas, revisar } from '@/lib/despacho';
import { exigirModulo } from '@/lib/usuarios';

export const metadata = { title: 'Documentos · KAMCA' };

export default async function Documentos() {
  await exigirModulo('documentos');
  const [lista, repetidas] = await Promise.all([despachos(), remisionesRepetidas()]);
  const d = lista[0];
  const generados = !!d?.documentos_generados;
  const pasos: [string, boolean][] = [
    ['Generada', generados], ['Firmada (certificado digital)', false], ['Enviada a la DIAN', false], ['Validada · CUFE', false], ['Enviada al cliente', false],
  ];
  return (
    <section className="mod">
      <Cabecera eyebrow="Facturación" titulo="Documentos y facturación" aps={['AP16']}>
        Bandeja de los documentos de cada despacho y estado de la factura electrónica. Hoy la factura sale 8 a 24 h después del despacho y retrasa el recaudo.
      </Cabecera>
      <div className="tiles" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
        <div className="tile"><Ir href="/flujograma" titulo="Ver el flujograma y los cuellos de botella" /><div className="k">Despacho → factura, hoy</div><div className="v">8–24 <small>h</small></div><div className="s">Estimado · cuello de botella n.º 1</div></div>
        <div className="tile"><Ir href="#dian" titulo="Ver la factura electrónica DIAN" /><div className="k">Meta con la plataforma <Aps list={['AP16']} /></div><div className="v">&lt; 1 <small>h</small></div><div className="s">−88 % a −96 %</div></div>
        <div className="tile"><Ir href={d ? `/despacho?id=${d.id}` : '/despacho'} titulo="Ver la ficha del despacho" /><div className="k">Despacho 30/09</div><div className="v" style={{ fontSize: 22 }}>Salida ~13:00</div><div className="s">Hora de factura: <PorConectar /></div></div>
      </div>
      <div className="panel">
        <div className="panel-h"><h2>Bandeja de despachos</h2><p>Guía, remisión y certificado de calidad salen en un solo PDF del registro del despacho</p></div>
        <div className="tbl"><table>
          <thead><tr><th>Fecha</th><th>Cliente</th><th>Remisión</th><th>Guía</th><th>Revisión</th><th>Documentos</th><th>Factura DIAN</th><th></th></tr></thead>
          <tbody>
            {lista.map((x) => {
              const c = criticas(revisar(x, { remisionRepetida: repetidas.has(x.remision) })).length;
              return (
                <tr key={x.id}>
                  <td><Link href={`/despacho?id=${x.id}`}>{x.fecha.split('-').reverse().join('/')}</Link></td>
                  <td>{x.cliente}</td><td className="mono">{x.remision}</td><td className="mono">{x.guia ?? '—'}</td>
                  <td>{c ? <Pill tono="alert">{c} por resolver</Pill> : <Pill tono="ok">Completo</Pill>}</td>
                  <td>{x.documentos_generados ? <Pill tono="info">Emitidos {fmtFecha(x.documentos_hora)}</Pill> : <Pill tono="neutral">Pendientes</Pill>}</td>
                  <td><PorConectar /></td>
                  <td><a href={`/despacho/${x.id}/pdf`} target="_blank" rel="noopener">{x.documentos_generados ? 'PDF' : 'Borrador'}</a></td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      </div>
      <Seccion id="dian" titulo="Factura electrónica DIAN" resumen={<>5 pasos · proveedor tecnológico <PorConectar /></>}>
        <div className="flowline">
          {pasos.map(([t, hecho], i) => (
            <div key={t} className={`fstep ${hecho ? 'done' : ''}`}>
              <span className="small muted">Paso {i + 1}</span><b>{t}</b>
              {hecho ? <Pill tono="info">Borrador {d?.remision}</Pill> : <PorConectar />}
            </div>
          ))}
        </div>
      </Seccion>
    </section>
  );
}
