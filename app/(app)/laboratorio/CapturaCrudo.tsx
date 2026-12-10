'use client';

import { useState, useTransition } from 'react';
import { Aviso, Campo, Selector } from '@/components/Campos';
import { Pill } from '@/components/ui';
import { num } from '@/lib/calculos';
import { evaluarMuestra, TIPOS_MUESTRA } from '@/lib/laboratorio';
import { cerrarReproceso, registrarResultado, tomarMuestra } from './acciones';

type R = { ok: boolean; texto: string } | null;
export type DatosCaptura = {
  mulas: { id: number; placa: string; oc: string }[];
  tanques: string[];
  pendientes: { id: number; texto: string }[];
  reprocesos: { id: number; texto: string }[];
  conformes: { id: number; texto: string }[];
};

/** Captura del laboratorio de crudo: tomar la muestra → registrar el resultado → cerrar el reproceso. */
export default function CapturaCrudo({ d, puedeAnalizar, puedeCerrar }: { d: DatosCaptura; puedeAnalizar: boolean; puedeCerrar: boolean }) {
  return (
    <div className="grid g-calc">
      {puedeAnalizar && <TomarMuestra d={d} />}
      {puedeAnalizar && <Resultado d={d} />}
      {puedeCerrar && <CerrarReproceso d={d} />}
    </div>
  );
}

function TomarMuestra({ d }: { d: DatosCaptura }) {
  const [origen, setOrigen] = useState<'carrotanque' | 'tanque'>(d.mulas.length ? 'carrotanque' : 'tanque');
  const [mula, setMula] = useState(String(d.mulas[0]?.id ?? ''));
  const [tanque, setTanque] = useState(d.tanques[0] ?? '');
  const [tipo, setTipo] = useState<string>('compuesta');
  const [nota, setNota] = useState('');
  const [r, setR] = useState<R>(null);
  const [pendiente, empezar] = useTransition();
  return (
    <form className="panel" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>1 · Tomar muestra</h2></div>
      <div className="seg" role="radiogroup" aria-label="Origen de la muestra">
        <label><input type="radio" checked={origen === 'carrotanque'} onChange={() => setOrigen('carrotanque')} /> Mula (carrotanque)</label>
        <label><input type="radio" checked={origen === 'tanque'} onChange={() => setOrigen('tanque')} /> Tanque</label>
      </div>
      <div className="fgrid">
        {origen === 'carrotanque'
          ? (d.mulas.length
            ? <Selector id="m-mula" etiqueta="Mula en planta" valor={mula} onChange={setMula} opciones={d.mulas.map((m) => ({ v: String(m.id), t: `${m.placa} · ${m.oc} · viaje ${m.id}` }))} />
            : <p className="small muted">No hay mulas en planta sin resultado. Portería debe registrar la llegada.</p>)
          : <Selector id="m-tk" etiqueta="Tanque" valor={tanque} onChange={setTanque} opciones={d.tanques.map((t) => ({ v: t, t: `Tanque ${t}` }))} />}
        <Selector id="m-tipo" etiqueta="Muestra" valor={tipo} onChange={setTipo}
          opciones={TIPOS_MUESTRA.map((t) => ({ v: t, t: t === 'compuesta' ? 'Compuesta (fondo, medio y cima)' : t[0].toUpperCase() + t.slice(1) }))} />
      </div>
      <Campo id="m-nota" etiqueta="Nota (opcional)" valor={nota} onChange={setNota} />
      <div>
        <button className="btn" type="button" disabled={pendiente || (origen === 'carrotanque' && !mula)}
          onClick={() => empezar(async () => {
            const x = await tomarMuestra(origen === 'carrotanque'
              ? { origen, viaje: Number(mula), tipoMuestra: tipo as never, nota }
              : { origen, tanque, tipoMuestra: tipo as never, nota });
            setR(x.ok ? { ok: true, texto: `Muestra ${x.id} en análisis.` } : { ok: false, texto: x.error });
            if (x.ok) setNota('');
          })}>{pendiente ? 'Guardando…' : 'Registrar muestra'}</button>
        <Aviso r={r} />
      </div>
    </form>
  );
}

