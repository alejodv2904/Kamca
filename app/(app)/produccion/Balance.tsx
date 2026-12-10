'use client';

import { useState, useTransition } from 'react';
import { Aps, PorConectar, Real, Nota, Plegable } from '@/components/ui';
import { fmt, fmtS } from '@/lib/calculos';
import type { BalanceCalculado } from '@/lib/cadena-datos';
import { guardarBalanceAutomatico } from './acciones';

const fechaCorta = (f: string) => f.split('-').reverse().join('/');

export default function Balance({ b, puedeGuardar, costo, recepcionesDentro, hoy }: {
  b: BalanceCalculado; puedeGuardar: boolean; costo: { merma: number; costo: number };
  recepcionesDentro: { dentro: number; total: number }; hoy: string;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();
  const filas: [string, number, string][] = [
    ['Inventario inicial', b.inicial, `Medición de las 06:00 del ${fechaCorta(b.fecha)}`],
    ['Entradas (crudo recibido)', b.entradas, `${b.recepciones.length} recepción(es) con tanque asignado por el laboratorio`],
    ['Salidas (despachos)', b.salidas, `${b.despachos.length} despacho(s) del día`],
    ['Inventario final', b.final, 'Medición de las 06:00 del día siguiente'],
  ];

  return (
    <div className="grid g-calc">
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="panel-h" style={{ margin: 0 }}><h2>Balance del día</h2><Aps list={['AP13', 'AP14']} /></div>
        <form method="get" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label htmlFor="b-fecha" className="small">Día (06:00 → 06:00)</label>
          <div className="inp" style={{ maxWidth: 180 }}><input id="b-fecha" type="date" name="fecha" defaultValue={b.fecha} max={hoy} /></div>
          <button className="btn sm" type="submit">Calcular</button>
        </form>
        <div className="tbl"><table>
          <tbody>
            {filas.map(([n, v, o]) => (
              <tr key={n}><td>{n}<div className="small muted">{o}</div></td><td className="r"><b>{fmt(v, 2)} t</b></td></tr>
            ))}
          </tbody>
        </table></div>
        <div>
          <div className="eyebrow">Merma {b.completo ? '' : '(incompleta)'}</div>
          <div className="big">{b.completo ? fmt(b.merma, 2) + ' t' : '—'}</div>
          <div className="small muted">{b.completo && b.mermaPct != null ? fmtS(b.mermaPct, 2) + ' % de las entradas' : b.completo ? 'Sin entradas ese día: no hay porcentaje.' : ''}</div>
        </div>
        {b.faltan.length > 0 && (
          <Nota tono="warn">Faltan mediciones de las 06:00: {b.faltan.map((f) => `TK ${f.tanque} (${f.cuando === 'inicial' ? fechaCorta(b.fecha) : 'día siguiente'})`).join(', ')}. Sin ellas no se puede guardar.</Nota>
        )}
        {b.avisos.map((a) => <div className="note" key={a}>{a}</div>)}
        {puedeGuardar && (
          <div>
            <button className="btn" type="button" disabled={pendiente || !b.completo || b.fecha >= hoy}
              onClick={() => empezar(async () => {
                const r = await guardarBalanceAutomatico(b.fecha);
                setMsg(r.ok ? 'Balance guardado.' : r.error ?? 'No se pudo guardar.');
              })}>{pendiente ? 'Guardando…' : 'Guardar balance del día'}</button>
            {msg && <span className="small" role="status" style={{ marginLeft: 10 }}>{msg}</span>}
          </div>
        )}
        <Plegable className="small muted">Nadie escribe estas cifras: el servidor las arma con la medición de turno (inventario), las recepciones de crudo y los despachos, y las vuelve a calcular al guardar.</Plegable>
      </div>
      <NodoProceso pct={b.completo ? b.mermaPct : null} costo={costo} recepcionesDentro={recepcionesDentro} />
    </div>
  );
}

function NodoProceso({ pct, costo, recepcionesDentro: rd }: {
  pct: number | null; costo: { merma: number; costo: number }; recepcionesDentro: { dentro: number; total: number };
}) {
  return (
    <div className="panel">
      <div className="panel-h"><h2>Merma por nodo</h2><Aps list={['AP11', 'AP14']} /></div>
      <div className="tbl"><table>
        <thead><tr><th>Nodo</th><th className="r">Diferencia</th><th>Origen del dato</th><th>Meta</th></tr></thead>
        <tbody>
          <tr><td>Pozo → planta (transporte)</td><td className="r"><PorConectar /></td><td>Tiquete de origen vs báscula</td><td>≤ 0,3 %</td></tr>
          <tr><td>Recepción en planta</td><td className="r">{rd.total ? `${fmt((rd.dentro / rd.total) * 100, 0)} % dentro` : '—'}</td><td>Conciliación de las últimas {rd.total} recepciones (AP11)</td><td>≥ 95 % dentro de tolerancia</td></tr>
          <tr><td>Planta (balance del día)</td><td className="r">{pct == null ? '—' : fmt(pct, 2) + ' %'}</td><td>Mediciones de turno, recepciones y despachos</td><td>Tras 3 meses de datos</td></tr>
          <tr><td>Planta → barcaza</td><td className="r"><PorConectar /></td><td>Medición de tanques (AP13)</td><td><PorConectar>[por definir]</PorConectar></td></tr>
          <tr><td>Barcaza → buque (ROB)</td><td className="r"><PorConectar /></td><td>BDN y medición final</td><td><PorConectar>[por definir]</PorConectar></td></tr>
          <tr><td>Despacho de nafta 30/09</td><td className="r">−0,24 % <Real /></td><td>Báscula vs 11.260 gal a API 50</td><td>Tolerancia 0,5 %</td></tr>
        </tbody>
      </table></div>
      <Plegable className="small muted" style={{ marginTop: 8 }}>Cada 0,1 % de merma por mula vale <b>US$ {fmt(costo.merma, 2)}</b> al costo puesto en planta de la calculadora (<span>{fmt(costo.costo, 2)}</span> US$/bl).</Plegable>
    </div>
  );
}
