'use client';

import { useState, useTransition } from 'react';
import { avanzarOrden } from './acciones';

export default function BotonOrden({ id, texto, primario }: { id: string; texto: string; primario: boolean }) {
  const [pendiente, empezar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button className={`btn sm${primario ? '' : ' ghost'}`} disabled={pendiente}
        onClick={() => empezar(async () => { const r = await avanzarOrden(id); setError(r.ok ? null : r.error ?? 'Error'); })}>
        {pendiente ? '…' : texto}
      </button>
      {error && <div className="small" style={{ color: 'var(--alert)' }} role="alert">{error}</div>}
    </>
  );
}
