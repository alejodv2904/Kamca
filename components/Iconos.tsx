// Iconos de línea (24×24, trazo 1,8) para el menú lateral, la barra superior y la paleta de comandos.
// Sin estado: sirven en servidor y en navegador.

import type { ReactNode } from 'react';

const Svg = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

/** Un icono por módulo, por la ruta de `MODULOS` (lib/roles.ts). */
export const ICONO_MODULO: Record<string, ReactNode> = {
  tablero: <Svg><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></Svg>,
  comercial: <Svg><path d="M3 20h18" /><rect x="5" y="11" width="3.5" height="6" rx="0.8" /><rect x="10.25" y="7" width="3.5" height="10" rx="0.8" /><rect x="15.5" y="4" width="3.5" height="13" rx="0.8" /></Svg>,
  indicadores: <Svg><path d="M3 20h18" /><path d="M5 16l4-5 4 3 6-8" /><path d="M15 6h4v4" /></Svg>,
  compras: <Svg><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /><path d="M9 12h6M9 16h4" /></Svg>,
  transporte: <Svg><path d="M2 7h11v9H2z" /><path d="M13 10h4l3 3v3h-7" /><circle cx="6" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></Svg>,
  recepcion: <Svg><path d="M4 20V10l8-6 8 6v10" /><path d="M9 20v-6h6v6" /></Svg>,
  laboratorio: <Svg><path d="M9 3h6" /><path d="M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3" /><path d="M7 15h10" /></Svg>,
  inventario: <Svg><ellipse cx="12" cy="5" rx="7" ry="2.5" /><path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5" /><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" /></Svg>,
  produccion: <Svg><path d="M3 21V11l5 3V11l5 3V7l8 4v10z" /><path d="M7 18h2M12 18h2M17 18h1" /></Svg>,
  despacho: <Svg><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" /><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5" /></Svg>,
  barcaza: <Svg><path d="M3 15h18l-2.5 4.5h-13z" /><path d="M6 15V9h5v6M13 15v-3h4v3" /><path d="M2 21.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1" /></Svg>,
  documentos: <Svg><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /><path d="M4 7v14h11" /><path d="M10 13h5M10 17h3" /></Svg>,
  flujograma: <Svg><rect x="3" y="3" width="7" height="5" rx="1" /><rect x="14" y="16" width="7" height="5" rx="1" /><path d="M6.5 8v4.5h11V16" /><path d="M15.5 14l2 2 2-2" /></Svg>,
};

export const Icono = {
  buscar: <Svg><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></Svg>,
  persona: <Svg><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></Svg>,
  sol: <Svg><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Svg>,
  luna: <Svg><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></Svg>,
  plegar: <Svg><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /><path d="M15 10l-2 2 2 2" /></Svg>,
  desplegar: <Svg><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /><path d="M13 10l2 2-2 2" /></Svg>,
  supuestos: <Svg><path d="M9 11l2 2 4-4" /><rect x="4" y="4" width="16" height="16" rx="2" /></Svg>,
  reiniciar: <Svg><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" /></Svg>,
  salir: <Svg><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></Svg>,
  chevron: <Svg><path d="M9 6l6 6-6 6" /></Svg>,
  enter: <Svg><path d="M20 5v7a3 3 0 0 1-3 3H5" /><path d="M9 11l-4 4 4 4" /></Svg>,
  menu: <Svg><path d="M4 6h16M4 12h16M4 18h16" /></Svg>,
  cerrar: <Svg><path d="M6 6l12 12M18 6L6 18" /></Svg>,
};
