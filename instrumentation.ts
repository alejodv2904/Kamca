// Se ejecuta una vez al arrancar el servidor: deja la base al día sin comandos manuales.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.KAMCA_MIGRAR_AL_ARRANCAR === '0') return;
  const { migrarBase } = await import('./lib/migrar');
  try {
    await migrarBase();
  } catch (e) {
    // No tumba el servidor: la página de ingreso mostrará el error de base si lo hay.
    console.error('[kamca] no se pudieron aplicar las migraciones:', e);
  }
}
