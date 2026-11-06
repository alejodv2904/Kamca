'use client';

import { useState, useTransition } from 'react';
import { Aps, Ejemplo, PorConectar, Real } from '@/components/ui';
import { fmt, num } from '@/lib/calculos';
import { guardarBalance } from './acciones';

const CAMPOS = [
  ['ii', 'Inventario inicial'], ['e', 'Entradas (crudo recibido)'], ['s', 'Salidas (nafta + IFO 380)'], ['if', 'Inventario final'],
] as const;

export default function Balance({ puedeGuardar, costo }: { puedeGuardar: boolean; costo: { merma: number; costo: number } }) {
  const [t, setT] = useState<Record<string, string>>({ ii: '1.200,0', e: '1.000,0', s: '960,0', if: '1.200,0' });
  const [msg, setMsg] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();
  const ii = num(t.ii), e = num(t.e), s = num(t.s), fi = num(t.if);
  const m = ii + e - s - fi, pct = (m / e) * 100;

  return (
    <div className="grid g-calc">
      <form className="panel" autoComplete="off" onSubmit={(ev) => ev.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="panel-h" style={{ margin: 0 }}><h2>Balance del día</h2><Ejemplo /></div>
        <div className="fgrid">
          {CAMPOS.map(([k, et]) => (
            <div className="fld" key={k}><label htmlFor={`b-${k}`}>{et}</label>
              <div className="inp"><input id={`b-${k}`} inputMode="decimal" value={t[k]}
                onChange={(ev) => { setT({ ...t, [k]: ev.target.value }); setMsg(null); }}
                onBlur={() => { const n = num(t[k]); if (!isNaN(n)) setT({ ...t, [k]: fmt(n, 1) }); }} />
                <span className="u">t</span></div></div>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 10px', alignItems: 'baseline', fontFamily: 'var(--f-cond)', fontSize: 17 }}>
          <span>{fmt(ii, 1)} + {fmt(e, 1)} − {fmt(s, 1)} − {fmt(fi, 1)} =</span>
        </div>
        <div>
          <div className="eyebrow">Merma</div>
          <div className="big">{isNaN(m) ? '—' : fmt(m, 1) + ' t'}</div>
          <div className="small muted">{isNaN(pct) ? '' : fmt(pct, 2) + ' % de las entradas' + (m < 0 ? ' · merma negativa: revisar mediciones' : '')}</div>
        </div>
        {puedeGuardar && (
          <div>
            <button className="btn" type="button" disabled={pendiente || [ii, e, s, fi].some(isNaN)}
              onClick={() => empezar(async () => {
                const r = await guardarBalance({ inicial: ii, entradas: e, salidas: s, final: fi });
                setMsg(r.ok ? 'Balance guardado.' : r.error ?? 'No se pudo guardar.');
              })}>{pendiente ? 'Guardando…' : 'Guardar balance'}</button>
            {msg && <span className="small" role="status" style={{ marginLeft: 10 }}>{msg}</span>}
          </div>
        )}
        <p className="small muted">Los valores por defecto reproducen los rendimientos de ejemplo de la calculadora (20 % nafta + 76 % IFO 380 = 96 %, merma 4 %).</p>
      </form>
      <NodoProceso pct={pct} costo={costo} />
    </div>
  );
}


function NodoProceso({ pct, costo }: { pct: number; costo: { merma: number; costo: number } }) {
  return (
    <div className="panel">
      <div className="panel-h"><h2>Merma por nodo</h2><Aps list={['AP11', 'AP14']} /></div>
      <div className="tbl"><table>
        <thead><tr><th>Nodo</th><th className="r">Diferencia</th><th>Origen del dato</th><th>Meta</th></tr></thead>
        <tbody>
          <tr><td>Pozo → planta (transporte)</td><td className="r"><PorConectar /></td><td>Tiquete de origen vs báscula</td><td>≤ 0,3 %</td></tr>
          <tr><td>Recepción en planta</td><td className="r"><PorConectar /></td><td>Conciliación por mula (AP11)</td><td>≥ 95 % dentro de tolerancia</td></tr>
          <tr><td>Proceso (destilación)</td><td className="r"><span>{isNaN(pct) ? '—' : fmt(pct, 2) + ' %'}</span> <Ejemplo /></td><td>Balance del día</td><td>Tras 3 meses de datos</td></tr>
          <tr><td>Planta → barcaza</td><td className="r"><PorConectar /></td><td>Medición de tanques (AP13)</td><td><PorConectar>[por definir]</PorConectar></td></tr>
          <tr><td>Barcaza → buque (ROB)</td><td className="r"><PorConectar /></td><td>BDN y medición final</td><td><PorConectar>[por definir]</PorConectar></td></tr>
          <tr><td>Despacho de nafta 30/09</td><td className="r">−0,24 % <Real /></td><td>Báscula vs 11.260 gal a API 50</td><td>Tolerancia 0,5 %</td></tr>
        </tbody>
      </table></div>
      <p className="small muted" style={{ marginTop: 8 }}>Cada 0,1 % de merma por mula vale <b>US$ {fmt(costo.merma, 2)}</b> al costo puesto en planta de la calculadora (<span>{fmt(costo.costo, 2)}</span> US$/bl).</p>
    </div>
  );
}
