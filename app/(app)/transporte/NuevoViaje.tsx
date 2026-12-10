'use client';

import { useState, useTransition } from 'react';
import { Aviso, Campo, Selector } from '@/components/Campos';
import { registrarViaje } from './acciones';

const VACIO = { placa: '', conductor: '', galones: '', api: '', kg: '', sellos: '' };

/** Registrar el viaje de una mula con su tiquete de origen (logística / comercial). */
export default function NuevoViaje({ ordenes }: { ordenes: string[] }) {
  const [oc, setOc] = useState(ordenes[0] ?? '');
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
      <div className="panel-h" style={{ margin: 0 }}><h2>Registrar viaje</h2><p>Datos del tiquete de origen de la mula</p></div>
      <div className="fgrid f3">
        <Selector id="v-oc" etiqueta="Orden de compra" valor={oc} onChange={setOc} opciones={ordenes.map((o) => ({ v: o, t: o }))} />
        <Campo id="v-placa" etiqueta="Placa del cabezote" valor={d.placa} onChange={fijar('placa')} placeholder="QOO869" />
        <Campo id="v-cond" etiqueta="Conductor (opcional)" valor={d.conductor} onChange={fijar('conductor')} />
        <Campo id="v-gal" etiqueta="Galones del tiquete" valor={d.galones} onChange={fijar('galones')} unidad="gal" decimal />
        <Campo id="v-api" etiqueta="API del tiquete" valor={d.api} onChange={fijar('api')} unidad="°API" decimal />
        <Campo id="v-kg" etiqueta="Kilos del tiquete (opcional)" valor={d.kg} onChange={fijar('kg')} unidad="kg" decimal />
      </div>
      <Campo id="v-sellos" etiqueta="Sellos del tiquete" valor={d.sellos} onChange={fijar('sellos')}
        placeholder="5102341, 5102342, 5102343" ayuda="Separados por coma o espacio, en el orden del tiquete. Recepción los compara al llegar." />
      <div>
        <button className="btn" type="button" disabled={pendiente || !d.placa || !d.galones || !d.api}
          onClick={() => empezar(async () => {
            const x = await registrarViaje({
              oc, placa: d.placa, conductor: d.conductor, galonesOrigen: d.galones, apiOrigen: d.api, kgOrigen: d.kg,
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
