'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { Aps, Pill } from '@/components/ui';
import { conciliar, fmt, fmtS, num } from '@/lib/calculos';
import {
  CHECKLIST, PRODUCTOS_DESPACHO, SECCIONES, densidadCalculada, revisar, type Campo, type Despacho,
} from '@/lib/despacho';
import { actualizarDespacho, crearDespacho } from './acciones';

type Textos = Record<string, string>;

const hoyBogota = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
const ahoraBogota = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit', hour12: false });

function textosIniciales(d?: Despacho): Textos {
  const t: Textos = {};
  for (const s of SECCIONES) for (const c of s.campos) {
    const v = d?.[c.k];
    t[c.k] = v == null ? '' : c.tipo === 'num' ? fmt(Number(v), c.dec ?? 2).replace(/−/g, '-') : String(v);
  }
  if (!d) {
    t.fecha = hoyBogota();
    t.producto = PRODUCTOS_DESPACHO[0];
    t.vigencia_h = '108';
    t.color = 'Transparente';
  }
  return t;
}

export default function Formulario({ inicial }: { inicial?: Despacho }) {
  const router = useRouter();
  const [t, setT] = useState<Textos>(() => textosIniciales(inicial));
  const [chk, setChk] = useState<boolean[]>(() => CHECKLIST.map((_, i) => i < (inicial?.checklist_ok ?? 0)));
  const [papel, setPapel] = useState({ producto_plantilla: inicial?.producto_plantilla ?? '', remision_escrita: inicial?.remision_escrita ?? '' });
  // En un despacho nuevo la densidad sigue al API hasta que alguien la escriba a mano.
  const [densManual, setDensManual] = useState(!!inicial);
  const [error, setError] = useState<string | null>(null);
  const [guardando, empezar] = useTransition();

  const n = (k: string) => num(t[k]);
  const api = n('api');

  function cambiar(c: Campo, v: string) {
    const nuevo = { ...t, [c.k]: v };
    if (c.k === 'api' && !densManual) {
      const a = num(v);
      nuevo.densidad15 = Number.isFinite(a) && a > 0 ? fmt(densidadCalculada(a), 1) : '';
    }
    if (c.k === 'densidad15') setDensManual(true);
    setT(nuevo);
    setError(null);
  }

  // Un borrador con lo escrito, para revisar en vivo con las mismas reglas del servidor.
  const datos = useMemo(() => {
    const out: Record<string, string | number | null> = {};
    for (const s of SECCIONES) for (const c of s.campos) {
      const v = t[c.k].trim();
      out[c.k] = v === '' ? null : c.tipo === 'num' ? num(v) : v;
    }
    out.checklist_ok = chk.filter(Boolean).length;
    out.producto_plantilla = papel.producto_plantilla.trim() || null;
    out.remision_escrita = papel.remision_escrita.trim() || null;
    out.tolerancia = inicial?.tolerancia ?? 0.5;
    return out;
  }, [t, chk, papel, inicial?.tolerancia]);

  const neto = n('lleno_kg') - n('tara_kg');
  const borrador = { ...datos, kg_netos: neto } as unknown as Despacho;
  const listo = [n('galones'), api, neto].every((x) => Number.isFinite(x) && x > 0);
  const alertas = listo ? revisar(borrador) : [];
  const crit = alertas.filter((a) => a.nivel === 'crit');
  const conc = listo ? conciliar(neto, n('galones'), api, borrador.tolerancia) : null;

  const guardar = () => empezar(async () => {
    const malos = SECCIONES.flatMap((s) => s.campos).filter((c) => c.tipo === 'num' && t[c.k].trim() !== '' && isNaN(num(t[c.k])));
    if (malos.length) { setError(`«${malos[0].et}» no es un número.`); return; }
    const r = inicial ? await actualizarDespacho(inicial.id, datos) : await crearDespacho(datos);
    if (!r.ok) { setError(r.error ?? 'No se pudo guardar.'); return; }
    router.push(`/despacho?id=${r.id}`);
  });

  const input = (c: Campo) => {
    const id = 'd-' + c.k;
    const falta = c.doc && t[c.k].trim() === '';
    const malo = c.tipo === 'num' && t[c.k].trim() !== '' && isNaN(num(t[c.k]));
    let control;
    if (c.tipo === 'producto') {
      control = <select id={id} value={t[c.k]} onChange={(e) => cambiar(c, e.target.value)}>{PRODUCTOS_DESPACHO.map((p) => <option key={p}>{p}</option>)}</select>;
    } else if (c.tipo === 'fecha') {
      control = <input id={id} type="date" value={t[c.k]} onChange={(e) => cambiar(c, e.target.value)} />;
    } else if (c.tipo === 'hora') {
      control = <input id={id} type="time" value={t[c.k]} onChange={(e) => cambiar(c, e.target.value)} />;
    } else {
      control = <input id={id} value={t[c.k]} placeholder={c.ph} inputMode={c.tipo === 'num' ? 'decimal' : undefined}
        onChange={(e) => cambiar(c, e.target.value)}
        onBlur={() => { if (c.tipo === 'num') { const x = num(t[c.k]); if (!isNaN(x)) setT((p) => ({ ...p, [c.k]: fmt(x, c.dec ?? 2).replace(/−/g, '-') })); } }} />;
    }
    return (
      <div className="fld" key={c.k}>
        <label htmlFor={id}>
          {c.et}{c.guardar ? ' *' : ''}
          {falta && <span className="falta">falta</span>}
        </label>
        <div className={`inp${malo ? ' bad' : falta ? ' vacio' : ''}`}>
          {control}
          {c.tipo === 'hora' && <button type="button" className="u ahora" onClick={() => cambiar(c, ahoraBogota())}>Ahora</button>}
          {c.unidad && <span className="u">{c.unidad}</span>}
        </div>
        {c.k === 'densidad15' && Number.isFinite(api) && api > 0 && (
          <span className="small muted">
            Calculada del API: {fmt(densidadCalculada(api), 1)} kg/m³{' '}
            {densManual && <button type="button" className="lnk" onClick={() => { setT({ ...t, densidad15: fmt(densidadCalculada(api), 1) }); setDensManual(false); }}>usar</button>}
          </span>
        )}
        {c.k === 'lleno_kg' && Number.isFinite(neto) && neto > 0 && <span className="small muted">Neto: {fmt(neto, 0)} kg</span>}
        {c.nota && c.k !== 'densidad15' && <span className="small muted">{c.nota}</span>}
      </div>
    );
  };

  const hayPapel = !!(inicial?.producto_plantilla || inicial?.remision_escrita);

  return (
    <div className="grid g-form">
      <form className="mod" style={{ gap: 14 }} autoComplete="off" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
        {hayPapel && (
          <div className="panel">
            <div className="panel-h"><h2>Diferencias con la plantilla de papel</h2></div>
            <p className="small muted" style={{ marginBottom: 10 }}>Así quedó escrito en el papel. Corríjalo para que coincida con el registro, o déjelo vacío si el papel ya se rehízo.</p>
            <div className="fgrid">
              {(['producto_plantilla', 'remision_escrita'] as const).map((k) => {
                const ref = k === 'producto_plantilla' ? t.producto : t.remision;
                const distinto = papel[k].trim() !== '' && papel[k].trim() !== ref;
                return (
                  <div className="fld" key={k}>
                    <label htmlFor={'d-' + k}>{k === 'producto_plantilla' ? 'Producto escrito en la plantilla' : 'Remisión escrita a mano'}{distinto && <span className="falta">no coincide</span>}</label>
                    <div className={`inp${distinto ? ' vacio' : ''}`}>
                      <input id={'d-' + k} value={papel[k]} onChange={(e) => setPapel({ ...papel, [k]: e.target.value })} />
                      {distinto && <button type="button" className="u ahora" onClick={() => setPapel({ ...papel, [k]: '' })}>Corregir</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {SECCIONES.map((s) => (
          <fieldset className="panel" key={s.id}>
            <legend className="panel-h"><h2>{s.titulo}</h2>{s.aps.length > 0 && <Aps list={s.aps} />}</legend>
            <div className="fgrid f3">{s.campos.map(input)}</div>
            {s.id === 'veh' && (
              <div className="chk">
                <span className="small muted">Lista de chequeo operativo:</span>
                {CHECKLIST.map((c, i) => (
                  <label key={c}><input type="checkbox" checked={chk[i]} onChange={(e) => setChk(chk.map((x, j) => (j === i ? e.target.checked : x)))} /> {c}</label>
                ))}
              </div>
            )}
          </fieldset>
        ))}
      </form>

      <aside className="panel revision" aria-live="polite">
        <div className="panel-h" style={{ marginBottom: 8 }}><h2>Revisión en vivo</h2></div>
        {conc ? (
          <div className="out-row"><span>Conciliación báscula vs volumen</span><b><span className={`pill ${conc.dentro ? 'ok' : 'alert'}`}>{fmtS(conc.dif, 2)} %</span></b></div>
        ) : <p className="small muted">Escriba pesos, galones y API para conciliar.</p>}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '10px 0' }}>
          <Pill tono={crit.length ? 'alert' : 'ok'}>{crit.length ? `${crit.length} bloquean documentos` : 'Listo para documentos'}</Pill>
          {alertas.length > crit.length && <Pill tono="warn">{alertas.length - crit.length} avisos</Pill>}
        </div>
        {alertas.length > 0 && (
          <ul className="rev-lista">
            {alertas.map((a, i) => <li key={i} className={a.nivel}>{a.texto}</li>)}
          </ul>
        )}
        <p className="small muted">Se puede guardar con campos pendientes; los documentos solo se emiten cuando no quede ninguna alerta roja.</p>
        {error && <p className="small" role="alert" style={{ color: 'var(--alert)' }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" type="button" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : inicial ? 'Guardar cambios' : 'Registrar despacho'}</button>
          <Link className="btn ghost" href={inicial ? `/despacho?id=${inicial.id}` : '/despacho'}>Cancelar</Link>
        </div>
        {inicial?.documentos_generados ? <p className="small muted" style={{ marginTop: 8 }}>Al guardar, los documentos emitidos vuelven a borrador y hay que generarlos de nuevo.</p> : null}
      </aside>
    </div>
  );
}
