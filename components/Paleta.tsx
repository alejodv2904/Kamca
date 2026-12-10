'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icono } from './Iconos';

export type Comando = { id: string; grupo: string; nombre: string; icono: ReactNode; atajo?: string; ir?: string; hacer?: () => void };

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Paleta de comandos (Ctrl/⌘ + K): saltar a un módulo o ejecutar una acción escribiendo. */
export function Paleta({ comandos, cerrar }: { comandos: Comando[]; cerrar: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const lista = useRef<HTMLUListElement>(null);

  const vistos = useMemo(() => {
    const t = sinTildes(q.trim());
    return t ? comandos.filter((c) => sinTildes(c.nombre + ' ' + c.grupo).includes(t)) : comandos;
  }, [q, comandos]);

  useEffect(() => { setSel(0); }, [q]);
  useEffect(() => {
    lista.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  const ejecutar = (c: Comando | undefined) => {
    if (!c) return;
    cerrar();
    if (c.ir) router.push(c.ir);
    else c.hacer?.();
  };

  let grupoAnt = '';
  return (
    <>
      <div className="pal-bg" onClick={cerrar} />
      <div className="pal" role="dialog" aria-modal="true" aria-label="Buscar módulo o acción">
        <div className="pal-in">
          {Icono.buscar}
          <input
            autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar módulo o acción…"
            role="combobox" aria-expanded="true" aria-controls="pal-lista" aria-activedescendant={vistos[sel] ? 'pal-' + vistos[sel].id : undefined}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, vistos.length - 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              else if (e.key === 'Enter') { e.preventDefault(); ejecutar(vistos[sel]); }
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <ul className="pal-lista" id="pal-lista" role="listbox" ref={lista}>
          {vistos.length === 0 && <li className="pal-vacio">Nada coincide con «{q}».</li>}
          {vistos.map((c, i) => {
            const cab = c.grupo !== grupoAnt ? c.grupo : null;
            grupoAnt = c.grupo;
            return (
              <li key={c.id} role="presentation">
                {cab && <div className="pal-g">{cab}</div>}
                <div
                  id={'pal-' + c.id} role="option" aria-selected={i === sel} className="pal-i"
                  onMouseMove={() => setSel(i)} onClick={() => ejecutar(c)}
                >
                  <span className="pal-ic">{c.icono}</span>
                  <span className="pal-n">{c.nombre}</span>
                  {c.atajo && <span className="pal-a">{c.atajo}</span>}
                  <span className="pal-e">{Icono.enter}</span>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="pal-pie"><span><kbd>↑</kbd><kbd>↓</kbd> moverse</span><span><kbd>↵</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span></div>
      </div>
    </>
  );
}
