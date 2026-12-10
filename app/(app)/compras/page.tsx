import Link from 'next/link';
import { Aps, Cabecera, Ejemplo, Pill, PorConectar, type Tono, Plegable, Seccion } from '@/components/ui';
import { CLASE_DECISION, calc, fmt } from '@/lib/calculos';
import { ofertas, ordenesCompra, parametrosCompra } from '@/lib/datos';
import { puedeEscribir, type Accion } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import BotonOrden from './BotonOrden';

export const metadata = { title: 'Compras · KAMCA' };

const ESTADOS: [string, Tono][] = [
  ['Borrador', 'neutral'], ['En aprobación · Gerencia', 'warn'], ['Aprobada y firmada', 'ok'], ['Transporte programado', 'info'],
];
const SIGUIENTE: Record<number, { texto: string; accion: Accion; primario: boolean }> = {
  0: { texto: 'Enviar a aprobación', accion: 'oc_enviar', primario: false },
  1: { texto: 'Aprobar', accion: 'oc_aprobar', primario: true },
  2: { texto: 'Programar transporte', accion: 'oc_programar', primario: false },
};

export default async function Compras() {
  const u = await exigirModulo('compras');
  const [p, ofs, ocs] = await Promise.all([parametrosCompra(), ofertas(), ordenesCompra()]);
  const valorOc = calc({ ...p, desc: 30 }).compra * 268.1;

  return (
    <section className="mod">
      <Cabecera eyebrow="Compra" titulo="Ofertas y órdenes de compra" aps={['AP1', 'AP2', 'AP3']}>
        El pozo registra su oferta en el portal, la plataforma calcula el margen con la calculadora de compra y la orden pasa a aprobación de Gerencia. Hoy este tramo toma 9 h; la meta es 1,6 h.
      </Cabecera>

      <Seccion titulo="Flujo de aprobación" resumen={<>4 pasos: oferta → margen → aprobación → transporte · umbrales por monto <PorConectar>[por definir]</PorConectar></>}>
        <div className="flowline">
          <Link href="/compras#ofertas" className="fstep done"><Aps list={['AP1']} /><b>1.1 Oferta registrada</b><span className="muted">Volumen, API, ubicación y precio. 2 h → 30 min</span></Link>
          <Link href="/indicadores" className="fstep done"><Aps list={['AP2']} /><b>1.2–1.3 Margen calculado</b><span className="muted">¿Margen ≥ mínimo? Si no, renegociar o rechazar. 1 h → 5 min</span></Link>
          <Link href="/compras#ordenes" className="fstep cur"><Aps list={['AP3']} /><b>1.4 Aprobación y firma</b><span className="muted">Gerencia aprueba por monto; firma digital y notificación. 4 h → 30 min</span></Link>
          <Link href="/transporte" className="fstep"><Aps list={['AP4']} /><b>1.5 Transporte programado</b><span className="muted">Mula, conductor y cita en portería. 2 h → 30 min</span></Link>
        </div>
      </Seccion>

      <div className="panel" id="ofertas">
        <div className="panel-h"><h2>Ofertas de pozos</h2><Ejemplo>filas de ejemplo</Ejemplo></div>
        <div className="tbl"><table>
          <thead><tr><th>Oferta</th><th>Pozo</th><th className="r">Volumen</th><th className="r">API</th><th className="r">Descuento vs Brent</th><th className="r">Margen calculado</th><th>Decisión</th><th></th></tr></thead>
          <tbody>
            {ofs.map((o) => {
              const r = calc({ ...p, desc: o.descuento, vol: o.volumen_bl });
              return (
                <tr key={o.id}>
                  <td className="mono">{o.id}</td>
                  <td>{o.pozo} {o.ejemplo ? <Ejemplo /> : null}</td>
                  <td className="r">{fmt(o.volumen_bl, 1)} bl</td>
                  <td className="r">{o.api}</td>
                  <td className="r">{fmt(o.descuento, 2)} US$/bl</td>
                  <td className="r"><b>{fmt(r.margen, 2)}</b> US$/bl<br /><span className="small muted">US$ {fmt(r.mulaUS, 0)}</span></td>
                  <td><Pill tono={CLASE_DECISION[r.dec]}>{r.dec}</Pill></td>
                  <td>
                    {r.dec === 'Comprar' && <span className="small muted">Pasa a OC</span>}
                    {r.dec === 'Revisar' && <span className="small">Pedir ≥ {fmt(r.descMin, 2)}</span>}
                    {r.dec === 'No comprar' && <span className="small">Renegociar o rechazar</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
        <Plegable className="small muted" style={{ marginTop: 8 }}>El margen se recalcula con los parámetros vigentes de la calculadora (<Link href="/indicadores">módulo 02</Link>) y el descuento de cada oferta.</Plegable>
      </div>

      <div className="panel" id="ordenes">
        <div className="panel-h"><h2>Órdenes de compra</h2><Ejemplo>filas de ejemplo</Ejemplo></div>
        <div className="tbl"><table>
          <thead><tr><th>OC</th><th>Oferta</th><th className="r">Valor estimado</th><th>Estado</th><th>Aprobación</th><th></th></tr></thead>
          <tbody>
            {ocs.map((o) => {
              const [txt, tono] = ESTADOS[o.estado];
              const sig = SIGUIENTE[o.estado];
              return (
                <tr key={o.id}>
                  <td className="mono">{o.id}</td>
                  <td className="mono">{o.oferta}</td>
                  <td className="r">US$ {fmt(valorOc, 0)} {o.ejemplo ? <Ejemplo /> : null}</td>
                  <td><Pill tono={tono}>{txt}</Pill></td>
                  <td className="small muted">
                    {o.estado >= 2 ? 'Firmada digitalmente · notificado pozo y Logística'
                      : o.estado === 1 ? 'Pendiente de Gerencia (umbral por monto por definir)' : 'Sin enviar'}
                  </td>
                  <td>
                    {sig
                      ? (puedeEscribir(u.rol, sig.accion)
                          ? <BotonOrden id={o.id} texto={sig.texto} primario={sig.primario} />
                          : <span className="small muted">Solo {sig.accion === 'oc_aprobar' ? 'Gerencia' : 'otro rol'}</span>)
                      : <Link className="small" href="/transporte">Ver en ruta</Link>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      </div>
    </section>
  );
}
