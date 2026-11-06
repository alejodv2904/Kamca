'use client';

import { useState, useTransition } from 'react';
import { Aps } from '@/components/ui';
import { conciliar, fmt, fmtS, DR } from '@/lib/calculos';
import { generarDocumentos } from './acciones';

export function Conciliacion({ kg, galones, api }: { kg: number; galones: number; api: number }) {
  const [brutos, setBrutos] = useState(false);
  // Si los galones fueran brutos a 89 °F, el neto a 60 °F sería ≈ 98,35 % de lo declarado (11.075 de 11.260).
  const gal = brutos ? Math.round(galones * (11075 / 11260)) : galones;
  const c = conciliar(kg, gal, api, 0.5);
  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>Conciliación peso vs volumen</h2><Aps list={['AP11']} /></div>
      <div>
        <div className="out-row"><span>Neto báscula</span><b>{fmt(kg, 0)} kg</b></div>
        <div className="out-row"><span>Densidad relativa a API {fmt(api, 1)}</span><b>{fmt(DR(api), 4)}</b></div>
        <div className="out-row"><span>Galones considerados</span><b>{fmt(gal, 0)} gal{brutos ? ' (≈ netos a 60 °F)' : ' (remisión, "netos")'}</b></div>
        <div className="out-row"><span>Masa esperada</span><b>≈ {fmt(c.esp, 0)} kg</b></div>
        <div className="out-row"><span>Diferencia</span><b><span className={`pill ${c.dentro ? 'ok' : 'alert'}`}>{fmtS(c.dif, 2)} %</span></b></div>
      </div>
      <div className="seg" role="radiogroup" aria-label="Base de los galones">
        <label><input type="radio" name="dz-base" checked={!brutos} onChange={() => setBrutos(false)} /> {fmt(galones, 0)} gal a 60 °F</label>
        <label><input type="radio" name="dz-base" checked={brutos} onChange={() => setBrutos(true)} /> Brutos a 89 °F (≈11.075 netos)</label>
      </div>
      <div className="note warn">
        {brutos
          ? <><b>Fuera de tolerancia.</b> Si los 11.260 gal fueran brutos a 89 °F, el neto a 60 °F sería ≈ 11.075 gal y la báscula mostraría ≈ +1,4 % sobre lo esperado.</>
          : <><b>Advertencia 60 °F.</b> La diferencia de −0,24 % solo vale si los 11.260 gal ya están corregidos a 60 °F. La remisión dice &quot;galones netos&quot; pero la temperatura medida fue 89 °F. Confirmar con la empresa.</>}
      </div>
    </div>
  );
}

export function BotonGenerar({ id, generados, puede }: { id: number; generados: boolean; puede: boolean }) {
  const [pendiente, empezar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (!puede) return <p className="small muted">Su rol puede ver los documentos pero no generarlos.</p>;
  return (
    <div>
      <button className="btn" type="button" disabled={pendiente || generados}
        onClick={() => empezar(async () => { const r = await generarDocumentos(id); setError(r.ok ? null : r.error ?? 'Error'); })}>
        {generados ? 'Documentos generados en borrador' : pendiente ? 'Generando…' : 'Generar documentos'}
      </button>
      {error && <span className="small" style={{ color: 'var(--alert)', marginLeft: 10 }} role="alert">{error}</span>}
    </div>
  );
}
