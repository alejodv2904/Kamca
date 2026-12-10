'use client';

import { useState, useTransition } from 'react';
import { Aviso, Campo, Selector } from '@/components/Campos';
import { DESTINO_PLANTA, DESTINOS } from '@/lib/transporte';
import { registrarViaje } from './acciones';

const VACIO = { placa: '', conductor: '', cedula: '', galones: '', api: '', kg: '', sellos: '', manifiesto: '', origen: '' };

/** Registrar el viaje de una mula con su manifiesto y su tiquete de origen (transportadora, logística, comercial).
 *  `transportadora`: el nombre fijo cuando quien registra es la propia transportadora; si no, `empresas` para elegir. */
export default function NuevoViaje({ ordenes, transportadora, empresas = [] }: {
  ordenes: string[]; transportadora?: string; empresas?: { id: number; nombre: string }[];
}) {
  const [oc, setOc] = useState(ordenes[0] ?? '');
  const [empresa, setEmpresa] = useState(String(empresas[0]?.id ?? ''));
  const [destino, setDestino] = useState<string>(DESTINO_PLANTA);
  const [d, setD] = useState(VACIO);
  const [r, setR] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, empezar] = useTransition();
  const fijar = (k: keyof typeof VACIO) => (v: string) => { setD({ ...d, [k]: v }); setR(null); };

  if (ordenes.length === 0) {
    return <div className="panel"><div className="panel-h"><h2>Registrar viaje</h2></div>
      <p className="small muted">No hay órdenes de compra con el transporte programado. En Compras, la orden debe pasar por aprobación y programación.</p></div>;
  }
  return (
    <form className="panel" autoComplete="off" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>Registrar viaje</h2><p>Manifiesto de carga y tiquete de origen de la mula</p></div>
      <div className="fgrid f3">
        {transportadora
          ? <div className="fld"><label htmlFor="v-tr">Transportadora</label>
              <div className="inp"><input id="v-tr" value={transportadora} readOnly /></div>
              <span className="small muted">El viaje queda a nombre de su empresa.</span></div>
          : empresas.length
            ? <Selector id="v-tr" etiqueta="Transportadora" valor={empresa} onChange={(v) => { setEmpresa(v); setR(null); }}
                opciones={empresas.map((e) => ({ v: String(e.id), t: e.nombre }))} />
            : <div className="fld"><label>Transportadora</label><span className="small muted">Registre primero la empresa en «Transportadoras y usuarios».</span></div>}
        <Campo id="v-man" etiqueta="N.º de manifiesto" valor={d.manifiesto} onChange={fijar('manifiesto')} placeholder="MC-102345" />
        <Campo id="v-ori" etiqueta="Origen de la carga" valor={d.origen} onChange={fijar('origen')} placeholder="Campo o pozo" />
        <Selector id="v-des" etiqueta="Destino del manifiesto" valor={destino} onChange={(v) => { setDestino(v); setR(null); }}
          opciones={DESTINOS.map((x) => ({ v: x, t: x }))} />
      </div>
      {destino !== DESTINO_PLANTA && <p className="small" role="alert" style={{ color: 'var(--alert)', margin: 0 }}>
        Solo se cargan los vehículos que vienen para la planta KAMCA en Mamonal. Un viaje con otro destino no se registra.</p>}
      <div className="fgrid f3">
        <Selector id="v-oc" etiqueta="Orden de compra" valor={oc} onChange={setOc} opciones={ordenes.map((o) => ({ v: o, t: o }))} />
        <Campo id="v-placa" etiqueta="Placa del cabezote" valor={d.placa} onChange={fijar('placa')} placeholder="QOO869" />
        <Campo id="v-cond" etiqueta="Conductor (opcional)" valor={d.conductor} onChange={fijar('conductor')} />
        <Campo id="v-cc" etiqueta="Cédula del conductor (opcional)" valor={d.cedula} onChange={fijar('cedula')} decimal
          ayuda="Con la cédula se revisan su licencia y su curso de mercancías peligrosas." />
        <Campo id="v-gal" etiqueta="Galones del tiquete" valor={d.galones} onChange={fijar('galones')} unidad="gal" decimal />
        <Campo id="v-api" etiqueta="API del tiquete" valor={d.api} onChange={fijar('api')} unidad="°API" decimal />
        <Campo id="v-kg" etiqueta="Kilos del tiquete (opcional)" valor={d.kg} onChange={fijar('kg')} unidad="kg" decimal />
      </div>
      <Campo id="v-sellos" etiqueta="Sellos del tiquete" valor={d.sellos} onChange={fijar('sellos')}
        placeholder="5102341, 5102342, 5102343" ayuda="Separados por coma o espacio, en el orden del tiquete. Recepción los compara al llegar." />
      <div>
        <button className="btn" type="button" disabled={pendiente || !d.placa || !d.galones || !d.api || !d.manifiesto || !d.origen || (!transportadora && !empresa)}
          onClick={() => empezar(async () => {
            const x = await registrarViaje({
              oc, placa: d.placa, conductor: d.conductor, cedula: d.cedula, manifiesto: d.manifiesto, origen: d.origen, destino,
              transportadora: transportadora ? undefined : empresa, galonesOrigen: d.galones, apiOrigen: d.api, kgOrigen: d.kg,
              sellos: d.sellos.split(/[\s,;]+/).filter(Boolean),
            });
            setR(x.ok ? { ok: true, texto: `Viaje ${x.id} registrado. Portería registra la llegada.` } : { ok: false, texto: x.error });
            if (x.ok) setD(VACIO);
          })}>{pendiente ? 'Registrando…' : 'Registrar viaje'}</button>
        <Aviso r={r} />
      </div>
    </form>
  );
}
