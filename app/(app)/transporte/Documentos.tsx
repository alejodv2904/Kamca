'use client';

import { useState, useTransition } from 'react';
import { Aviso, Campo, Selector } from '@/components/Campos';
import { TIPOS_DOCUMENTO, type TipoDocumento } from '@/lib/transporte';
import { registrarDocumento } from './acciones';

/** Registrar o renovar un documento del vehículo (placa) o del conductor (cédula).
 *  `empresas`: solo para usuarios internos, que eligen la transportadora. */
export default function Documentos({ empresas }: { empresas?: { id: number; nombre: string }[] }) {
  const [empresa, setEmpresa] = useState(String(empresas?.[0]?.id ?? ''));
  const [tipo, setTipo] = useState<TipoDocumento>('soat');
  const [sujeto, setSujeto] = useState('');
  const [numero, setNumero] = useState('');
  const [vence, setVence] = useState('');
  const [r, setR] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, empezar] = useTransition();
  const deVehiculo = TIPOS_DOCUMENTO[tipo].de === 'vehiculo';
  const limpiar = () => setR(null);

  if (empresas && empresas.length === 0) return null;
  return (
    <form className="panel" autoComplete="off" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>Registrar o renovar documento</h2><p>Si ya existe, se actualizan el número y la fecha</p></div>
      <div className="fgrid f3">
        {empresas && <Selector id="d-emp" etiqueta="Transportadora" valor={empresa} onChange={(v) => { setEmpresa(v); limpiar(); }}
          opciones={empresas.map((e) => ({ v: String(e.id), t: e.nombre }))} />}
        <Selector id="d-tipo" etiqueta="Documento" valor={tipo} onChange={(v) => { setTipo(v as TipoDocumento); limpiar(); }}
          opciones={Object.entries(TIPOS_DOCUMENTO).map(([v, x]) => ({ v, t: `${x.nombre} (${x.de === 'vehiculo' ? 'vehículo' : 'conductor'})` }))} />
        <Campo id="d-suj" etiqueta={deVehiculo ? 'Placa' : 'Cédula del conductor'} valor={sujeto}
          onChange={(v) => { setSujeto(v); limpiar(); }} placeholder={deVehiculo ? 'QOO869' : '1047000000'} decimal={!deVehiculo} />
        <Campo id="d-num" etiqueta="Número (opcional)" valor={numero} onChange={(v) => { setNumero(v); limpiar(); }} />
        <div className="fld">
          <label htmlFor="d-vence">Vence</label>
          <div className="inp"><input id="d-vence" type="date" value={vence} onChange={(e) => { setVence(e.target.value); limpiar(); }} /></div>
        </div>
      </div>
      <div>
        <button className="btn" type="button" disabled={pendiente || !sujeto || !vence || (!!empresas && !empresa)}
          onClick={() => empezar(async () => {
            const x = await registrarDocumento({ transportadora: empresas ? empresa : undefined, tipo, sujeto, numero, vence });
            setR(x.ok ? { ok: true, texto: 'Documento guardado.' } : { ok: false, texto: x.error });
            if (x.ok) { setSujeto(''); setNumero(''); setVence(''); }
          })}>{pendiente ? 'Guardando…' : 'Guardar documento'}</button>
        <Aviso r={r} />
      </div>
    </form>
  );
}
