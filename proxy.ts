import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_SESION, verificarToken } from './lib/sesion';

// Descarte rápido: sin cookie válida no se renderiza nada del panel. La
// comprobación de verdad (usuario activo, permiso sobre el módulo) la hace
// cada página y cada acción de servidor contra la base de datos.
export async function proxy(request: NextRequest) {
  const sesion = await verificarToken(request.cookies.get(COOKIE_SESION)?.value);
  if (!sesion) {
    // 303: una acción de servidor llega por POST y 307 conservaría el método.
    return NextResponse.redirect(new URL('/login', request.url), 303);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/tablero', '/indicadores', '/compras', '/transporte', '/recepcion', '/laboratorio',
    '/inventario', '/produccion', '/despacho', '/despacho/:path*', '/barcaza', '/documentos', '/flujograma'],
};
