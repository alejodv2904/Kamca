'use client';

import { useState, useTransition } from 'react';
import { Ejemplo, Ir, Real, Nota, Seccion } from '@/components/ui';
import { DR, fmt, notaTanque, num, type TanqueBarcaza } from '@/lib/calculos';
import { guardarApiTanque } from './acciones';

type Tanque = TanqueBarcaza & { ejemplo: number };

export default function Barcaza({ iniciales, puedeEditar }: { iniciales: Tanque[]; puedeEditar: boolean }) {
  const [tanques, setTanques] = useState(iniciales);
  const [msg, setMsg] = useState<string | null>(null);
  const [, empezar] = useTransition();

  const total = tanques.reduce((s, t) => s + t.on, 0);
  const cap = tanques.reduce((s, t) => s + t.cap, 0);
  const errores = tanques.filter((t) => notaTanque(t).flag).length;

  const cambiar = (t: string, txt: string) => {
    const n = num(txt);
    if (isNaN(n)) return;
    setTanques(tanques.map((x) => (x.t === t ? { ...x, api: n } : x)));
    if (puedeEditar) empezar(async () => { const r = await guardarApiTanque(t, n); setMsg(r.ok ? `API de ${t} guardado.` : r.error ?? 'No se pudo guardar.'); });
  };

  return (
    <>
      <div className="tiles" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>
        <div className="tile"><Ir href="#plano" titulo="Ver el plano de tanques" /><div className="k">A bordo <Real /></div><div className="v">{fmt(total, 1)} <small>t</small></div><div className="s">de {fmt(cap, 0)} t de capacidad</div></div>
        <div className="tile"><Ir href="#plano" titulo="Ver el plano de tanques" /><div className="k">Ocupación <Real /></div><div className="v">{fmt((total / cap) * 100, 0)} <small>%</small></div><div className="meter"><i style={{ width: `${((total / cap) * 100).toFixed(2)}%` }} /></div></div>
        <div className="tile"><Ir href="#calculo" titulo="Ver el cálculo por tanque" /><div className="k">Tanques con error de densidad</div><div className="v">{errores}</div><div className="s">3B y 3E en la hoja de Excel</div></div>
        <div className="tile"><Ir href="#calculo" titulo="Ver el cálculo por tanque" /><div className="k">Temperatura de la hoja</div><div className="v">86 <small>°F</small></div><div className="s">Unidad supuesta: confirmar</div></div>
      </div>
      <Nota tono="warn"><b>Solo el total (654,9 t = 47 % de 1.400 t) es real.</b> Las capacidades, toneladas y API por tanque son ejemplo; suman el total. Las densidades usadas en 3B y 3E son las de la hoja de la barcaza.</Nota>

      <div className="panel" id="plano">
        <div className="panel-h"><h2>Plano de tanques</h2><p>Vista en planta · proa a la derecha · B = babor, E = estribor</p></div>
        <div className="svgbox"><Plano tanques={tanques} total={total} cap={cap} /></div>
      </div>

      <Seccion id="calculo" titulo="Cálculo por tanque" resumen={<>{tanques.length} tanques · {errores} con error de densidad · el API es editable{puedeEditar ? ' y se guarda' : ''}</>}>
        <div className="tbl"><table>
          <thead><tr><th>Tanque</th><th className="r">Capacidad t</th><th className="r">t a bordo</th><th className="r">%</th><th className="r">API</th><th className="r">Densidad usada</th><th className="r">Densidad correcta</th><th>Nota</th></tr></thead>
          <tbody>
            {tanques.map((b) => {
              const n = notaTanque(b);
              return (
                <tr key={b.t} className={n.flag ? 'flag' : ''}>
                  <td><b>{b.t}</b> {b.ejemplo ? <Ejemplo /> : null}</td>
                  <td className="r">{fmt(b.cap, 0)}</td><td className="r">{fmt(b.on, 1)}</td><td className="r">{fmt((b.on / b.cap) * 100, 1)} %</td>
                  <td className="r"><div className="inp" style={{ width: 84, marginLeft: 'auto' }}>
                    <EntradaApi valor={b.api} etiqueta={`API ${b.t}`} onCommit={(txt) => cambiar(b.t, txt)} />
                  </div></td>
                  <td className="r">{b.used == null ? b.usedTxt : fmt(b.used, 4)}</td>
                  <td className="r"><b>{fmt(DR(b.api), 4)}</b></td>
                  <td>{n.flag ? <span className="pill warn">{n.txt}</span> : <span className="pill ok">ok</span>}</td>
                </tr>
              );
            })}
            <tr className="total"><td>Total <Real /></td><td className="r">{fmt(cap, 0)}</td><td className="r">{fmt(total, 1)}</td><td className="r">{fmt((total / cap) * 100, 0)} %</td><td /><td /><td /><td className="small">Temperatura de la hoja: 86 (°F supuesto)</td></tr>
          </tbody>
        </table></div>
        {msg && <p className="small" role="status" style={{ marginTop: 8 }}>{msg}</p>}
      </Seccion>
    </>
  );
}

