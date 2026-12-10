import type { ReactNode } from 'react';

// Campos de formulario compartidos por las pantallas de captura. Sin estado.

export function Campo({ id, etiqueta, valor, onChange, unidad, decimal, placeholder, ayuda }: {
  id: string; etiqueta: ReactNode; valor: string; onChange: (v: string) => void;
  unidad?: string; decimal?: boolean; placeholder?: string; ayuda?: ReactNode;
}) {
  return (
    <div className="fld">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="inp">
        <input id={id} value={valor} placeholder={placeholder} inputMode={decimal ? 'decimal' : undefined} autoComplete="off"
          onChange={(e) => onChange(e.target.value)} />
        {unidad && <span className="u">{unidad}</span>}
      </div>
      {ayuda && <span className="small muted">{ayuda}</span>}
    </div>
  );
}

export function Selector({ id, etiqueta, valor, onChange, opciones }: {
  id: string; etiqueta: ReactNode; valor: string; onChange: (v: string) => void; opciones: { v: string; t: string }[];
}) {
  return (
    <div className="fld">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="inp"><select id={id} value={valor} onChange={(e) => onChange(e.target.value)}>
        {opciones.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
      </select></div>
    </div>
  );
}

/** Respuesta del servidor junto al botón (éxito o el error que devolvió la acción). */
export const Aviso = ({ r }: { r: { ok: boolean; texto: string } | null }) =>
  r ? <span className="small" role="status" style={{ marginLeft: 10, color: r.ok ? 'var(--ok)' : 'var(--alert)' }}>{r.texto}</span> : null;
