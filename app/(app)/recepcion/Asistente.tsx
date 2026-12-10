'use client';

import { useState, useTransition } from 'react';
import { Aps, Ejemplo, PorConectar, Nota, Plegable } from '@/components/ui';
import { DR, SELLOS_ORIGEN, conciliar, fmt, fmtS, num } from '@/lib/calculos';
import { cerrarRecepcion } from './acciones';

const PASOS: [string, string, boolean?][] = [
  ['3.1', 'Llegada y registro'], ['3.2', 'Documentos'], ['3.3', 'Sellos'], ['3.4', '¿Docs y sellos OK?', true],
  ['3.5', 'Pesaje lleno'], ['3.6', 'Muestra y análisis'], ['3.7', '¿Cumple especificación?', true], ['3.8', 'Descarga a tanque'],
  ['3.9', 'Tara'], ['3.10', 'Conciliación'], ['3.11', '¿Diferencia ≤ tolerancia?', true],
];

const DOCS = [
  ['Guía de transporte', 'Cruzada contra la OC y el tiquete de origen'], ['Remisión del pozo', ''],
  ['Orden de compra vigente (OC-ej-001)', ''], ['Tiquete digital de origen', 'AP5'],
];

function Campo(
  { id, etiqueta, valor, onChange, onBlur, unidad, d, ejemplo }:
  { id: string; etiqueta: string; valor: string; onChange: (v: string) => void; onBlur?: () => void; unidad?: string; d?: number; ejemplo?: boolean }
) {
  return (
    <div className="fld">
      <label htmlFor={id}>{etiqueta} {ejemplo && <Ejemplo />}</label>
      <div className="inp">
        <input id={id} inputMode={d === undefined ? undefined : 'decimal'} value={valor} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
        {unidad && <span className="u">{unidad}</span>}
      </div>
    </div>
  );
}

/** Mula en planta, con su tiquete de origen y la última muestra de laboratorio (KAM-13). */
export type ViajeEnPlanta = {
  id: number; placa: string; oc: string; galones: number; api: number; sellos: string[];
  lab: { estado: string; conforme: boolean | null; destino: string | null } | null;
};

