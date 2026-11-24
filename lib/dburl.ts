/** URL de la base. Con KAMCA_DB_URL apunta a Turso; si no, un archivo local.
 *  En Vercel el disco del proyecto es de solo lectura: sin base remota se usa /tmp
 *  (temporal, por instancia: sirve para demostración, no conserva datos). */
export function urlBase(): string {
  const explicita = process.env.KAMCA_DB_URL?.trim();
  if (explicita) return explicita;
  return process.env.VERCEL ? 'file:/tmp/kamca.sqlite' : 'file:data/kamca.sqlite';
}
