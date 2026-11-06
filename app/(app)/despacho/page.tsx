import Link from 'next/link';
import type { ReactNode } from 'react';
import { Aps, Cabecera, Pill, PorConectar, Real } from '@/components/ui';
import { DR, densidad15, conciliar, fmt, fmtS } from '@/lib/calculos';
import { ultimoDespacho } from '@/lib/datos';
import { puedeEscribir } from '@/lib/roles';
import { exigirModulo } from '@/lib/usuarios';
import { BotonGenerar, Conciliacion } from './Cliente';

export const metadata = { title: 'Despacho · KAMCA' };

type TipoCampo = 'normal' | 'vacio' | 'flag';
const Campo = ({ et, children, tipo = 'normal', nota }: { et: string; children: ReactNode; tipo?: TipoCampo; nota?: string }) => (
  <div className={`f${tipo === 'vacio' ? ' vacio' : tipo === 'flag' ? ' flag' : ''}`}>
    <span>{et}</span><b>{children}</b>{nota && <em className="small">{nota}</em>}
  </div>
);
const Sec = ({ titulo, aps, children }: { titulo: string; aps?: string[]; children: ReactNode }) => (
  <div className="sheet-sec"><h3>{titulo} {aps && <Aps list={aps} />}</h3>{children}</div>
);

function Linea() {
  const t0 = 10 * 60 + 30, t1 = 13 * 60 + 15;
  const X = (m: number) => (((m - t0) / (t1 - t0)) * 100).toFixed(2) + '%';
  const ev: [number, string, string, string][] = [
    [10 * 60 + 43, '10:43', 'Ingreso a planta', 'up'], [11 * 60, '11:00', 'Inicio de cargue', ''],
    [11 * 60 + 40, '11:40', 'Contramuestra sellada', 'up'], [11 * 60 + 45, '11:45', 'Fin de cargue', ''], [13 * 60, '~13:00', 'Salida (guía)', 'up'],
  ];
  return (
    <div className="timeline"><div className="tl">
      <div className="track" />
      <div className="tseg" style={{ left: X(10 * 60 + 43), width: `calc(${X(11 * 60)} - ${X(10 * 60 + 43)})`, background: 'var(--warn)' }} data-tip="Espera de ingreso: <b>17 min</b> (medido)" />
      <div className="tseg" style={{ left: X(11 * 60), width: `calc(${X(11 * 60 + 45)} - ${X(11 * 60)})`, background: 'var(--petrol)' }} data-tip="Cargue: <b>45 min</b> (medido)" />
      <div className="tseg" style={{ left: X(11 * 60 + 45), width: `calc(${X(13 * 60)} - ${X(11 * 60 + 45)})`, background: 'repeating-linear-gradient(135deg,var(--line) 0 4px,transparent 4px 8px)' }}
        data-tip="≈75 min sin hora registrada: pesaje lleno y conciliación (≈15 min) más guía, remisión, sellos y salida (≈60 min). Hora de pesaje vacía; salida de la guía por confirmar." />
      {ev.map((e) => <div key={e[1]} className={`ev ${e[3]}`} style={{ left: X(e[0]) }}><i /><b>{e[1]}</b><span>{e[2]}</span></div>)}
      <div className="ev unk" style={{ left: X(12 * 60 + 22) }}><i /><b style={{ color: 'var(--alert)' }}>¿?</b><span>Hora de pesaje vacía</span></div>
    </div></div>
  );
}