export default function Asistente({ puedeCerrar, viajes = [] }: { puedeCerrar: boolean; viajes?: ViajeEnPlanta[] }) {
  const [viajeId, setViajeId] = useState<number | null>(null);
  const viaje = viajes.find((v) => v.id === viajeId) ?? null;
  const [paso, setPaso] = useState(0);
  const [placa, setPlaca] = useState('Mula ej. 1');
  const [oc, setOc] = useState('OC-ej-001');
  const [cita, setCita] = useState('14:30');
  const [llegada, setLlegada] = useState<string | null>(null);
  const [docs, setDocs] = useState([true, true, true, true]);
  const [sellos, setSellos] = useState([...SELLOS_ORIGEN]);
  const [t, setT] = useState({ lleno: '52.070', tara: '18.920', api: '50,0', temp: '89', gal: '11.260', tol: '0,50', agua: '' });
  const [spec, setSpec] = useState(true);
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, empezar] = useTransition();

  const fijar = (k: keyof typeof t) => (v: string) => setT({ ...t, [k]: v });
  const reformatear = (k: keyof typeof t, d: number) => () => { const n = num(t[k]); if (!isNaN(n)) setT({ ...t, [k]: fmt(n, d) }); };

  const lleno = num(t.lleno), tara = num(t.tara), gal = num(t.gal), api = num(t.api), tol = num(t.tol);
  const neto = lleno - tara, dr = DR(api);
  const c = conciliar(neto, gal, api, tol);
  const docsOk = docs.every(Boolean);
  // Con viaje, los sellos esperados son los de su tiquete; sin viaje, los del ejemplo.
  const esperados = viaje ? viaje.sellos : SELLOS_ORIGEN;
  const sellosOk = esperados.length > 0 && esperados.every((s, i) => (sellos[i] ?? '').trim() === s);
  const labListo = !!viaje?.lab && viaje.lab.estado === 'terminada';
  const cumple = viaje ? labListo && !!viaje.lab!.conforme : spec;
  const elegirViaje = (id: number | null) => {
    const v = viajes.find((x) => x.id === id) ?? null;
    setViajeId(v ? v.id : null);
    setResultado(null);
    if (!v) { setSellos([...SELLOS_ORIGEN]); return; }
    setPlaca(v.placa); setOc(v.oc);
    setSellos(v.sellos.map(() => ''));
    setT((x) => ({ ...x, gal: fmt(v.galones, 0), api: fmt(v.api, 1) }));
  };

  const estado: string[] = [
    llegada ? 'ok' : '', docsOk ? 'ok' : 'alert', sellosOk ? 'ok' : 'alert', docsOk && sellosOk ? 'ok' : 'alert',
    isNaN(lleno) ? '' : 'ok', isNaN(api) ? '' : 'ok', viaje && !labListo ? '' : cumple ? 'ok' : 'alert', 'ok', isNaN(tara) ? '' : 'ok',
    c.valido ? 'ok' : '', c.valido ? (c.dentro ? 'ok' : 'alert') : '',
  ];

  const caja = (ok: boolean, si: string, no: string) => (
    <div className={`decision ${ok ? 'ok' : 'alert'}`}><span className="lbl">{ok ? 'Sí' : 'No'}</span><span className="small">{ok ? si : no}</span></div>
  );

  const ultimo = paso === PASOS.length - 1;
  const avanzar = () => {
    if (!ultimo) { setPaso(paso + 1); return; }
    empezar(async () => {
      const r = await cerrarRecepcion({ llegada, docs, sellos, lleno, tara, galones: gal, api, tolerancia: tol, cumpleSpec: spec, viaje: viaje?.id ?? null });
      setResultado({ ok: r.ok, texto: r.ok ? r.resumen! : r.error! });
    });
  };

  return (
    <div className="wiz">
      <ol className="steps panel" style={{ padding: 8 }}>
        {PASOS.map((p, i) => (
          <li key={p[0]} className={p[2] ? 'dec' : ''}>
            <button type="button" aria-current={i === paso ? 'step' : undefined} onClick={() => setPaso(i)}>
              <span className="sn">{p[0]}</span><span>{p[1]}</span><span className={`st ${estado[i]}`} />
            </button>
          </li>
        ))}
      </ol>

      <form className="panel" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
        {paso === 0 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.1 Llegada y registro en portería</h2><Aps list={['AP7']} /></div>
            <div className="fgrid">
              <div className="fld"><label htmlFor="r-viaje">Mula en planta (viaje)</label>
                <div className="inp"><select id="r-viaje" value={viajeId ?? ''} onChange={(e) => elegirViaje(e.target.value ? Number(e.target.value) : null)}>
                  <option value="">Sin viaje · ejemplo (no entra al inventario)</option>
                  {viajes.map((v) => <option key={v.id} value={v.id}>{v.placa} · {v.oc} · viaje {v.id}</option>)}
                </select></div></div>
              <Campo id="r-placa" etiqueta="Placa del cabezote" valor={placa} onChange={setPlaca} ejemplo={!viaje} />
              <Campo id="r-oc" etiqueta="Orden de compra" valor={oc} onChange={setOc} />
              <Campo id="r-cita" etiqueta="Cita programada" valor={cita} onChange={setCita} ejemplo />
              <div className="fld"><label>Hora de llegada</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button className="btn sm" type="button" onClick={() => { const d = new Date(); setLlegada(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')); }}>Registrar llegada</button>
                  <span className="mono muted">{llegada ? `${llegada} · registrada` : 'sin registrar'}</span>
                </div>
              </div>
            </div>
            <p className="small muted">Con AP7 la placa se lee al llegar y el conductor trae un QR de pre-registro. 20 min → 5 min.</p>
          </div>
        )}

        {paso === 1 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.2 Verificación documental</h2><Aps list={['AP8']} /></div>
            <div>
              {DOCS.map((d, i) => (
                <label className="chk" key={d[0]}>
                  <input type="checkbox" checked={docs[i]} onChange={(e) => setDocs(docs.map((v, j) => (j === i ? e.target.checked : v)))} />
                  <span>{d[0]}{d[1] && d[1] !== 'AP5' && <><br /><span className="small muted">{d[1]}</span></>} {d[1] === 'AP5' && <Aps list={['AP5']} />}</span>
                </label>
              ))}
            </div>
            <p className="small muted">30 min → 10 min.</p>
          </div>
        )}

        {paso === 2 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.3 Sellos de origen vs sellos encontrados</h2><Aps list={['AP8']} /></div>
            <div className="tbl"><table>
              <thead><tr><th>#</th><th>Sello en tiquete de origen {!viaje && <Ejemplo />}</th><th>Sello encontrado</th><th>Resultado</th></tr></thead>
              <tbody>
                {esperados.length === 0 && <tr><td colSpan={4} className="small muted">El tiquete de este viaje no trae sellos.</td></tr>}
                {esperados.map((s, i) => {
                  const ok = (sellos[i] ?? '').trim() === s;
                  return (
                    <tr key={s}>
                      <td>{i + 1}</td><td className="mono">{s}</td>
                      <td><div className="inp" style={{ maxWidth: 150 }}>
                        <input value={sellos[i] ?? ''} inputMode="numeric" aria-label={`Sello encontrado ${i + 1}`}
                          onChange={(e) => setSellos(sellos.map((v, j) => (j === i ? e.target.value : v)))} />
                      </div></td>
                      <td>{ok ? <span className="seal-ok">✓ coincide</span> : <span className="seal-bad">✗ no coincide</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
            <p className="small muted">Escriba un número distinto en &quot;encontrado&quot; para ver la alerta. 15 min → 10 min.</p>
          </div>
        )}

        {paso === 3 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.4 ¿Documentos y sellos OK?</h2><Aps list={['AP8']} /></div>
            {caja(docsOk && sellosOk, 'Documentos completos y sellos coinciden. Continúa a báscula.',
              `${!docsOk ? 'Falta documentación. ' : ''}${!sellosOk ? 'Hay sellos que no coinciden. ' : ''}Retener vehículo, acta de novedad y aviso a Logística.`)}
            <Plegable className="small muted">La decisión se toma sola con los pasos 3.2 y 3.3. Si es &quot;No&quot;: retener el vehículo, levantar acta de novedad y avisar a Logística y Comercial.</Plegable>
          </div>
        )}

        {paso === 4 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.5 Pesaje lleno</h2><Aps list={['AP9']} /></div>
            <div className="fgrid">
              <Campo id="r-lleno" etiqueta="Peso lleno" valor={t.lleno} onChange={fijar('lleno')} onBlur={reformatear('lleno', 0)} unidad="kg" d={0} ejemplo />
              <div className="fld"><label>Hora y operador de báscula</label><div><PorConectar>[por conectar a la báscula]</PorConectar></div></div>
            </div>
            <p className="small muted">Con AP9 el peso entra directo del indicador de la báscula con hora y operador. En el despacho del 30/09 esos dos campos quedaron vacíos.</p>
          </div>
        )}

        {paso === 5 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.6 Muestra y análisis</h2><Aps list={['AP10']} /></div>
            <div className="fgrid">
              <Campo id="r-api" etiqueta="API" valor={t.api} onChange={fijar('api')} onBlur={reformatear('api', 1)} unidad="°API" d={1} ejemplo />
              <Campo id="r-temp" etiqueta="Temperatura" valor={t.temp} onChange={fijar('temp')} onBlur={reformatear('temp', 0)} unidad="°F" d={0} ejemplo />
              <div className="fld"><label htmlFor="r-agua">Agua y sedimento</label>
                <div className="inp"><input id="r-agua" inputMode="decimal" placeholder="por medir" value={t.agua} onChange={(e) => fijar('agua')(e.target.value)} /><span className="u">%</span></div></div>
              <div className="fld"><label>Densidad relativa 60/60 °F</label><div className="mono" style={{ padding: '7px 0' }}>{isNaN(dr) ? '—' : fmt(dr, 4)}</div></div>
            </div>
            <p className="small muted">60 min → 40 min.</p>
          </div>
        )}

        {paso === 6 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.7 ¿Cumple especificación?</h2><Aps list={['AP10']} /></div>
            {viaje ? (labListo
              ? caja(cumple, `Cumple (flash point en rango). Va al tanque ${viaje.lab!.destino}.`, `No cumple: va al tanque ${viaje.lab!.destino} y queda un reproceso abierto.`)
              : <div className="note">{viaje.lab ? 'La muestra de esta mula está en análisis' : 'Laboratorio todavía no ha tomado la muestra de esta mula'}. Puede cerrar la recepción: el tanque (101 o 102) se asigna solo cuando llegue el resultado.</div>
            ) : <>
              <div className="seg" role="radiogroup" aria-label="Cumple especificación">
                <label><input type="radio" name="r-spec" checked={spec} onChange={() => setSpec(true)} /> Sí, cumple</label>
                <label><input type="radio" name="r-spec" checked={!spec} onChange={() => setSpec(false)} /> No cumple</label>
              </div>
              {caja(spec, 'Cumple. Continúa a descarga.', 'No cumple: rechazo o descuento al proveedor.')}
              <p className="small muted">Sin viaje la decisión es manual. Con una mula de la cadena la decide el laboratorio (flash point 60–90 °C).</p>
            </>}
          </div>
        )}

        {paso === 7 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.8 Descarga a tanque</h2></div>
            <div className="fgrid">
              <div className="fld"><label>Tanque destino</label>
                <div style={{ padding: '7px 0' }}>{!viaje ? 'Sin viaje: no se asigna tanque' : labListo ? <b>{viaje.lab!.destino === '101' ? '101 · crudo en especificación' : '102 · crudo en reproceso'}</b> : 'Lo asigna el laboratorio (101 si cumple, 102 si no)'}</div></div>
              <div className="fld"><label>Duración</label><div style={{ padding: '7px 0' }}>60 min (física, no cambia)</div></div>
            </div>
          </div>
        )}

        {paso === 8 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.9 Pesaje vacío (tara)</h2><Aps list={['AP9']} /></div>
            <div className="fgrid">
              <Campo id="r-tara" etiqueta="Tara" valor={t.tara} onChange={fijar('tara')} onBlur={reformatear('tara', 0)} unidad="kg" d={0} ejemplo />
              <div className="fld"><label>Peso neto</label><div className="mono" style={{ padding: '7px 0' }}>{fmt(neto, 0)} kg</div></div>
            </div>
          </div>
        )}

        {paso === 9 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.10 Conciliación origen vs recibido</h2><Aps list={['AP11']} /></div>
            <div className="fgrid">
              <Campo id="r-gal" etiqueta="Galones según origen (a 60 °F)" valor={t.gal} onChange={fijar('gal')} onBlur={reformatear('gal', 0)} unidad="gal" d={0} ejemplo />
              <Campo id="r-tol" etiqueta="Tolerancia" valor={t.tol} onChange={fijar('tol')} onBlur={reformatear('tol', 2)} unidad="%" d={2} />
            </div>
            <Nota>Masa esperada = gal × 3,78541 L/gal × 141,5 / (131,5 + API). Diferencia = (neto báscula − esperada) / esperada. 45 min → 5 min.</Nota>
          </div>
        )}

        {paso === 10 && (
          <div className="wstep">
            <div className="panel-h" style={{ margin: 0 }}><h2>3.11 ¿Diferencia ≤ tolerancia?</h2><Aps list={['AP11']} /></div>
            {!c.valido
              ? <div className="decision"><span className="small">Complete pesos, galones y API.</span></div>
              : caja(c.dentro, `Diferencia ${fmtS(c.dif, 2)} % dentro de ±${fmt(tol, 2)} %. Se registra en inventario.`,
                  `Diferencia ${fmtS(c.dif, 2)} % fuera de ±${fmt(tol, 2)} %. Abrir investigación y reclamo al transportador.`)}
            <p className="small muted">Si se sale de la tolerancia: abrir investigación y reclamo al transportador, con el tiquete de origen y las fotos adjuntas.</p>
          </div>
        )}

        <div className="wnav">
          <button className="btn ghost" type="button" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>Anterior</button>
          <button className="btn" type="button" disabled={pendiente || (ultimo && !puedeCerrar)} onClick={avanzar}>
            {ultimo ? (pendiente ? 'Guardando…' : 'Cerrar recepción') : 'Siguiente'}
          </button>
        </div>
        {ultimo && !puedeCerrar && <p className="small muted" style={{ marginTop: 8 }}>Su rol puede revisar la recepción pero no cerrarla.</p>}
        {resultado && <div className={`note ${resultado.ok ? '' : 'alert'}`} role="status" style={{ marginTop: 10 }}>{resultado.texto}</div>}
      </form>

      <aside className="wside">
        <div className="panel sticky" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="panel-h" style={{ margin: 0 }}><h3>Conciliación en vivo</h3><Aps list={['AP11']} /></div>
          <div>
            <div className="out-row"><span>Peso lleno</span><b>{fmt(lleno, 0)} kg</b></div>
            <div className="out-row"><span>Tara</span><b>{fmt(tara, 0)} kg</b></div>
            <div className="out-row"><span>Neto báscula</span><b>{fmt(neto, 0)} kg</b></div>
            <div className="out-row"><span>Densidad relativa</span><b>{fmt(dr, 4)}</b></div>
            <div className="out-row"><span>Masa esperada</span><b>{c.valido ? fmt(c.esp, 0) + ' kg' : '—'}</b></div>
            <div className="out-row"><span>Diferencia</span><b>{c.valido ? fmtS(c.dif, 2) + ' %' : '—'}</b></div>
          </div>
          <div>
            {!c.valido ? <span className="pill neutral">Faltan datos</span>
              : c.dentro ? <span className="pill ok">OK · dentro de ±{fmt(tol, 2)} %</span>
              : <span className="pill alert">Alerta · fuera de ±{fmt(tol, 2)} %</span>}
          </div>
          <p className="small muted">La diferencia solo es válida si los galones de origen están a 60 °F.</p>
        </div>
      </aside>
    </div>
  );
}
