'use client';

import { Plegable } from '@/components/ui';
import { useState, useTransition } from 'react';
import { Aviso } from '@/components/Campos';
import { fmt } from '@/lib/calculos';
import { guardarMedicion, previsualizarMedicion, type CifrasMedicion } from './acciones';

type Fila = { altura: string; agua: string; api: string; temp: string };
export type TanqueMedible = { id: string; producto: string; apiAnterior: number | null };

/** Medición de turno (06:00 y 18:00): el operador escribe lo que midió; el servidor calcula barriles y toneladas. */
export default function MedicionTurno({ tanques, hoy, turnoSugerido }: { tanques: TanqueMedible[]; hoy: string; turnoSugerido: '06:00' | '18:00' }) {
  const [fecha, setFecha] = useState(hoy);
  const [turno, setTurno] = useState(turnoSugerido);
  const inicial = () => Object.fromEntries(tanques.map((t) => [t.id, { altura: '', agua: '0', api: t.apiAnterior == null ? '' : fmt(t.apiAnterior, 1), temp: '' }]));
  const [filas, setFilas] = useState<Record<string, Fila>>(inicial);
  const [cifras, setCifras] = useState<Record<string, CifrasMedicion | string>>({});
  const [r, setR] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, empezar] = useTransition();

  const fijar = (t: string, k: keyof Fila) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilas({ ...filas, [t]: { ...filas[t], [k]: e.target.value } }); setR(null);
    setCifras((c) => { const x = { ...c }; delete x[t]; return x; });
  };
  const llenas = tanques.filter((t) => filas[t.id].altura.trim() && filas[t.id].temp.trim() && filas[t.id].api.trim());

  const correr = (guardar: boolean) => empezar(async () => {
    const nuevas: Record<string, CifrasMedicion | string> = {};
    let ok = 0;
    for (const t of llenas) {
      const f = filas[t.id];
      const datos = { tanque: t.id, alturaMm: f.altura, aguaMm: f.agua, api: f.api, tempF: f.temp, turno, fecha };
      const x = guardar ? await guardarMedicion(datos) : await previsualizarMedicion(datos);
      nuevas[t.id] = x.ok ? x.cifras : x.error;
      if (x.ok) ok++;
    }
    setCifras(nuevas);
    const fallas = llenas.length - ok;
    setR({ ok: fallas === 0, texto: guardar
      ? `${ok} medición(es) guardada(s)${fallas ? `, ${fallas} con error: revise la fila` : ''}.`
      : fallas ? `${fallas} fila(s) con error.` : 'Cálculo listo. Revise y guarde.' });
    if (guardar && fallas === 0) setFilas(inicial());
  });

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>Medición de turno</h2><p>Sondeo a mano · altura y agua en mm enteros · temperatura en °F</p></div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
        <div className="fld"><label htmlFor="mt-f">Fecha</label><div className="inp"><input id="mt-f" type="date" value={fecha} max={hoy} onChange={(e) => setFecha(e.target.value)} /></div></div>
        <div className="seg" role="radiogroup" aria-label="Turno">
          {(['06:00', '18:00'] as const).map((t) => <label key={t}><input type="radio" checked={turno === t} onChange={() => setTurno(t)} /> {t}</label>)}
        </div>
      </div>
      <div className="tbl"><table>
        <thead><tr><th>Tanque</th><th>Altura total mm</th><th>Agua mm</th><th>API</th><th>Temp. °F</th><th className="r">Bl brutos</th><th className="r">Bl netos 60 °F</th><th className="r">Toneladas</th></tr></thead>
        <tbody>
          {tanques.map((t) => {
            const c = cifras[t.id];
            return (
              <tr key={t.id}>
                <td><b className="mono">{t.id}</b><div className="small muted">{t.producto}</div></td>
                {(['altura', 'agua', 'api', 'temp'] as const).map((k) => (
                  <td key={k}><div className="inp" style={{ minWidth: 70, maxWidth: 110 }}>
                    <input inputMode={k === 'altura' || k === 'agua' ? 'numeric' : 'decimal'} aria-label={`${k} tanque ${t.id}`} value={filas[t.id][k]} onChange={fijar(t.id, k)} />
                  </div></td>
                ))}
                {typeof c === 'string' ? <td colSpan={3} className="small" style={{ color: 'var(--alert)' }}>{c}</td>
                  : c ? <><td className="r">{fmt(c.bblBrutos)}</td><td className="r"><b>{fmt(c.bblNetos)}</b><div className="small muted">VCF {fmt(c.vcf, 4)}</div></td><td className="r"><b>{fmt(c.toneladas)}</b></td></>
                  : <><td className="r muted">—</td><td className="r muted">—</td><td className="r muted">—</td></>}
              </tr>
            );
          })}
        </tbody>
      </table></div>
      <div>
        <button className="btn ghost" type="button" disabled={pendiente || llenas.length === 0} onClick={() => correr(false)}>Calcular</button>{' '}
        <button className="btn" type="button" disabled={pendiente || llenas.length === 0} onClick={() => correr(true)}>
          {pendiente ? 'Procesando…' : `Guardar ${llenas.length || ''} medición(es)`}</button>
        <Aviso r={r} />
      </div>
      <Plegable className="small muted">Solo se procesan las filas con altura, API y temperatura. El API se propone con el de la última medición. Una corrección es una medición nueva del mismo turno: vale la última.</Plegable>
    </div>
  );
}
