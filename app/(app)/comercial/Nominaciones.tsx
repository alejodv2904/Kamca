'use client';

import { useState, useTransition } from 'react';
import { Aviso, Campo, Selector } from '@/components/Campos';
import { ESTADOS_NOMINACION, PRODUCTOS_NOMINACION, SIGUIENTE, type EstadoNominacion } from '@/lib/comercial';
import { cambiarEstadoNominacion, registrarNominacion } from './acciones';

const VACIO = { cliente: '', cantidad: '', desde: '', hasta: '', referencia: '' };

/** Formulario de nueva nominación. */
export function NuevaNominacion() {
  const [producto, setProducto] = useState('nafta');
  const [d, setD] = useState(VACIO);
  const [r, setR] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, empezar] = useTransition();
  const fijar = (k: keyof typeof VACIO) => (v: string) => { setD({ ...d, [k]: v }); setR(null); };
  return (
    <form className="panel" autoComplete="off" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>Nueva nominación</h2><p>Lo que pide el cliente y en qué ventana</p></div>
      <div className="fgrid f3">
        <Campo id="n-cli" etiqueta="Cliente" valor={d.cliente} onChange={fijar('cliente')} />
        <Selector id="n-prod" etiqueta="Producto" valor={producto} onChange={(v) => { setProducto(v); setR(null); }}
          opciones={Object.entries(PRODUCTOS_NOMINACION).map(([v, t]) => ({ v, t }))} />
        <Campo id="n-bl" etiqueta="Cantidad" valor={d.cantidad} onChange={fijar('cantidad')} unidad="bl" decimal />
        <div className="fld"><label htmlFor="n-desde">Ventana desde</label>
          <div className="inp"><input id="n-desde" type="date" value={d.desde} onChange={(e) => fijar('desde')(e.target.value)} /></div></div>
        <div className="fld"><label htmlFor="n-hasta">Ventana hasta</label>
          <div className="inp"><input id="n-hasta" type="date" value={d.hasta} min={d.desde || undefined} onChange={(e) => fijar('hasta')(e.target.value)} /></div></div>
        <Campo id="n-ref" etiqueta="Referencia (opcional)" valor={d.referencia} onChange={fijar('referencia')} placeholder="Orden o correo del cliente" />
      </div>
      <div>
        <button className="btn" type="button" disabled={pendiente || !d.cliente || !d.cantidad || !d.desde || !d.hasta}
          onClick={() => empezar(async () => {
            const x = await registrarNominacion({ ...d, producto });
            setR(x.ok ? { ok: true, texto: 'Nominación registrada.' } : { ok: false, texto: x.error });
            if (x.ok) setD(VACIO);
          })}>{pendiente ? 'Guardando…' : 'Registrar nominación'}</button>
        <Aviso r={r} />
      </div>
    </form>
  );
}

const VERBO: Record<EstadoNominacion, string> = { nominada: 'Nominar', confirmada: 'Confirmar', cumplida: 'Cumplida', cancelada: 'Cancelar' };

/** Botones para mover una nominación a su siguiente estado. */
export function CambiarEstado({ id, estado }: { id: number; estado: EstadoNominacion }) {
  const [error, setError] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();
  const siguientes = SIGUIENTE[estado];
  if (!siguientes.length) return <span className="small muted">—</span>;
  return (
    <span style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
      {siguientes.map((s) => (
        <button key={s} className={'btn sm' + (s === 'cancelada' ? ' ghost' : '')} type="button" disabled={pendiente}
          title={`Pasar a ${ESTADOS_NOMINACION[s].toLowerCase()}`}
          onClick={() => empezar(async () => { const x = await cambiarEstadoNominacion(id, s); setError(x.ok ? null : x.error); })}>
          {VERBO[s]}</button>
      ))}
      {error && <span className="small" role="alert" style={{ color: 'var(--alert)' }}>{error}</span>}
    </span>
  );
}
