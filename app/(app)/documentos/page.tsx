import { Aps, Cabecera, Pill, PorConectar } from '@/components/ui';
import { ultimoDespacho } from '@/lib/datos';
import { exigirModulo } from '@/lib/usuarios';

export const metadata = { title: 'Documentos · KAMCA' };

export default async function Documentos() {
  await exigirModulo('documentos');
  const d = await ultimoDespacho();
  const generados = !!d?.documentos_generados;
  const pasos: [string, boolean][] = [
    ['Generada', generados], ['Firmada (certificado digital)', false], ['Enviada a la DIAN', false], ['Validada · CUFE', false], ['Enviada al cliente', false],
  ];
  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 11 · Facturación" titulo="Documentos y facturación" aps={['AP16']}>
        <p className="lede">Bandeja de los documentos de cada despacho y estado de la factura electrónica. Hoy la factura sale 8 a 24 h después del despacho y retrasa el recaudo.</p>
      </Cabecera>
      <div className="tiles" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
        <div className="tile"><div className="k">Despacho → factura, hoy</div><div className="v">8–24 <small>h</small></div><div className="s">Estimado · cuello de botella n.º 1</div></div>
        <div className="tile"><div className="k">Meta con la plataforma <Aps list={['AP16']} /></div><div className="v">&lt; 1 <small>h</small></div><div className="s">−88 % a −96 %</div></div>
        <div className="tile"><div className="k">Despacho 30/09</div><div className="v" style={{ fontSize: 22 }}>Salida ~13:00</div><div className="s">Hora de factura: <PorConectar /></div></div>
      </div>
      <div className="panel">
        <div className="panel-h"><h2>Bandeja · despacho 30/09/2026</h2><p>QUIMSAM · orden de cargue 30037602</p></div>
        <div className="tbl"><table>
          <thead><tr><th>Documento</th><th>N.º</th><th>Origen del dato</th><th>Estado</th></tr></thead>
          <tbody>
            <tr><td>Plantilla control y calidad</td><td>—</td><td>Papel</td><td><Pill tono="alert">5 campos vacíos</Pill></td></tr>
            <tr><td>Guía para transportar derivados</td><td><span className="mono">{d?.guia ?? '—'}</span></td><td>Papel · SICOM</td><td><Pill tono="alert">Código SICOM vacío</Pill></td></tr>
            <tr><td>Remisión</td><td><span className="mono">{d?.remision ?? '—'}</span></td><td>Papel</td><td><Pill tono="warn">Escrita a mano como 684</Pill></td></tr>
            <tr><td>Certificado de calidad</td><td><PorConectar /></td><td>No se emite hoy</td><td><Pill tono="neutral">Pendiente · AP10</Pill></td></tr>
            <tr><td>Factura electrónica DIAN</td><td><PorConectar /></td><td>Facturación</td><td><Pill tono="neutral">Por conectar</Pill></td></tr>
            {generados && <tr><td>Guía + remisión + factura (un solo registro)</td><td><span className="mono">{d?.remision}</span></td><td>Plataforma · despacho 30/09</td><td><Pill tono="info">Borrador generado</Pill></td></tr>}
          </tbody>
        </table></div>
      </div>
      <div className="panel">
        <div className="panel-h"><h2>Factura electrónica DIAN</h2><p>Proveedor tecnológico <PorConectar /></p></div>
        <div className="flowline">
          {pasos.map(([t, hecho], i) => (
            <div key={t} className={`fstep ${hecho ? 'done' : ''}`}>
              <span className="small muted">Paso {i + 1}</span><b>{t}</b>
              {hecho ? <Pill tono="info">Borrador {d?.remision}</Pill> : <PorConectar />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
