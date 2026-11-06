'use client';

import { useEffect, useRef } from 'react';

/**
 * Globo flotante para cualquier elemento con `data-tip="…"` (admite <b>).
 * El texto lo escribe el propio código de la plataforma, nunca el usuario.
 */
export function Tooltips() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tip = ref.current!;
    const ocultar = () => { tip.hidden = true; };
    const mostrar = (html: string, x: number, y: number) => {
      tip.innerHTML = html;
      tip.hidden = false;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      let left = x + 14, top = y - h - 10;
      if (left + w > innerWidth - 8) left = x - w - 14;
      if (left < 8) left = 8;
      if (top < 8) top = y + 16;
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    };
    const sobre = (e: MouseEvent) => {
      const t = (e.target as Element).closest<HTMLElement>('[data-tip]');
      if (t) mostrar(t.dataset.tip!, e.clientX, e.clientY);
      else if (!(e.target as Element).closest('.chart-wrap,.spark')) ocultar();
    };
    document.addEventListener('mouseover', sobre);
    document.addEventListener('mousemove', sobre);
    document.addEventListener('scroll', ocultar, true);
    return () => {
      document.removeEventListener('mouseover', sobre);
      document.removeEventListener('mousemove', sobre);
      document.removeEventListener('scroll', ocultar, true);
    };
  }, []);

  return <div className="tip" ref={ref} hidden />;
}

/** Para gráficas hechas en React: muestra el globo a mano. */
export function mostrarGlobo(html: string, x: number, y: number) {
  const tip = document.querySelector<HTMLElement>('.tip');
  if (!tip) return;
  tip.innerHTML = html;
  tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  let left = x + 14, top = y - h - 10;
  if (left + w > innerWidth - 8) left = x - w - 14;
  if (left < 8) left = 8;
  if (top < 8) top = y + 16;
  tip.style.left = left + 'px';
  tip.style.top = top + 'px';
}
export function ocultarGlobo() {
  const tip = document.querySelector<HTMLElement>('.tip');
  if (tip) tip.hidden = true;
}
