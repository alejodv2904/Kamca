'use client';

import { useMemo, useState, useTransition } from 'react';
import { Ejemplo, Real } from '@/components/ui';
import { mostrarGlobo, ocultarGlobo } from '@/components/Tooltips';
import {
  CLASE_DECISION, PARAMETROS_EJEMPLO, calc, fmt, fmtS, num, parametrosValidos, type ParametrosCompra,
} from '@/lib/calculos';
import { guardarParametros } from './acciones';

type Campo = {
  k: keyof ParametrosCompra; etiqueta: string; unidad: string; d: number;
  marca?: 'ejemplo' | string; nota?: string;
};

const CAMPOS: Campo[] = [
  { k: 'brent', etiqueta: 'Brent', unidad: 'US$/bl', d: 2, marca: '7 oct' },
  { k: 'trm', etiqueta: 'TRM', unidad: 'COP/US$', d: 2, marca: '7 oct' },
  { k: 'vol', etiqueta: 'Volumen de la mula', unidad: 'bl', d: 1, nota: '11.260 gal (30/09)' },
  { k: 'desc', etiqueta: 'Descuento por calidad', unidad: 'US$/bl', d: 2, marca: 'ejemplo' },
  { k: 'fleteCop', etiqueta: 'Flete', unidad: 'COP/gal', d: 0, marca: 'ejemplo' },
  { k: 'proc', etiqueta: 'Recepción y proceso', unidad: 'US$/bl', d: 2, marca: 'ejemplo' },
  { k: 'rN', etiqueta: 'Rendimiento nafta', unidad: '%', d: 1, marca: 'ejemplo' },
  { k: 'rI', etiqueta: 'Rendimiento IFO 380', unidad: '%', d: 1, marca: 'ejemplo' },
  { k: 'dN', etiqueta: 'Diferencial nafta vs Brent', unidad: 'US$/bl', d: 2, marca: 'ejemplo' },
  { k: 'dI', etiqueta: 'Diferencial IFO 380 vs Brent', unidad: 'US$/bl', d: 2, marca: 'ejemplo' },
  { k: 'mMin', etiqueta: 'Margen mínimo', unidad: 'US$/bl', d: 2, marca: 'ejemplo' },
];

const aTexto = (p: ParametrosCompra) =>
  Object.fromEntries(CAMPOS.map((c) => [c.k, fmt(p[c.k], c.d)])) as Record<keyof ParametrosCompra, string>;

