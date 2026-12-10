'use client';

import { useState, useTransition } from 'react';
import { Aps } from '@/components/ui';
import { conciliar, fmt, fmtS, DR } from '@/lib/calculos';
import { galonesA60 } from '@/lib/despacho';
import { generarDocumentos } from './acciones';

export function Conciliacion({ kg, galones, api, tempF, tol }: { kg: number; galones: number; api: number; tempF: number | null; tol: number }) {
  const [brutos, setBrutos] = useState(false);
  const puedeBrutos = tempF != null && tempF > 60;
  // Si los galones fueran brutos a la temperatura medida, el neto a 60 °F sería menor.
  const gal = brutos && puedeBrutos ? Math.round(galonesA60(galones, tempF)) : galones;
  const c = conciliar(kg, gal, api, tol);
  const alt = puedeBrutos ? conciliar(kg, Math.round(galonesA60(galones, tempF)), api, tol) : null;
  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>Conciliación peso vs volumen</h2><Aps list={['AP11']} /></div>
      <div>
        <div className="out-row"><span>Neto báscula</span><b>{fmt(kg, 0)} kg</b></div>
        <div className="out-row"><span>Densidad relativa a API {fmt(api, 1)}</span><b>{fmt(DR(api), 4)}</b></div>
        <div className="out-row"><span>Galones considerados</span><b>{fmt(gal, 0)} gal{brutos ? ' (≈ netos a 60 °F)' : ' (declarados a 60 °F)'}</b></div>
        <div className="out-row"><span>Masa esperada</span><b>≈ {fmt(c.esp, 0)} kg</b></div>
        <div className="out-row"><span>Diferencia</span><b><span className={`pill ${c.dentro ? 'ok' : 'alert'}`}>{fmtS(c.dif, 2)} %</span> <span className="small muted">tolerancia ±{fmt(tol, 2)} %</span></b></div>
      </div>
      {puedeBrutos && alt && (
        <>
          <div className="seg" role="radiogroup" aria-label="Base de los galones">
            <label><input type="radio" name="dz-base" checked={!brutos} onChange={() => setBrutos(false)} /> {fmt(galones, 0)} gal a 60 °F</label>
            <label><input type="radio" name="dz-base" checked={brutos} onChange={() => setBrutos(true)} /> Brutos a {fmt(tempF, 0)} °F</label>
          </div>
          <div className="note warn">
            {brutos
              ? <><b>{alt.dentro ? 'Dentro' : 'Fuera'} de tolerancia.</b> Si los {fmt(galones, 0)} gal fueran brutos a {fmt(tempF, 0)} °F, el neto a 60 °F sería ≈ {fmt(gal, 0)} gal y la báscula mostraría {fmtS(alt.dif, 2)} % frente a lo esperado.</>
              : <><b>Advertencia 60 °F.</b> La diferencia de {fmtS(c.dif, 2)} % solo vale si los galones ya están corregidos a 60 °F; la temperatura medida fue {fmt(tempF, 0)} °F. El factor exacto sale de ASTM D1250 <span className="pc">[por conectar]</span>.</>}
          </div>
        </>
      )}
    </div>
  );
}

export function BotonGenerar({ id, generados, puede, bloqueos }: { id: number; generados: boolean; puede: boolean; bloqueos: number }) {
  const [pendiente, empezar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (!puede) return <p className="small muted">Su rol puede ver los documentos pero no emitirlos.</p>;
  if (generados) return null;
  return (
    <>
      <button className="btn" type="button" disabled={pendiente || bloqueos > 0} title={bloqueos ? 'Resuelva las alertas rojas primero' : undefined}
        onClick={() => empezar(async () => { const r = await generarDocumentos(id); setError(r.ok ? null : r.error ?? 'Error'); })}>
        {pendiente ? 'Emitiendo…' : 'Emitir documentos'}
      </button>
      {error && <span className="small" style={{ color: 'var(--alert)' }} role="alert">{error}</span>}
    </>
  );
}