function EntradaApi({ valor, etiqueta, onCommit }: { valor: number; etiqueta: string; onCommit: (t: string) => void }) {
  const [txt, setTxt] = useState(fmt(valor, 1));
  return (
    <input value={txt} inputMode="decimal" aria-label={etiqueta} style={{ textAlign: 'right' }}
      onChange={(e) => setTxt(e.target.value)}
      onBlur={() => { const n = num(txt); if (!isNaN(n)) { setTxt(fmt(n, 1)); if (n !== valor) onCommit(txt); } }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
  );
}

function Plano({ tanques, total, cap }: { tanques: Tanque[]; total: number; cap: number }) {
  const col: Record<string, number> = { '3': 60, '2': 236, '1': 412 };
  const fila: Record<string, number> = { B: 50, E: 142 };
  const w = 168, h = 78;
  return (
    <svg viewBox="0 0 740 270" style={{ width: '100%', minWidth: 560, display: 'block' }} role="img" aria-label="Barcaza Opita con seis tanques">
      <path d="M34,36 H560 Q700,36 724,135 Q700,234 560,234 H34 Q18,234 18,218 V52 Q18,36 34,36 Z" fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={1.5} />
      <line x1={40} x2={590} y1={135} y2={135} stroke="var(--line)" strokeDasharray="4 4" />
      <text x={30} y={24} className="ax">Popa</text><text x={724} y={24} className="ax" textAnchor="end">Proa →</text>
      <text x={30} y={258} className="ax">B = babor (arriba) · E = estribor (abajo)</text>
      <text x={724} y={258} className="ax" textAnchor="end">Valores por tanque: ejemplo</text>
      {tanques.map((b) => {
        const x = col[b.t[0]], y = fila[b.t[1]], pct = b.on / b.cap, fh = h * pct, n = notaTanque(b);
        return (
          <g key={b.t} data-tip={`<b>Tanque ${b.t}</b> · ejemplo<br>${fmt(b.on, 1)} t de ${fmt(b.cap, 0)} t (${fmt(pct * 100, 1)} %)<br>API ${fmt(b.api, 1)} → densidad ${fmt(DR(b.api), 4)}`}>
            <rect x={x} y={y} width={w} height={h} rx={3} fill="var(--surface)" stroke={n.flag ? 'var(--warn)' : 'var(--ink-3)'} strokeWidth={n.flag ? 2.5 : 1.2} />
            <rect x={x + 1.5} y={y + h - fh} width={w - 3} height={fh - 1.5} fill="var(--petrol)" opacity={0.22} />
            <line x1={x + 1.5} x2={x + w - 1.5} y1={y + h - fh} y2={y + h - fh} stroke="var(--petrol)" strokeWidth={1.5} />
            <text x={x + 10} y={y + 20} style={{ fontFamily: 'var(--f-cond)', fontSize: 16, fontWeight: 700, fill: 'var(--ink)' }}>{b.t}{n.flag ? ' ⚠' : ''}</text>
            <text x={x + w - 10} y={y + 20} textAnchor="end" style={{ fontSize: 12, fill: 'var(--ink-2)' }}>{fmt(pct * 100, 0)} %</text>
            <text x={x + 10} y={y + 44} style={{ fontSize: 15, fontWeight: 600, fill: 'var(--ink)' }}>{fmt(b.on, 1)} t</text>
            <text x={x + 10} y={y + 64} style={{ fontSize: 11, fill: n.flag ? 'var(--warn-ink)' : 'var(--ink-2)' }}>
              {n.flag ? `${b.used == null ? 'factor del 1B' : 'usa ' + fmt(b.used, 4)} → ${fmt(DR(b.api), 4)}` : `densidad ${fmt(DR(b.api), 4)}`}
            </text>
          </g>
        );
      })}
      <rect x={590} y={105} width={96} height={60} rx={4} fill="var(--petrol)" />
      <text x={638} y={130} textAnchor="middle" style={{ fontSize: 11, fill: 'var(--surface)' }}>Total real</text>
      <text x={638} y={150} textAnchor="middle" style={{ fontSize: 14, fontWeight: 700, fill: 'var(--surface)' }}>{fmt(total, 1)} t · {fmt((total / cap) * 100, 0)} %</text>
    </svg>
  );
}