function Resultado({ d }: { d: DatosCaptura }) {
  const [muestra, setMuestra] = useState(String(d.pendientes[0]?.id ?? ''));
  const [v, setV] = useState({ flash: '', agua: '', dens: '' });
  const [r, setR] = useState<R>(null);
  const [pendiente, empezar] = useTransition();
  const fijar = (k: keyof typeof v) => (x: string) => { setV({ ...v, [k]: x }); setR(null); };
  // Vista previa con la misma regla del servidor (lib/laboratorio.ts); el servidor decide al guardar.
  const ev = evaluarMuestra({ flashC: num(v.flash), aguaPct: num(v.agua), densidad15: num(v.dens) });
  const sel = muestra || String(d.pendientes[0]?.id ?? '');
  return (
    <form className="panel" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>2 · Registrar resultado</h2></div>
      {d.pendientes.length === 0 ? <p className="small muted">No hay muestras en análisis.</p> : <>
        <Selector id="r-m" etiqueta="Muestra en análisis" valor={sel} onChange={setMuestra} opciones={d.pendientes.map((p) => ({ v: String(p.id), t: p.texto }))} />
        <div className="fgrid f3">
          <Campo id="r-fl" etiqueta="Flash point" valor={v.flash} onChange={fijar('flash')} unidad="°C" decimal />
          <Campo id="r-ag" etiqueta="Agua" valor={v.agua} onChange={fijar('agua')} unidad="%" decimal />
          <Campo id="r-de" etiqueta="Densidad 15 °C" valor={v.dens} onChange={fijar('dens')} unidad="kg/m³" decimal />
        </div>
        {ev.ok
          ? <div className={`decision ${ev.conforme ? 'ok' : 'alert'}`}><span className="lbl">{ev.conforme ? 'Conforme' : 'Reproceso'}</span>
              <span className="small">Va al tanque {ev.destino}. {ev.motivos.join('; ')}</span></div>
          : (v.flash || v.agua || v.dens) ? <p className="small muted">{ev.error}</p> : null}
        <div>
          <button className="btn" type="button" disabled={pendiente || !ev.ok}
            onClick={() => empezar(async () => {
              const x = await registrarResultado({ muestra: Number(sel), flashC: v.flash, aguaPct: v.agua, densidad15: v.dens });
              setR(x.ok
                ? { ok: true, texto: x.conforme ? `Conforme: tanque ${x.destino}.` : `Reproceso ${x.reproceso} abierto: tanque ${x.destino}.` }
                : { ok: false, texto: x.error });
              if (x.ok) { setV({ flash: '', agua: '', dens: '' }); setMuestra(''); }
            })}>{pendiente ? 'Guardando…' : 'Guardar resultado'}</button>
        </div>
      </>}
      <Aviso r={r} />
    </form>
  );
}

function CerrarReproceso({ d }: { d: DatosCaptura }) {
  const [rep, setRep] = useState(String(d.reprocesos[0]?.id ?? ''));
  const [cierre, setCierre] = useState('');
  const [nota, setNota] = useState('');
  const [r, setR] = useState<R>(null);
  const [pendiente, empezar] = useTransition();
  const sel = rep || String(d.reprocesos[0]?.id ?? '');
  return (
    <form className="panel" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>3 · Cerrar reproceso</h2>{d.reprocesos.length > 0 && <Pill tono="warn">{d.reprocesos.length} abierto(s)</Pill>}</div>
      {d.reprocesos.length === 0 ? <p className="small muted">No hay reprocesos abiertos.</p> : <>
        <Selector id="c-r" etiqueta="Reproceso" valor={sel} onChange={setRep} opciones={d.reprocesos.map((p) => ({ v: String(p.id), t: p.texto }))} />
        <Selector id="c-m" etiqueta="Muestra conforme posterior" valor={cierre} onChange={setCierre}
          opciones={[{ v: '', t: 'Sin muestra (explicar en la nota)' }, ...d.conformes.map((m) => ({ v: String(m.id), t: m.texto }))]} />
        <Campo id="c-n" etiqueta={cierre ? 'Nota (opcional)' : 'Nota'} valor={nota} onChange={setNota} />
        <div>
          <button className="btn" type="button" disabled={pendiente || (!cierre && !nota.trim())}
            onClick={() => empezar(async () => {
              const x = await cerrarReproceso({ reproceso: Number(sel), muestraCierre: cierre ? Number(cierre) : undefined, nota });
              setR(x.ok ? { ok: true, texto: 'Reproceso cerrado.' } : { ok: false, texto: x.error });
              if (x.ok) { setRep(''); setCierre(''); setNota(''); }
            })}>{pendiente ? 'Cerrando…' : 'Cerrar reproceso'}</button>
        </div>
      </>}
      <Aviso r={r} />
    </form>
  );
}
