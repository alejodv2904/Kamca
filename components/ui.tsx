import Link from 'next/link';
import type { ReactNode } from 'react';
import { tituloAp } from '@/lib/ap';
import { Plegable } from './Plegable';

export { Nota, Plegable } from './Plegable';

// Piezas visuales compartidas. Sin estado: sirven en servidor y en navegador.

export const Ap = ({ k, style }: { k: string; style?: React.CSSProperties }) => (
  <span className="ap" title={tituloAp(k)} style={style}>{k}</span>
);

export const Aps = ({ list }: { list: string[] }) => (
  <span className="aps">{list.map((a) => <Ap key={a} k={a} />)}</span>
);

export const Ejemplo = ({ children = 'ejemplo' }: { children?: ReactNode }) => <span className="tag-ej">{children}</span>;
export const Real = ({ children = 'real' }: { children?: ReactNode }) => <span className="tag-real">{children}</span>;
export const PorConectar = ({ children = '[por conectar]' }: { children?: ReactNode }) => <span className="pc">{children}</span>;

export type Tono = 'ok' | 'warn' | 'alert' | 'neutral' | 'info';
export const Pill = ({ tono, children }: { tono: Tono; children: ReactNode }) => (
  <span className={`pill ${tono}`}>{children}</span>
);

export function Cabecera(
  { eyebrow, titulo, aps, extra, children }:
  { eyebrow: string; titulo: string; aps?: string[]; extra?: ReactNode; children?: ReactNode }
) {
  return (
    <header className="mod-head">
      <div className="mh-row">
        <div className="mh-t">
          <div className="eyebrow">{eyebrow}</div>
          <h1>{titulo}</h1>
        </div>
        {aps && <Aps list={aps} />}
        {extra && <div className="mh-x">{extra}</div>}
      </div>
      {children && <Plegable className="lede" lineas={1}>{children}</Plegable>}
    </header>
  );
}

export type Severidad = 'crit' | 'warn' | 'info';
const ETIQUETA_SEV: Record<Severidad, string> = { crit: 'Crítica', warn: 'Advertencia', info: 'Por confirmar' };

export function Alerta(
  { sev, etiqueta, titulo, detalle, aps, enlace }:
  { sev: Severidad; etiqueta?: string; titulo: string; detalle: string; aps?: string[]; enlace?: { href: string; texto: string } }
) {
  return (
    <div className={`al ${sev}`}>
      <div className="body">
        <span className={`sev ${sev}`}>{etiqueta ?? ETIQUETA_SEV[sev]}</span>
        <div className="t">{titulo}</div>
        <Plegable className="d" lineas={1}>{detalle}</Plegable>
      </div>
      <div className="act">
        {aps && <Aps list={aps} />}
        {enlace && <Link href={enlace.href}>{enlace.texto}</Link>}
      </div>
    </div>
  );
}
