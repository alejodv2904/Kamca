'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/** Al llegar a «#ancla», abre la sección plegada que la contiene y la trae a la vista. */
export default function AbrirAncla() {
  const ruta = usePathname();
  useEffect(() => {
    const abrir = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      for (let p: HTMLElement | null = el; p; p = p.parentElement) if (p instanceof HTMLDetailsElement) p.open = true;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) el.focus({ preventScroll: true });
    };
    const t = setTimeout(abrir, 60);
    // Next cambia el «#» con pushState, que no dispara «hashchange»: se escucha también el clic.
    const clic = (e: MouseEvent) => { if ((e.target as Element).closest?.('a[href*="#"]')) setTimeout(abrir, 30); };
    window.addEventListener('hashchange', abrir);
    document.addEventListener('click', clic);
    return () => { clearTimeout(t); window.removeEventListener('hashchange', abrir); document.removeEventListener('click', clic); };
  }, [ruta]);
  return null;
}
