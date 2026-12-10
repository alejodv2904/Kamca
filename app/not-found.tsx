import Link from 'next/link';

export const metadata = { title: 'Página no encontrada · KAMCA' };

export default function NoEncontrada() {
  return (
    <main className="pantalla-sola">
      <section className="mod estado-vacio">
        <div className="eyebrow">Error 404</div>
        <h1>Esta página no existe</h1>
        <p className="lede">El enlace puede estar mal escrito o el módulo cambió de lugar.</p>
        <div className="acciones"><Link className="btn" href="/tablero">Ir al tablero</Link></div>
      </section>
    </main>
  );
}
