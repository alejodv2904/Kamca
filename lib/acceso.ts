import 'server-only';

/** Acceso directo (demostración): cuentas visibles en el ingreso, un clic y adentro.
 *  Activo siempre; KAMCA_ACCESO_DIRECTO=0 lo apaga. */
export const accesoDirectoActivo = () => process.env.KAMCA_ACCESO_DIRECTO !== '0';
