'use client';

import { useState, useTransition } from 'react';
import { Aviso, Campo, Selector } from '@/components/Campos';
import { TIPOS_NOVEDAD } from '@/lib/transporte';
import { registrarNovedad } from './acciones';

/** Reportar una novedad de un viaje en ruta: varado, desvío, retraso, documentos vencidos u otra. */
export default function Novedad({ viajes }: { viajes: { id: number; placa: string; manifiesto: string | null }[] }) {
  const [elegido, setViaje] = useState('');
  const [tipo, setTipo] = useState('varado');
  const [detalle, setDetalle] = useState('');
  const [r, setR] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, empezar] = useTransition();

  if (viajes.length === 0) return null;
  // La lista cambia al registrar un viaje: si el elegido ya no está, vale el primero.
  const viaje = viajes.some((v) => String(v.id) === elegido) ? elegido : String(viajes[0].id);
  return (
    <form className="panel" autoComplete="off" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>Reportar novedad en ruta</h2><p>Planta y logística la ven de inmediato, sin llamadas</p></div>
      <div className="fgrid f3">
        <Selector id="n-viaje" etiqueta="Viaje" valor={viaje} onChange={(v) => { setViaje(v); setR(null); }}
          opciones={viajes.map((v) => ({ v: String(v.id), t: `#${v.id} · ${v.placa}${v.manifiesto ? ' · ' + v.manifiesto : ''}` }))} />
        <Selector id="n-tipo" etiqueta="Novedad" valor={tipo} onChange={(v) => { setTipo(v); setR(null); }}
          opciones={Object.entries(TIPOS_NOVEDAD).map(([v, t]) => ({ v, t }))} />
        <Campo id="n-det" etiqueta={tipo === 'otro' ? 'Detalle' : 'Detalle (opcional)'} valor={detalle}
          onChange={(v) => { setDetalle(v); setR(null); }} placeholder="Lugar, causa, nueva hora estimada" />
      </div>
      <div>
        <button className="btn" type="button" disabled={pendiente || !viaje}
          onClick={() => empezar(async () => {
            const x = await registrarNovedad({ viaje: Number(viaje), tipo, detalle });
            setR(x.ok ? { ok: true, texto: 'Novedad reportada.' } : { ok: false, texto: x.error });
            if (x.ok) setDetalle('');
          })}>{pendiente ? 'Reportando…' : 'Reportar novedad'}</button>
        <Aviso r={r} />
      </div>
    </form>
  );
}