export default function Calculadora({ inicial, puedeGuardar }: { inicial: ParametrosCompra; puedeGuardar: boolean }) {
  const [texto, setTexto] = useState(() => aTexto(inicial));
  const [guardado, setGuardado] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  const valores = useMemo(
    () => Object.fromEntries(CAMPOS.map((c) => [c.k, num(texto[c.k])])) as ParametrosCompra,
    [texto]
  );
  const valido = parametrosValidos(valores);
  const r = valido ? calc(valores) : null;

  const cambiar = (k: keyof ParametrosCompra, v: string) => { setTexto({ ...texto, [k]: v }); setGuardado(null); };
  const reformatear = (c: Campo) => {
    const n = num(texto[c.k]);
    if (!isNaN(n)) setTexto({ ...texto, [c.k]: fmt(n, c.d) });
  };
  const guardar = () => empezar(async () => {
    const res = await guardarParametros(valores);
    setGuardado(res.ok ? 'Parámetros guardados: Tablero y Compras ya los usan.' : res.error ?? 'No se pudo guardar.');
  });

  return (
    <>
      <div className="grid g-calc">
        <div className="panel">
          <div className="panel-h"><h2>Calculadora por mula</h2><Ejemplo>valores de ejemplo</Ejemplo></div>
          <form className="fgrid" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
            {CAMPOS.map((c) => {
              const malo = isNaN(num(texto[c.k]));
              return (
                <div className="fld" key={c.k}>
                  <label htmlFor={`c-${c.k}`}>
                    {c.etiqueta}{' '}
                    {c.marca === 'ejemplo' ? <Ejemplo /> : c.marca ? <Real>{c.marca}</Real> : null}
                    {c.nota && <span className="small muted">{c.nota}</span>}
                  </label>
                  <div className={`inp${malo ? ' bad' : ''}`}>
                    <input id={`c-${c.k}`} inputMode="decimal" value={texto[c.k]}
                      onChange={(e) => cambiar(c.k, e.target.value)} onBlur={() => reformatear(c)} />
                    <span className="u">{c.unidad}</span>
                  </div>
                </div>
              );
            })}
            <div className="fld" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn ghost" type="button" onClick={() => { setTexto(aTexto(PARAMETROS_EJEMPLO)); setGuardado(null); }}>
                Restablecer valores de ejemplo
              </button>
              {puedeGuardar && (
                <button className="btn" type="button" disabled={!valido || pendiente} onClick={guardar}>
                  {pendiente ? 'Guardando…' : 'Guardar como vigentes'}
                </button>
              )}
            </div>
          </form>
          {guardado && <p className="small" role="status" style={{ marginTop: 10 }}>{guardado}</p>}
          {r && (
            <p className="small muted" style={{ marginTop: 12 }}>
              Valor de 0,1 % de merma en esta mula: <b>US$ {fmt(r.merma, 2)}</b>, valorada al costo puesto en planta en pantalla ({fmt(r.costo, 2)} US$/bl).
              Con los valores de ejemplo: US$ 22,80 por mula, la cifra que usa el escenario de ROI.
            </p>
          )}
        </div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!r ? (
            <div className="decision alert"><span className="lbl">Revise las entradas</span></div>
          ) : (
            <>
              <div className={`decision ${CLASE_DECISION[r.dec]}`}>
                <span className="lbl">{r.dec}</span>
                <span className="small">
                  {r.dec === 'Comprar' && `Margen ${fmt(r.margen, 2)} ≥ mínimo ${fmt(valores.mMin, 2)} US$/bl`}
                  {r.dec === 'Revisar' && `Margen positivo pero bajo el mínimo de ${fmt(valores.mMin, 2)} US$/bl. Negociar descuento ≥ ${fmt(r.descMin, 2)}`}
                  {r.dec === 'No comprar' && `Margen negativo. Pedir descuento ≥ ${fmt(r.descMin, 2)} US$/bl o rechazar`}
                </span>
              </div>
              <div><div className="eyebrow">Margen por barril</div><div className="big">{fmt(r.margen, 2)} US$/bl</div></div>
              <div>
                <div className="out-row"><span>Precio de compra (Brent − descuento)</span><b>{fmt(r.compra, 2)} US$/bl</b></div>
                <div className="out-row"><span>Flete por barril</span><b>{fmt(r.fleteBl, 2)} US$/bl</b></div>
                <div className="out-row"><span>Costo puesto en planta</span><b>{fmt(r.costo, 2)} US$/bl</b></div>
                <div className="out-row"><span>Ingreso por barril de crudo</span><b>{fmt(r.ingreso, 2)} US$/bl</b></div>
                <div className="out-row"><span>Margen por mula</span><b>US$ {fmt(r.mulaUS, 0)}</b></div>
                <div className="out-row"><span>Margen por mula en pesos</span><b>COP {fmt(r.mulaCOP, 0)} (≈ {fmt(r.mulaCOP / 1e6, 1)} M)</b></div>
                <div className="out-row"><span>Descuento mínimo a negociar</span><b>{fmt(r.descMin, 2)} US$/bl</b></div>
                <div className="out-row"><span>Sensibilidad al Brent (dMargen/dBrent)</span><b>{fmtS(r.sens, 2)} US$/bl por US$</b></div>
              </div>
            </>
          )}
        </div>
      </div>

      {valido && <GraficaMargen p={valores} />}
    </>
  );
}

