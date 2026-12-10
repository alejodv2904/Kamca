'use client';

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';

/**
 * Texto largo recogido a N líneas, con «más / menos» para leerlo completo.
 * No quita contenido: solo lo compacta hasta que la persona lo pide.
 */
export function Plegable(
  { children, lineas = 1, className = '', como: Tag = 'div', style }:
  { children: ReactNode; lineas?: number; className?: string; como?: ElementType; style?: CSSProperties }
) {
  const ref = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [sobra, setSobra] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => { if (!abierto) setSobra(el.scrollHeight > el.clientHeight + 2); };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [abierto, children]);

  return (
    <Tag className={`plg ${className}${abierto ? ' abierto' : ''}`} style={style}>
      <div ref={ref} className="plg-t" style={abierto ? undefined : { WebkitLineClamp: lineas }}>{children}</div>
      {(sobra || abierto) && (
        <button type="button" className="plg-b" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
          {abierto ? 'menos' : 'más'}
        </button>
      )}
    </Tag>
  );
}

/** Nota explicativa (borde de color) recogida a una línea. */
export function Nota({ tono = '', children, lineas = 1 }: { tono?: '' | 'warn' | 'alert' | 'apn'; children: ReactNode; lineas?: number }) {
  return <Plegable className={`note ${tono}`} lineas={lineas}>{children}</Plegable>;
}
