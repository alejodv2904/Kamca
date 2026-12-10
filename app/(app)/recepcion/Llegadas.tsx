'use client';

import { useState, useTransition } from 'react';
import { Aviso } from '@/components/Campos';
import { fmt } from '@/lib/calculos';
import { registrarLlegada } from '../transporte/acciones';

export type ViajeEnRuta = { id: number; placa: string; oc: string; galones: number; api: number; conductor: string | null };

/** Portería: las mulas en ruta hacia la planta; un clic registra la llegada (fecha y hora del servidor). */
export default function Llegadas({ viajes, puedeRegistrar }: { viajes: ViajeEnRuta[]; puedeRegistrar: boolean }) {
  const [r, setR] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, empezar] = useTransition();
  return (
    <div className="panel">
      <div className="panel-h"><h2>Portería · mulas en ruta</h2><p>Al llegar a la planta, registre la llegada: así laboratorio puede tomar la muestra</p></div>
      {viajes.length === 0 ? <p className="small muted">No hay mulas en ruta.</p> : (
        <div className="tbl"><table>
          <thead><tr><th>Viaje</th><th>Placa</th><th>OC</th><th>Conductor</th><th className="r">Tiquete</th><th></th></tr></thead>
          <tbody>
            {viajes.map((v) => (
              <tr key={v.id}>
                <td className="mono">{v.id}</td><td className="mono"><b>{v.placa}</b></td><td className="mono">{v.oc}</td><td>{v.conductor ?? '—'}</td>
                <td className="r">{fmt(v.galones, 0)} gal · API {fmt(v.api, 1)}</td>
                <td className="r">{puedeRegistrar && (
                  <button className="btn sm" type="button" disabled={pendiente}
                    onClick={() => empezar(async () => {
                      const x = await registrarLlegada(v.id);
                      setR(x.ok ? { ok: true, texto: `Llegada de ${v.placa} registrada.` } : { ok: false, texto: x.error });
                    })}>Registrar llegada</button>
                )}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <Aviso r={r} />
    </div>
  );
}
