import { Aps, Cabecera, Ejemplo, Ir, Nota, Pill, PorConectar, Real, Seccion } from '@/components/ui';
import { crudoEnCamino } from '@/lib/cadena-datos';
import { fmt } from '@/lib/calculos';
import { nominaciones as leerNominaciones } from '@/lib/comercial-datos';
import { ESTADOS_NOMINACION, PENDIENTE, PRODUCTOS_NOMINACION, resumenComercial, toneladasABarriles, type EstadoNominacion, type ProductoNominacion } from '@/lib/comercial';
import { tanquesBarcaza } from '@/lib/datos';
import { tanques as tanquesPlanta, ultimasMediciones } from '@/lib/inventario-datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import { CambiarEstado, NuevaNominacion } from './Nominaciones';

export const metadata = { title: 'Tablero comercial · KAMCA' };

const TONO: Record<EstadoNominacion, 'info' | 'ok' | 'neutral' | 'alert'> = { nominada: 'info', confirmada: 'ok', cumplida: 'neutral', cancelada: 'neutral' };
const dia = (f: string) => f.split('-').reverse().slice(0, 2).join('/');

export default async function Comercial() {
  const u = await exigirModulo('comercial');
  const [tks, meds, camino, barcaza, noms] = await Promise.all([tanquesPlanta(), ultimasMediciones(), crudoEnCamino(), tanquesBarcaza(), leerNominaciones()]);

  // En tanque: la medición vigente de cada tanque activo de planta, por producto.
  const rol = new Map(tks.filter((t) => t.activo).map((t) => [t.id, t.rol_planta]));
  const bl = (f: (r: string) => boolean) => meds.filter((m) => rol.has(m.tanque) && f(rol.get(m.tanque)!)).reduce((a, m) => a + m.bbl_netos, 0);
  const crudoEsp = bl((r) => r === 'crudo_especificacion'), crudoRep = bl((r) => r === 'crudo_reproceso');
  const nafta = bl((r) => r === 'nafta'), proceso = bl((r) => r === 'proceso');
  const ultima = meds.filter((m) => rol.has(m.tanque)).map((m) => `${m.fecha} ${m.turno ?? ''}`.trim()).sort().at(-1) ?? '';
  // IFO 380: la barcaza Opita, en toneladas por tanque con su API.
  const ifo = barcaza.reduce((a, t) => a + toneladasABarriles(t.on, t.api), 0);
  const ifoT = barcaza.reduce((a, t) => a + t.on, 0);
  const ifoEjemplo = barcaza.some((t) => t.ejemplo);

  const filas = resumenComercial({ crudoTanqueBl: crudoEsp + crudoRep, crudoTransitoGal: camino.galones ?? 0, naftaTanqueBl: nafta, ifoTanqueBl: ifo, nominaciones: noms });
  const [fCrudo, fNafta, fIfo] = filas;
  const pendientes = noms.filter((n) => PENDIENTE.includes(n.estado as EstadoNominacion));

  return (
    <section className="mod">
      <Cabecera eyebrow="Comercial" titulo="Tablero comercial" aps={['AP12', 'AP17']}>
        Producto en tanque, en tránsito y nominado, para nominar sin llamar a planta. En tanque sale de la última medición de turno
        {ultima ? ` (${ultima.slice(0, 10).split('-').reverse().join('/')}${ultima.slice(10)})` : ''} y de la barcaza Opita; en tránsito, de los viajes con manifiesto en ruta.
      </Cabecera>

      <div className="tiles">
        <div className="tile">
          <Ir href="/inventario" titulo="Ver los tanques de planta" />
          <div className="k">Nafta <Real /></div>
          <div className="v">{fmt(fNafta.enTanque, 0)} <small>bl en tanque</small></div>
          <div className="s">{fmt(fNafta.nominado ?? 0, 0)} bl nominados pendientes</div>
          <div><Pill tono={(fNafta.libre ?? 0) < 0 ? 'alert' : 'ok'}>{(fNafta.libre ?? 0) < 0 ? `Faltan ${fmt(-(fNafta.libre ?? 0), 0)} bl` : `Libre ${fmt(fNafta.libre ?? 0, 0)} bl`}</Pill></div>
        </div>
        <div className="tile">
          <Ir href="/barcaza" titulo="Ver la barcaza Opita" />
          <div className="k">IFO 380 · barcaza Opita {ifoEjemplo ? <Ejemplo /> : <Real />}</div>
          <div className="v">{fmt(fIfo.enTanque, 0)} <small>bl en tanque</small></div>
          <div className="s">{fmt(ifoT, 1)} t · {fmt(fIfo.nominado ?? 0, 0)} bl nominados pendientes</div>
          <div><Pill tono={(fIfo.libre ?? 0) < 0 ? 'alert' : 'ok'}>{(fIfo.libre ?? 0) < 0 ? `Faltan ${fmt(-(fIfo.libre ?? 0), 0)} bl` : `Libre ${fmt(fIfo.libre ?? 0, 0)} bl`}</Pill></div>
        </div>
        <div className="tile">
          <Ir href="/transporte" titulo="Ver los viajes en ruta" />
          <div className="k">Crudo <Aps list={['AP6', 'AP12']} /></div>
          <div className="v">{fmt(fCrudo.enTanque, 0)} <small>bl en tanque</small></div>
          <div className="s">{fmt(crudoEsp, 0)} bl en especificación · {fmt(crudoRep, 0)} bl en reproceso</div>
          <div className="s">{fmt(fCrudo.enTransito ?? 0, 0)} bl en tránsito · {camino.viajes} {camino.viajes === 1 ? 'mula' : 'mulas'} con manifiesto</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-h"><h2>Posición por producto</h2><p>Barriles netos a 60 °F · libre = en tanque − nominado pendiente</p></div>
        <div className="tbl"><table>
          <thead><tr><th>Producto</th><th className="r">En tanque</th><th className="r">En tránsito</th><th className="r">Nominado pendiente</th><th className="r">Libre para nominar</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.producto}>
                <td><b>{f.producto}</b></td>
                <td className="r">{fmt(f.enTanque, 0)} bl</td>
                <td className="r">{f.enTransito == null ? <PorConectar>por registrar</PorConectar> : `${fmt(f.enTransito, 0)} bl`}</td>
                <td className="r">{f.nominado == null ? <span className="small muted">no se vende</span> : `${fmt(f.nominado, 0)} bl`}</td>
                <td className="r">{f.libre == null ? '—' : <b style={{ color: f.libre < 0 ? 'var(--alert)' : undefined }}>{fmt(f.libre, 0)} bl</b>}</td>
              </tr>
            ))}
            {proceso > 0 && <tr><td>En proceso</td><td className="r">{fmt(proceso, 0)} bl</td><td className="r">—</td><td className="r">—</td><td className="r">—</td></tr>}
          </tbody>
        </table></div>
        <Nota>El IFO 380 se convierte de toneladas a barriles con el API de cada tanque de la barcaza. La nafta e IFO despachados en ruta al cliente todavía no se registran como «en tránsito».</Nota>
      </div>

      {puedeEscribir(u.rol, 'nominacion') && <NuevaNominacion />}

      <Seccion titulo="Nominaciones" abierta resumen={<>{pendientes.length} pendientes · {noms.length} en total</>}>
        {noms.length === 0 ? <p className="small muted">Todavía no hay nominaciones.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>#</th><th>Cliente</th><th>Producto</th><th className="r">Cantidad</th><th>Ventana</th><th>Referencia</th><th>Estado</th>{puedeEscribir(u.rol, 'nominacion') && <th>Acción</th>}</tr></thead>
            <tbody>{noms.map((n) => (
              <tr key={n.id}>
                <td className="mono">{n.id}</td>
                <td>{n.cliente}{n.ejemplo ? <> <Ejemplo /></> : null}</td>
                <td>{PRODUCTOS_NOMINACION[n.producto as ProductoNominacion] ?? n.producto}</td>
                <td className="r">{fmt(n.cantidad_bl, 0)} bl</td>
                <td>{dia(n.desde)} – {dia(n.hasta)}</td>
                <td className="mono">{n.referencia ?? '—'}</td>
                <td><Pill tono={TONO[n.estado as EstadoNominacion] ?? 'neutral'}>{ESTADOS_NOMINACION[n.estado as EstadoNominacion] ?? n.estado}</Pill></td>
                {puedeEscribir(u.rol, 'nominacion') && <td><CambiarEstado id={n.id} estado={n.estado as EstadoNominacion} /></td>}
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Seccion>
    </section>
  );
}
