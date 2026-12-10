'use client';

// Último recurso: falla el diseño raíz. Lleva su propio <html> y estilos mínimos,
// porque aquí no se cargan los globales.
export default function ErrorGlobal({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0e1418', color: '#e5ecef', font: '15px/1.5 system-ui, sans-serif' }}>
        <title>Error · KAMCA</title>
        <div style={{ maxWidth: 440, padding: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: 24, margin: '0 0 8px' }}>La plataforma no pudo abrir</h1>
          <p style={{ color: '#8a99a2', margin: '0 0 20px' }}>Intente de nuevo en unos segundos.</p>
          <button type="button" onClick={() => retry()} style={{ background: '#e5ecef', color: '#0e1418', border: 0, borderRadius: 5, padding: '9px 16px', fontWeight: 600, cursor: 'pointer' }}>
            Intentar de nuevo
          </button>
          {error.digest && <p style={{ color: '#6b7b84', fontSize: 12, marginTop: 16 }}>Referencia: {error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
