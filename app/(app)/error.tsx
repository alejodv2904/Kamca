'use client';

import Link from 'next/link';
import { useEffect } from 'react';

// Si un módulo falla, se queda el menú y la barra superior; solo el contenido muestra el aviso.
export default function ErrorModulo({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <section className="mod estado-vacio" role="alert">
      <div className="eyebrow">Algo no salió bien</div>
      <h1>No se pudo cargar este módulo</h1>
      <p className="lede">Puede ser un corte momentáneo con la base de datos. Intente de nuevo; si sigue igual, vuelva al tablero.</p>
      <div className="acciones">
        <button className="btn" type="button" onClick={() => retry()}>Intentar de nuevo</button>
        <Link className="btn ghost" href="/tablero">Ir al tablero</Link>
      </div>
      {error.digest && <p className="small muted">Referencia: <span className="mono">{error.digest}</span></p>}
    </section>
  );
}
