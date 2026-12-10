// Manifiesto de carga y novedades en ruta (KAM-15). Puro: lo usan servidor y navegador.
//
// De la visita a planta (10-DIC-2026): las transportadoras reportaban mulas que no eran de KAMCA
// o que no venían a Mamonal, y ubicaciones falsas; con eso se rechazaban nominaciones que sí se
// podían cumplir. Regla acordada: lo que no viene para la planta no se puede cargar.

/** El único destino que acepta la plataforma. */
export const DESTINO_PLANTA = 'Planta KAMCA · Mamonal, Cartagena';

/** Destinos que ofrece el formulario: el de la planta y «otro», que el servidor rechaza con explicación. */
export const DESTINOS = [DESTINO_PLANTA, 'Otro destino'] as const;

export const TIPOS_NOVEDAD = {
  varado: 'Vehículo varado',
  desvio: 'Desvío del corredor de ruta',
  retraso: 'Retraso frente a la cita',
  documentos: 'Documentos vencidos',
  otro: 'Otra novedad',
} as const;
export type TipoNovedad = keyof typeof TIPOS_NOVEDAD;

export const esTipoNovedad = (t: unknown): t is TipoNovedad =>
  typeof t === 'string' && Object.prototype.hasOwnProperty.call(TIPOS_NOVEDAD, t);

/** Número de manifiesto: letras, números y guiones, de 3 a 30 caracteres. */
export const MANIFIESTO = /^[A-Za-z0-9-]{3,30}$/;

/** Revisa el manifiesto antes de crear el viaje. Devuelve el error o null si está bien. */
export function revisarManifiesto(d: { manifiesto: string; origen: string; destino: string }): string | null {
  if (!MANIFIESTO.test(d.manifiesto)) return 'Número de manifiesto inválido (3 a 30 letras, números o guiones).';
  if (d.origen.length < 3) return 'Indique el origen de la carga (campo o pozo).';
  if (d.destino !== DESTINO_PLANTA) {
    return 'Este viaje no tiene como destino la planta KAMCA en Mamonal: no se puede reportar aquí. ' +
      'Solo se cargan los vehículos que vienen para la planta.';
  }
  return null;
}
