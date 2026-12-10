// Tema de la interfaz (oscuro por defecto). Puro: lo usan servidor y navegador.
// Se guarda en una cookie para que el servidor pinte <html data-tema="claro"> desde
// el primer byte, sin parpadeo ni script en línea.

export const COOKIE_TEMA = 'kamca-tema';
export type Tema = 'oscuro' | 'claro';

export const leerTema = (valor: string | undefined): Tema => (valor === 'claro' ? 'claro' : 'oscuro');

/** Cambia el tema en la página abierta y lo recuerda un año en este navegador. */
export function aplicarTema(tema: Tema) {
  const raiz = document.documentElement;
  if (tema === 'claro') raiz.dataset.tema = 'claro';
  else delete raiz.dataset.tema;
  document.cookie = `${COOKIE_TEMA}=${tema}; path=/; max-age=31536000; samesite=lax`;
}

// Menú lateral plegado (solo iconos) o abierto. También en cookie, por la misma razón.
export const COOKIE_LATERAL = 'kamca-lateral';
export const leerPlegado = (valor: string | undefined) => valor === 'plegado';
export function guardarPlegado(plegado: boolean) {
  document.cookie = `${COOKIE_LATERAL}=${plegado ? 'plegado' : 'abierto'}; path=/; max-age=31536000; samesite=lax`;
}
