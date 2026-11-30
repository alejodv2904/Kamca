// Tema de la interfaz (oscuro por defecto). Se guarda en una cookie para que el
// servidor pinte la página ya con el tema elegido, sin parpadeo al cargar.
export type Tema = 'oscuro' | 'claro';
export const COOKIE_TEMA = 'kamca_tema';
export const leerTema = (valor: string | undefined): Tema => (valor === 'claro' ? 'claro' : 'oscuro');
