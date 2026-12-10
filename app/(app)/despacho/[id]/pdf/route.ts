import { consultarUna } from '@/lib/db';
import { despachoPorId } from '@/lib/datos';
import { criticas, revisar } from '@/lib/despacho';
import { pdfDespacho } from '@/lib/pdf-despacho';
import { puedeVer } from '@/lib/roles';
import { usuarioActual } from '@/lib/usuarios';

/** PDF con remisión, guía y certificado. Sin emitir (o con alertas) sale marcado «BORRADOR». */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await usuarioActual();
  if (!u) return new Response('Sesión vencida. Ingrese de nuevo.', { status: 401 });
  if (!puedeVer(u.rol, 'despacho')) return new Response('Su rol no puede ver despachos.', { status: 403 });
  const { id } = await params;
  const d = /^\d+$/.test(id) ? await despachoPorId(Number(id)) : null;
  if (!d) return new Response('El despacho no existe.', { status: 404 });

  const otra = await consultarUna('SELECT 1 FROM despachos WHERE remision = ? AND id <> ?', [d.remision, d.id]);
  const alertas = revisar(d, { remisionRepetida: !!otra });
  const borrador = !d.documentos_generados || criticas(alertas).length > 0;
  const bytes = await pdfDespacho(d, alertas, borrador);
  const nombre = `${borrador ? 'borrador-' : ''}despacho-${d.fecha}-remision-${d.remision}.pdf`.replace(/[^\w.-]/g, '_');
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${nombre}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