function GraficaMargen({ p }: { p: ParametrosCompra }) {
  const W = 640, H = 280, m = { l: 46, r: 18, t: 14, b: 38 };
  const f = (b: number) => calc({ ...p, brent: b }).margen;
  const y70 = f(70), y130 = f(130);
  let lo = Math.min(0, y70, y130, p.mMin), hi = Math.max(0, y70, y130, p.mMin);
  const pad = Math.max((hi - lo) * 0.18, 1); lo -= pad; hi += pad;
  const raw = (hi - lo) / 5, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const st = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw)!;
  lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st;
  const X = (b: number) => m.l + ((b - 70) / 60) * (W - m.l - m.r);
  const Y = (v: number) => m.t + ((hi - v) / (hi - lo)) * (H - m.t - m.b);
  const yMin = Y(p.mMin), y0 = Y(0);
  const bc = Math.min(130, Math.max(70, p.brent)), mc = f(bc), cx = X(bc), cy = Y(mc);
  const lx = cx > W * 0.65 ? cx - 10 : cx + 10, an = cx > W * 0.65 ? 'end' : 'start';
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 1e-9; v += st) ticks.push(v);
  const [hov, setHov] = useState<number | null>(null);
  const sens = calc(p).sens;

  return (
    <div className="panel">
      <div className="panel-h">
        <h2>Margen por barril según el Brent</h2>
        <p>Pendiente {fmtS(sens, 2)} US$/bl por cada US$ de Brent · demás entradas fijas</p>
      </div>
      <div className="chart-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} height={280} style={{ width: '100%', display: 'block' }} role="img"
          aria-label="Margen por barril para Brent entre 70 y 130 US$/bl">
          <rect x={m.l} y={m.t} width={W - m.l - m.r} height={Math.max(0, yMin - m.t)} fill="var(--ok-soft)" />
          <rect x={m.l} y={Math.min(yMin, y0)} width={W - m.l - m.r} height={Math.abs(y0 - yMin)} fill="var(--warn-soft)" />
          <rect x={m.l} y={y0} width={W - m.l - m.r} height={Math.max(0, H - m.b - y0)} fill="var(--alert-soft)" />
          {ticks.map((v) => (
            <g key={v}>
              <line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} className="gridl" />
              <text x={m.l - 8} y={Y(v) + 4} className="ax" textAnchor="end">{fmt(v, st < 1 ? 1 : 0)}</text>
            </g>
          ))}
          {[70, 80, 90, 100, 110, 120, 130].map((b) => (
            <text key={b} x={X(b)} y={H - m.b + 16} className="ax" textAnchor="middle">{b}</text>
          ))}
          <text x={(W + m.l) / 2} y={H - 4} className="ax" textAnchor="middle">Brent, US$/bl</text>
          <line x1={m.l} x2={W - m.r} y1={y0} y2={y0} stroke="var(--ink-3)" strokeWidth={1} />
          <line x1={m.l} x2={W - m.r} y1={yMin} y2={yMin} stroke="var(--warn)" strokeWidth={1.5} strokeDasharray="5 4" />
          <text x={W - m.r - 4} y={yMin - 5} className="ax" textAnchor="end">mínimo {fmt(p.mMin, 2)}</text>
          <line x1={X(70)} y1={Y(y70)} x2={X(130)} y2={Y(y130)} stroke="var(--petrol)" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={cx} x2={cx} y1={m.t} y2={H - m.b} stroke="var(--petrol)" strokeWidth={1} strokeDasharray="2 3" opacity={0.6} />
          <circle cx={cx} cy={cy} r={6} fill="var(--petrol)" stroke="var(--surface)" strokeWidth={2.5} />
          <text x={lx} y={cy - 12} textAnchor={an} style={{ fontSize: 12.5, fontWeight: 600, fill: 'var(--ink)' }}>
            {fmt(mc, 2)} US$/bl con Brent {fmt(p.brent, 2)}{p.brent !== bc ? ' (fuera de rango)' : ''}
          </text>
          {hov != null && (
            <g>
              <line x1={X(hov)} x2={X(hov)} y1={m.t} y2={H - m.b} stroke="var(--ink-2)" strokeWidth={1} />
              <circle cx={X(hov)} cy={Y(f(hov))} r={4} fill="var(--surface)" stroke="var(--petrol)" strokeWidth={2} />
            </g>
          )}
          <rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} fill="transparent"
            onMouseMove={(e) => {
              const svg = e.currentTarget.ownerSVGElement!;
              const rc = svg.getBoundingClientRect();
              const px = ((e.clientX - rc.left) * W) / rc.width;
              const b = Math.max(70, Math.min(130, 70 + ((px - m.l) / (W - m.l - m.r)) * 60));
              setHov(b);
              const mv = f(b);
              const d = mv >= p.mMin ? 'Comprar' : mv >= 0 ? 'Revisar' : 'No comprar';
              mostrarGlobo(`Brent <b>${fmt(b, 2)}</b> US$/bl<br>Margen <b>${fmt(mv, 2)}</b> US$/bl · ${d}<br>Por mula US$ ${fmt(mv * p.vol, 0)}`, e.clientX, e.clientY);
            }}
            onMouseLeave={() => { setHov(null); ocultarGlobo(); }} />
        </svg>
      </div>
      <div className="legend" style={{ marginTop: 8 }}>
        <span><i style={{ background: 'var(--petrol)' }} />Margen US$/bl</span>
        <span><i style={{ background: 'var(--ok-soft)', border: '1px solid var(--ok)' }} />Comprar</span>
        <span><i style={{ background: 'var(--warn-soft)', border: '1px solid var(--warn)' }} />Revisar</span>
        <span><i style={{ background: 'var(--alert-soft)', border: '1px solid var(--alert)' }} />No comprar</span>
      </div>
    </div>
  );
}
