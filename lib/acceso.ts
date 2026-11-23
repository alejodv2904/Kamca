import 'server-only';

/** Acceso directo (demostración): cuentas visibles en el ingreso, un clic y adentro.
 *  Activo por defecto en desarrollo; en producción solo con KAMCA_ACCESO_DIRECTO=1.
 *  KAMCA_ACCESO_DIRECTO=0 lo apaga siempre. */
export const accesoDirectoActivo = () =>
  process.env.KAMCA_ACCESO_DIRECTO === '1' ||
  (process.env.NODE_ENV !== 'production' && process.env.KAMCA_ACCESO_DIRECTO !== '0');