export default async function Despacho() {
  const u = await exigirModulo('despacho');
  const d = await ultimoDespacho();
  if (!d) return <section className="mod"><p>No hay despachos registrados.</p></section>;
  const d15 = densidad15(d.api);
  const conc = conciliar(d.kg_netos, d.galones, d.api, 0.5);
  const generados = !!d.documentos_generados;
  const fecha = d.fecha.split('-').reverse().join('/');

  return (
    <section className="mod">
      <Cabecera eyebrow="Módulo 09 · Venta de nafta" titulo={`Despacho de nafta ${fecha}`} aps={['AP7', 'AP9', 'AP10', 'AP11', 'AP15', 'AP16']}>
        <p className="lede">La plantilla &quot;Control y calidad – Proceso de cargue de nafta&quot; digitalizada con los datos reales. Las casillas en rojo quedaron vacías en el papel.</p>
      </Cabecera>

      <div className="panel">
        <div className="panel-h"><h2>Tiempos registrados</h2><p>Llegada → salida 137 min (2,3 h): espera 17 min, cargue 45 min, contramuestra 11:40 · salida ≈13:00 por confirmar</p></div>
        <Linea />
      </div>

      <div className="sheet">
        <div className="sheet-h">
          <div><div className="eyebrow">Control y calidad · proceso de cargue</div><h2>KAMKA ENERGY S.A.S. → QUIMSAM</h2></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><Pill tono="alert">5 campos vacíos</Pill><Pill tono="warn">2 inconsistencias</Pill></div>
        </div>
        <Sec titulo="Encabezado" aps={['AP15']}>
          <div className="fields">
            <Campo et="Fecha">{fecha}</Campo>
            <Campo et="Planta">CI Kamca Energy Cartagena</Campo>
            <Campo et="Producto" tipo="flag" nota={`En guía y remisión: "${d.producto}"`}>NAFTA</Campo>
            <Campo et="Cliente">Quimsam Químicos SAS · NIT 901020959-1</Campo>
            <Campo et="Destino">Bogotá, Calle 64 #112C-04</Campo>
            <Campo et="Orden de cargue"><span className="mono">30037602</span></Campo>
            <Campo et="Remisión" tipo="flag" nota="Escrita a mano como 684"><span className="mono">{d.remision}</span></Campo>
          </div>
        </Sec>
        <Sec titulo="Vehículo e ingreso" aps={['AP7']}>
          <div className="fields">
            <Campo et="Placa cabezote"><span className="mono">QOO-869</span></Campo>
            <Campo et="Placa tanque"><span className="mono">R-75581</span></Campo>
            <Campo et="Transportadora">Gayco SAS</Campo>
            <Campo et="Conductor">A. Ospina · CC 79.667.***</Campo>
            <Campo et="Ingreso a planta">10:43</Campo>
            <Campo et="Espera de ingreso">17 min <Real>medido</Real></Campo>
          </div>
          <div style={{ marginTop: 10 }} className="small"><b>Check list operativo:</b> documentos · EPP · inspección externa · limpieza · residuos · foto — <span className="seal-ok">6 de 6 &quot;Sí&quot;</span></div>
        </Sec>
        <Sec titulo="Pesaje" aps={['AP9']}>
          <div className="fields">
            <Campo et="Tara">18.920 kg</Campo>
            <Campo et="Lleno">{fmt(18920 + d.kg_netos, 0)} kg</Campo>
            <Campo et="Neto">{fmt(d.kg_netos, 0)} kg</Campo>
            <Campo et="Hora de pesaje" tipo="vacio" nota="La báscula integrada la registra sola">Vacío</Campo>
            <Campo et="Operador de báscula" tipo="vacio" nota="Se toma del usuario que pesa">Vacío</Campo>
          </div>
          <p className="small muted" style={{ marginTop: 8 }}>Los pesos estaban en notas adhesivas con sello &quot;RECIBIDO&quot; de Bita RM S.A. Sociedad Portuaria.</p>
        </Sec>
        <Sec titulo="Calidad" aps={['AP10']}>
          <div className="fields">
            <Campo et="API">{fmt(d.api, 1)}</Campo>
            <Campo et="Temperatura">89 °F</Campo>
            <Campo et="Color">Transparente</Campo>
            <Campo et="Densidad @15 °C" tipo="vacio" nota={`Calculada: ≈ ${fmt(d15, 1)} kg/m³ (DR ${fmt(DR(d.api), 4)})`}>Vacío</Campo>
          </div>
        </Sec>
        <Sec titulo="Cargue y contramuestra" aps={['AP10']}>
          <div className="fields">
            <Campo et="Cantidad">268 bls = {fmt(d.galones, 0)} gal</Campo>
            <Campo et="Inicio · fin cargue">11:00 · 11:45 (45 min)</Campo>
            <Campo et="Operador">Carmelo Pájaro</Campo>
            <Campo et="Contramuestra">Recipiente 1 L · sellada 11:40</Campo>
            <Campo et="Responsable">Diego Beltrán Serrano</Campo>
            <Campo et="N.º de precinto" tipo="vacio" nota="Obligatorio para cerrar la contramuestra">Vacío</Campo>
          </div>
        </Sec>
        <Sec titulo="Guía de transporte" aps={['AP16']}>
          <div className="fields">
            <Campo et="Guía N.º"><span className="mono">{d.guia}</span></Campo>
            <Campo et="Sellos"><span className="mono">20381930–20381934</span></Campo>
            <Campo et="Vigencia">108 horas</Campo>
            <Campo et="Salida">30 sep 2026 ~13:00</Campo>
            <Campo et="Código SICOM" tipo="vacio" nota="Se trae de SICOM (MinEnergía)">Vacío</Campo>
          </div>
        </Sec>
        <Sec titulo="Aprobación">
          <div className="fields">
            <Campo et="Supervisor de cargue">D. Beltrán Serrano</Campo>
            <Campo et="Calidad">G. Cervantes</Campo>
            <Campo et="Representante planta">R. Rojas Rubiano</Campo>
          </div>
        </Sec>
      </div>

      <div className="grid g-calc">
        <Conciliacion kg={d.kg_netos} galones={d.galones} api={d.api} />
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="panel-h" style={{ margin: 0 }}><h2>Documentos de un solo registro</h2><Aps list={['AP16']} /></div>
          <p className="small muted">Guía, remisión y factura salen del mismo dato: un nombre de producto, una numeración. Los campos vacíos bloquean la emisión definitiva.</p>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
            <li>Nombre único del maestro de productos: <span className="prod">{d.producto}</span> <span className="small muted">(propuesto; &quot;nafta&quot; queda como alias interno)</span></li>
            <li>Numeración: remisión <b>{d.remision}</b>, referenciada en guía y factura</li>
          </ul>
          <BotonGenerar id={d.id} generados={generados} puede={puedeEscribir(u.rol, 'despacho')} />
        </div>
      </div>

      {generados && (
        <div>
          <div className="note alert" style={{ marginBottom: 12 }}><b>Documentos en borrador.</b> No se pueden emitir en definitiva mientras falten: densidad a 15 °C (se propone el valor calculado), N.º de precinto, hora de pesaje, operador de báscula y código SICOM.</div>
          <div className="docs">
            <article className="doc">
              <div className="eyebrow">Guía para transportar derivados</div>
              <h3 className="mono">N.º {d.guia}</h3>
              <dl className="dl">
                <dt>Origen</dt><dd>CI Kamca Energy SAS · Mamonal, Cartagena</dd>
                <dt>Destino</dt><dd>Quimsam Químicos SAS · Bogotá</dd>
                <dt>Producto</dt><dd><span className="prod">{d.producto}</span></dd>
                <dt>Cantidad</dt><dd>{fmt(d.galones, 0)} gal</dd>
                <dt>Remisión</dt><dd className="mono">{d.remision}</dd>
                <dt>Vehículo</dt><dd className="mono">QOO-869 / R-75581</dd>
                <dt>Conductor</dt><dd>A. Ospina · CC 79.667.***</dd>
                <dt>Sellos</dt><dd className="mono">20381930–20381934</dd>
                <dt>Vigencia</dt><dd>108 horas · salida 30/09/2026 ~13:00</dd>
                <dt>Código SICOM</dt><dd><PorConectar>[por conectar · falta]</PorConectar></dd>
              </dl>
            </article>
            <article className="doc">
              <div className="eyebrow">Remisión</div>
              <h3 className="mono">N.º {d.remision}</h3>
              <dl className="dl">
                <dt>Cliente</dt><dd>Quimsam Químicos SAS · NIT 901020959-1</dd>
                <dt>Producto</dt><dd><span className="prod">{d.producto}</span></dd>
                <dt>Cantidad</dt><dd>{fmt(d.galones, 2)} gal netos</dd>
                <dt>API</dt><dd>{fmt(d.api, 1)}</dd>
                <dt>Densidad 15 °C</dt><dd>≈ {fmt(d15, 1)} kg/m³ (calculada)</dd>
                <dt>Peso neto</dt><dd>{fmt(d.kg_netos, 0)} kg · conciliación {fmtS(conc.dif, 2)} %</dd>
                <dt>Orden de cargue</dt><dd className="mono">30037602</dd>
                <dt>Guía</dt><dd className="mono">{d.guia}</dd>
                <dt>Sellos</dt><dd className="mono">20381930–20381934</dd>
              </dl>
            </article>
            <article className="doc">
              <div className="eyebrow">Factura electrónica DIAN</div>
              <h3>N.º <PorConectar>[consecutivo por conectar]</PorConectar></h3>
              <dl className="dl">
                <dt>Cliente</dt><dd>Quimsam Químicos SAS · NIT 901020959-1</dd>
                <dt>Ítem</dt><dd><span className="prod">{d.producto}</span> · {fmt(d.galones, 0)} gal</dd>
                <dt>Precio unitario</dt><dd><PorConectar /></dd>
                <dt>Referencias</dt><dd>Remisión <span className="mono">{d.remision}</span> · orden <span className="mono">30037602</span> · guía <span className="mono">{d.guia}</span></dd>
                <dt>CUFE</dt><dd><PorConectar>[por conectar · proveedor tecnológico]</PorConectar></dd>
                <dt>Estado</dt><dd>Borrador · <Link href="/documentos">ver bandeja</Link></dd>
              </dl>
            </article>
          </div>
        </div>
      )}
    </section>
  );
}
