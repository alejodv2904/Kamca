'use client';

import { useState, useTransition } from 'react';
import { Ejemplo, Pill, PorConectar, Real, Plegable } from '@/components/ui';
import { DR, densidad15, fAC, fmt, num } from '@/lib/calculos';
import { vcf } from '@/lib/inventario';
import { guardarAnalisis } from './acciones';

export default function Analisis({ puedeGuardar }: { puedeGuardar: boolean }) {
  const [producto, setProducto] = useState('Diluyente liviano');
  const [color, setColor] = useState('Transparente');
  const [t, setT] = useState({ api: '50,0', temp: '89', min: '45,0', max: '55,0' });
  const [msg, setMsg] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  const api = num(t.api), tf = num(t.temp), mn = num(t.min), mx = num(t.max);
  const dr = DR(api), d15 = densidad15(api);
  const hayApi = !isNaN(api);
  const ok = hayApi && api >= mn && api <= mx;
  const fijar = (k: keyof typeof t, d: number) => ({
    value: t[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setT({ ...t, [k]: e.target.value }); setMsg(null); },
    onBlur: () => { const n = num(t[k]); if (!isNaN(n)) setT({ ...t, [k]: fmt(n, d) }); },
  });

  return (
    <div className="grid g-calc">
      <form className="panel" autoComplete="off" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="panel-h" style={{ margin: 0 }}><h2>Análisis de la muestra</h2><Real>despacho 30/09</Real></div>
        <div className="fgrid">
          <div className="fld"><label htmlFor="l-prod">Producto (maestro)</label>
            <div className="inp"><select id="l-prod" value={producto} onChange={(e) => setProducto(e.target.value)}>
              <option>Diluyente liviano</option><option>IFO 380</option><option>Crudo</option></select></div></div>
          <div className="fld"><label htmlFor="l-color">Color</label><div className="inp"><input id="l-color" value={color} onChange={(e) => setColor(e.target.value)} /></div></div>
          <div className="fld"><label htmlFor="l-api">API</label><div className="inp"><input id="l-api" inputMode="decimal" {...fijar('api', 1)} /><span className="u">°API</span></div></div>
          <div className="fld"><label htmlFor="l-temp">Temperatura de la muestra</label><div className="inp"><input id="l-temp" inputMode="decimal" {...fijar('temp', 0)} /><span className="u">°F</span></div></div>
          <div className="fld"><label htmlFor="l-min">API mínimo aceptado <Ejemplo /></label><div className="inp"><input id="l-min" inputMode="decimal" {...fijar('min', 1)} /><span className="u">°API</span></div></div>
          <div className="fld"><label htmlFor="l-max">API máximo aceptado <Ejemplo /></label><div className="inp"><input id="l-max" inputMode="decimal" {...fijar('max', 1)} /><span className="u">°API</span></div></div>
        </div>
        <div>
          <div className="out-row"><span>Temperatura en °C</span><b>{isNaN(tf) ? '—' : fmt(fAC(tf), 1) + ' °C'}</b></div>
          <div className="out-row"><span>Densidad relativa 60/60 °F = 141,5 / (131,5 + API)</span><b>{hayApi ? fmt(dr, 4) : '—'}</b></div>
          <div className="out-row"><span>Densidad a 15 °C</span><b>{hayApi ? `${fmt(d15, 1)} kg/m³ (${fmt(d15 / 1000, 4)} g/cm³)` : '—'}</b></div>
          <div className="out-row"><span>Factor de corrección de volumen (VCF)</span><b>{hayApi && api > 0 && api <= 85 && !isNaN(tf) ? fmt(vcf(api, tf), 4) : '—'}</b></div>
        </div>
        <div className={`decision ${hayApi ? (ok ? 'ok' : 'alert') : ''}`}>
          {!hayApi ? <span className="small">Ingrese el API</span> : (
            <>
              <span className="lbl">{ok ? 'Acepta' : 'Rechaza'}</span>
              <span className="small">API {fmt(api, 1)} {ok ? 'dentro' : 'fuera'} del rango {fmt(mn, 1)}–{fmt(mx, 1)} (ejemplo). {ok ? '' : 'Producto: reproceso o mezcla.'}</span>
            </>
          )}
        </div>
        {puedeGuardar && (
          <div>
            <button className="btn" type="button" disabled={pendiente || !hayApi || isNaN(tf) || isNaN(mn) || isNaN(mx)}
              onClick={() => empezar(async () => {
                const r = await guardarAnalisis({ producto, color, api, tempF: tf, apiMin: mn, apiMax: mx });
                setMsg(r.ok ? 'Análisis guardado.' : r.error ?? 'No se pudo guardar.');
              })}>{pendiente ? 'Guardando…' : 'Guardar análisis'}</button>
            {msg && <span className="small" role="status" style={{ marginLeft: 10 }}>{msg}</span>}
          </div>
        )}
        <Plegable className="small muted">Densidad a 15 °C ≈ densidad relativa × 999,0 kg/m³ (agua a 60 °F). El VCF (para llevar galones a 60 °F) usa ASTM D1250 con las mismas constantes del Excel de inventario de Kamca.</Plegable>
      </form>

      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="panel-h" style={{ margin: 0 }}><h2>Certificado de calidad</h2><Pill tono="neutral">Borrador</Pill></div>
        <div className="doc">
          <h3>Certificado de calidad N.º <PorConectar /></h3>
          <dl className="dl">
            <dt>Planta</dt><dd>CI Kamca Energy · Cartagena</dd>
            <dt>Producto</dt><dd><span className="prod">{producto}</span></dd>
            <dt>Cliente</dt><dd>Quimsam Químicos SAS</dd>
            <dt>Remisión</dt><dd>654</dd>
            <dt>API</dt><dd>{hayApi ? fmt(api, 1) : '—'}</dd>
            <dt>Temperatura</dt><dd>{isNaN(tf) ? '—' : fmt(tf, 0) + ' °F'}</dd>
            <dt>Densidad 15 °C</dt><dd>{hayApi ? fmt(d15, 1) + ' kg/m³ (calculada)' : '—'}</dd>
            <dt>Color</dt><dd>{color}</dd>
            <dt>Contramuestra</dt><dd>1 L, sellada 11:40 · precinto <PorConectar>[vacío en la plantilla]</PorConectar></dd>
            <dt>Analista</dt><dd>G. Cervantes (calidad)</dd>
            <dt>Resultado</dt><dd>{hayApi ? <Pill tono={ok ? 'ok' : 'alert'}>{ok ? 'Conforme' : 'No conforme'}</Pill> : '—'}</dd>
          </dl>
        </div>
        <p className="small muted">Hoy el certificado no se emite como documento propio. Con AP10 sale del mismo registro y viaja con la remisión. 4.4: 1 h → 45 min.</p>
      </div>
    </div>
  );
}
