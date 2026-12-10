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

// ---------- Documentos de vehículos y conductores (portal de transportadoras) ----------

/** Documentos con vencimiento. `de`: si se identifican por la placa o por la cédula del conductor. */
export const TIPOS_DOCUMENTO = {
  soat: { nombre: 'SOAT', de: 'vehiculo' },
  tecnomecanica: { nombre: 'Revisión técnico-mecánica', de: 'vehiculo' },
  poliza: { nombre: 'Póliza de hidrocarburos', de: 'vehiculo' },
  licencia: { nombre: 'Licencia de conducción', de: 'conductor' },
  mercancias_peligrosas: { nombre: 'Curso de mercancías peligrosas', de: 'conductor' },
} as const;
export type TipoDocumento = keyof typeof TIPOS_DOCUMENTO;

export const esTipoDocumento = (t: unknown): t is TipoDocumento =>
  typeof t === 'string' && Object.prototype.hasOwnProperty.call(TIPOS_DOCUMENTO, t);

/** Días antes del vencimiento en que la plataforma empieza a avisar. */
export const DIAS_AVISO = 15;

/** Placa: tres letras y tres números (ej. QOO869). Cédula: 5 a 12 dígitos. */
export const PLACA = /^[A-Z]{3}[0-9]{3}$/;
export const CEDULA = /^[0-9]{5,12}$/;
export const normalizarSujeto = (s: unknown) => String(s ?? '').toUpperCase().replace(/[\s.-]/g, '');

export type EstadoDocumento = 'vencido' | 'por_vencer' | 'vigente';

/** Días que faltan entre dos fechas AAAA-MM-DD (negativo si ya pasó). */
export function diasHasta(vence: string, hoy: string): number {
  return Math.round((Date.parse(vence + 'T00:00:00Z') - Date.parse(hoy + 'T00:00:00Z')) / 86400_000);
}

/** Vence el mismo día: todavía vale ese día; al siguiente ya está vencido. */
export function estadoDocumento(vence: string, hoy: string): EstadoDocumento {
  const d = diasHasta(vence, hoy);
  return d < 0 ? 'vencido' : d <= DIAS_AVISO ? 'por_vencer' : 'vigente';
}

/** Revisa los documentos del vehículo y del conductor antes de cargar el viaje.
 *  Devuelve el error (documento vencido) o null. Un documento que no está registrado no bloquea:
 *  la empresa los va cargando. */
export function revisarDocumentosViaje(
  docs: { tipo: string; sujeto: string; vence: string }[], placa: string, cedula: string | null, hoy: string,
): string | null {
  const vencidos = docs.filter((d) => esTipoDocumento(d.tipo)
    && (d.sujeto === placa || (cedula != null && d.sujeto === cedula))
    && estadoDocumento(d.vence, hoy) === 'vencido');
  if (!vencidos.length) return null;
  const lista = vencidos.map((d) => `${TIPOS_DOCUMENTO[d.tipo as TipoDocumento].nombre} de ${d.sujeto} (venció el ${d.vence.split('-').reverse().join('/')})`);
  return `No se puede cargar el viaje: ${lista.join('; ')}. Renueve el documento y actualícelo en la plataforma.`;
}

