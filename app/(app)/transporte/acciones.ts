'use server';

import { randomBytes, randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { num } from '@/lib/calculos';
import { cifrarClave } from '@/lib/claves';
import { auditar, consultar, consultarUna, ejecutar } from '@/lib/db';
import {
  CEDULA, esTipoDocumento, esTipoNovedad, normalizarSujeto, PLACA, revisarDocumentosViaje, revisarManifiesto,
  TIPOS_DOCUMENTO, TIPOS_NOVEDAD,
} from '@/lib/transporte';
import { permisoEscritura, type Usuario } from '@/lib/usuarios';

// Primer eslabón de la cadena del crudo (KAM-13): el viaje de una mula sale de una orden de
// compra con el transporte programado, y portería registra su llegada a la planta.
// KAM-15: el viaje lleva su manifiesto (transportadora, número, origen y destino). Cada transportadora
// carga sus propios viajes con su usuario; lo que no viene para la planta se rechaza.

type Resultado<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const aNumero = (v: unknown) => (typeof v === 'number' ? v : num(v));
/** Clave de 12 caracteres sin letras que se confunden (0/O, 1/l/I). */
function claveAlAzar() {
  const letras = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(randomBytes(12), (b) => letras[b % letras.length]).join('');
}

/** Hoy en Colombia (AAAA-MM-DD): los vencimientos se cuentan por día calendario de la planta. */
const hoyCo = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });

/** Empresa de quien escribe: la suya si es externo; si es interno, la que eligió en el formulario. */
async function empresaDe(u: Usuario, elegida: unknown): Promise<{ id: number; nombre: string } | null> {
  if (u.rol === 'transportadora') return u.transportadora;
  const id = Number(elegida);
  if (!Number.isInteger(id)) return null;
  return consultarUna<{ id: number; nombre: string }>('SELECT id, nombre FROM transportadoras WHERE id = ? AND activo = 1', [id]);
}

export async function registrarViaje(d: {
  oc: string; placa: string; conductor?: string; cedula?: string;
  manifiesto: string; origen: string; destino: string; transportadora?: number | string;
  galonesOrigen: number | string; apiOrigen: number | string; kgOrigen?: number | string; sellos?: string[];
}): Promise<Resultado<{ id: number }>> {
  const p = await permisoEscritura('viaje');
  if ('error' in p) return { ok: false, error: p.error };
  const oc = await consultarUna<{ estado: number }>('SELECT estado FROM ordenes_compra WHERE id = ?', [String(d.oc ?? '')]);
  if (!oc) return { ok: false, error: 'La orden de compra no existe.' };
  if (oc.estado !== 3) return { ok: false, error: 'La orden de compra todavía no tiene el transporte programado.' };
  const placa = String(d.placa ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (!PLACA.test(placa)) return { ok: false, error: 'Placa inválida (tres letras y tres números, ej. QOO869).' };
  const manifiesto = String(d.manifiesto ?? '').trim().toUpperCase();
  const origen = String(d.origen ?? '').trim().slice(0, 80);
  const errManifiesto = revisarManifiesto({ manifiesto, origen, destino: String(d.destino ?? '') });
  if (errManifiesto) {
    await auditar(p.usuario.id, 'viaje_rechazado', `${placa} manifiesto ${manifiesto}: destino ${String(d.destino ?? '').slice(0, 60)}`);
    return { ok: false, error: errManifiesto };
  }
  // La transportadora carga a nombre de su empresa; logística y comercial la eligen de la lista.
  const empresa = await empresaDe(p.usuario, d.transportadora);
  if (!empresa) return { ok: false, error: 'Elija la empresa transportadora.' };
  const transportadora = empresa.nombre;
  const cedula = normalizarSujeto(d.cedula) || null;
  if (cedula && !CEDULA.test(cedula)) return { ok: false, error: 'Cédula del conductor inválida (solo números, 5 a 12 dígitos).' };
  // Documentos vencidos del vehículo o del conductor: el viaje no se carga.
  const docs = await consultar<{ tipo: string; sujeto: string; vence: string }>(
    'SELECT tipo, sujeto, vence FROM documentos_transporte WHERE transportadora = ? AND sujeto IN (?, ?)', [empresa.id, placa, cedula ?? placa]);
  const errDocs = revisarDocumentosViaje(docs, placa, cedula, hoyCo());
  if (errDocs) {
    await auditar(p.usuario.id, 'viaje_rechazado', `${placa} (${transportadora}): documento vencido`);
    return { ok: false, error: errDocs };
  }
  const repetido = await consultarUna('SELECT 1 FROM viajes WHERE transportadora = ? AND manifiesto = ?', [transportadora, manifiesto]);
  if (repetido) return { ok: false, error: `El manifiesto ${manifiesto} de ${transportadora} ya está registrado.` };
  const gal = aNumero(d.galonesOrigen), api = aNumero(d.apiOrigen);
  const kg = d.kgOrigen === undefined || d.kgOrigen === '' ? null : aNumero(d.kgOrigen);
  if (!(gal > 0 && gal < 20000)) return { ok: false, error: 'Galones del tiquete fuera de rango (1 a 20.000).' };
  if (!(api > 0 && api <= 85)) return { ok: false, error: 'API del tiquete fuera de rango (0–85).' };
  if (kg !== null && !(kg > 0 && kg < 60000)) return { ok: false, error: 'Kilos del tiquete fuera de rango.' };
  const sellos = (Array.isArray(d.sellos) ? d.sellos : []).map((s) => String(s).trim()).filter(Boolean).slice(0, 12);
  if (sellos.some((s) => !/^[A-Za-z0-9-]{3,20}$/.test(s))) return { ok: false, error: 'Revise los números de sello.' };
  if (new Set(sellos).size !== sellos.length) return { ok: false, error: 'Hay sellos repetidos.' };
  const enCurso = await consultarUna('SELECT 1 FROM viajes WHERE placa = ? AND estado <> ?', [placa, 'recibido']);
  if (enCurso) return { ok: false, error: `La mula ${placa} ya tiene un viaje sin recibir.` };

  const g = await ejecutar(
    `INSERT INTO viajes (oc, placa, conductor, conductor_cc, galones_origen, api_origen, kg_origen, sellos, creado_por,
                         transportadora, manifiesto, origen_carga, destino_carga) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [d.oc, placa, String(d.conductor ?? '').trim().slice(0, 80) || null, cedula, gal, api, kg, JSON.stringify(sellos), p.usuario.id,
     transportadora, manifiesto, origen, d.destino]
  );
  const id = Number(g.idInsertado);
  await auditar(p.usuario.id, 'viaje', `#${id} ${placa} ${d.oc} manifiesto ${manifiesto} (${transportadora}): ${gal} gal API ${api}`);
  revalidatePath('/transporte');
  return { ok: true, id };
}

/** Portería: la mula llegó a la planta. */
export async function registrarLlegada(viaje: number): Promise<Resultado> {
  const p = await permisoEscritura('porteria');
  if ('error' in p) return { ok: false, error: p.error };
  if (!Number.isInteger(viaje)) return { ok: false, error: 'Viaje inválido.' };
  const r = await ejecutar(
    `UPDATE viajes SET estado = 'en_planta', llegada = datetime('now'), llegada_por = ? WHERE id = ? AND estado = 'en_ruta'`,
    [p.usuario.id, viaje]
  );
  if (r.filasAfectadas !== 1) return { ok: false, error: 'El viaje no existe o ya llegó.' };
  await auditar(p.usuario.id, 'llegada', `viaje #${viaje}`);
  revalidatePath('/transporte');
  revalidatePath('/recepcion');
  return { ok: true };
}

/** Novedad de un viaje en ruta: varado, desvío, retraso o documentos vencidos.
 *  La transportadora solo puede reportar sobre sus propios viajes. */
export async function registrarNovedad(d: { viaje: number; tipo: string; detalle?: string }): Promise<Resultado> {
  const p = await permisoEscritura('novedad');
  if ('error' in p) return { ok: false, error: p.error };
  if (!Number.isInteger(d.viaje)) return { ok: false, error: 'Viaje inválido.' };
  if (!esTipoNovedad(d.tipo)) return { ok: false, error: 'Tipo de novedad inválido.' };
  const detalle = String(d.detalle ?? '').trim().slice(0, 200);
  if (d.tipo === 'otro' && detalle.length < 5) return { ok: false, error: 'Describa la novedad.' };
  const v = await consultarUna<{ estado: string; transportadora: string | null; placa: string }>(
    'SELECT estado, transportadora, placa FROM viajes WHERE id = ?', [d.viaje]);
  // Un usuario externo solo reporta sobre los viajes de su empresa.
  if (!v || (p.usuario.rol === 'transportadora' && v.transportadora !== p.usuario.transportadora?.nombre)) return { ok: false, error: 'El viaje no existe.' };
  if (v.estado !== 'en_ruta') return { ok: false, error: 'Solo se reportan novedades de viajes en ruta.' };
  await ejecutar('INSERT INTO novedades_viaje (viaje, tipo, detalle, creado_por) VALUES (?,?,?,?)',
    [d.viaje, d.tipo, detalle || null, p.usuario.id]);
  await auditar(p.usuario.id, 'novedad', `viaje #${d.viaje} ${v.placa}: ${TIPOS_NOVEDAD[d.tipo]}${detalle ? ' · ' + detalle : ''}`);
  revalidatePath('/transporte');
  revalidatePath('/tablero');
  return { ok: true };
}

/** Registra o renueva un documento del vehículo (por placa) o del conductor (por cédula).
 *  Si ya existe el mismo tipo para el mismo sujeto, se actualizan el número y la fecha. */
export async function registrarDocumento(d: {
  transportadora?: number | string; tipo: string; sujeto: string; numero?: string; vence: string;
}): Promise<Resultado> {
  const p = await permisoEscritura('documento');
  if ('error' in p) return { ok: false, error: p.error };
  const empresa = await empresaDe(p.usuario, d.transportadora);
  if (!empresa) return { ok: false, error: 'Elija la empresa transportadora.' };
  if (!esTipoDocumento(d.tipo)) return { ok: false, error: 'Tipo de documento inválido.' };
  const sujeto = normalizarSujeto(d.sujeto);
  const deVehiculo = TIPOS_DOCUMENTO[d.tipo].de === 'vehiculo';
  if (deVehiculo ? !PLACA.test(sujeto) : !CEDULA.test(sujeto)) {
    return { ok: false, error: deVehiculo ? 'Placa inválida (tres letras y tres números, ej. QOO869).' : 'Cédula inválida (solo números, 5 a 12 dígitos).' };
  }
  const vence = String(d.vence ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(vence) || Number.isNaN(Date.parse(vence))) return { ok: false, error: 'Fecha de vencimiento inválida.' };
  const numero = String(d.numero ?? '').trim().slice(0, 40) || null;
  await ejecutar(
    `INSERT INTO documentos_transporte (transportadora, tipo, sujeto, numero, vence, creado_por) VALUES (?,?,?,?,?,?)
     ON CONFLICT (transportadora, tipo, sujeto) DO UPDATE SET numero = excluded.numero, vence = excluded.vence,
       ejemplo = 0, creado_por = excluded.creado_por, creado = datetime('now')`,
    [empresa.id, d.tipo, sujeto, numero, vence, p.usuario.id]);
  await auditar(p.usuario.id, 'documento_transporte', `${empresa.nombre}: ${TIPOS_DOCUMENTO[d.tipo].nombre} ${sujeto} vence ${vence}`);
  revalidatePath('/transporte');
  revalidatePath('/tablero');
  return { ok: true };
}

/** Registra una empresa transportadora (logística, gerencia, admin). */
export async function crearTransportadora(d: { nombre: string; nit?: string; contacto?: string }): Promise<Resultado> {
  const p = await permisoEscritura('transportadoras');
  if ('error' in p) return { ok: false, error: p.error };
  const nombre = String(d.nombre ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (nombre.length < 3) return { ok: false, error: 'Escriba el nombre de la empresa.' };
  const nit = String(d.nit ?? '').trim().slice(0, 20) || null;
  if (nit && !/^[0-9.]{5,15}(-[0-9])?$/.test(nit)) return { ok: false, error: 'NIT inválido (ej. 900123456-7).' };
  const ya = await consultarUna('SELECT 1 FROM transportadoras WHERE lower(nombre) = lower(?)', [nombre]);
  if (ya) return { ok: false, error: `${nombre} ya está registrada.` };
  await ejecutar('INSERT INTO transportadoras (nombre, nit, contacto) VALUES (?,?,?)',
    [nombre, nit, String(d.contacto ?? '').trim().slice(0, 80) || null]);
  await auditar(p.usuario.id, 'transportadora', `alta de ${nombre}`);
  revalidatePath('/transporte');
  return { ok: true };
}

/** Crea el usuario de una transportadora con una clave al azar que se muestra una sola vez.
 *  La clave no se guarda en ningún lado: solo su hash. */
export async function crearUsuarioTransportadora(d: { transportadora: number | string; correo: string; nombre: string }): Promise<Resultado<{ clave: string }>> {
  const p = await permisoEscritura('transportadoras');
  if ('error' in p) return { ok: false, error: p.error };
  const empresa = await consultarUna<{ id: number; nombre: string }>('SELECT id, nombre FROM transportadoras WHERE id = ? AND activo = 1', [Number(d.transportadora)]);
  if (!empresa) return { ok: false, error: 'Elija la empresa transportadora.' };
  const correo = String(d.correo ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 120) return { ok: false, error: 'Correo inválido.' };
  const nombre = String(d.nombre ?? '').trim().slice(0, 80);
  if (nombre.length < 3) return { ok: false, error: 'Escriba el nombre de la persona.' };
  if (await consultarUna('SELECT 1 FROM usuarios WHERE correo = ?', [correo])) return { ok: false, error: 'Ya hay un usuario con ese correo.' };
  const clave = claveAlAzar();
  await ejecutar('INSERT INTO usuarios (id, correo, nombre, rol, clave_hash, transportadora) VALUES (?,?,?,?,?,?)',
    [randomUUID(), correo, nombre, 'transportadora', await cifrarClave(clave), empresa.id]);
  await auditar(p.usuario.id, 'usuario_transportadora', `${correo} de ${empresa.nombre}`);
  revalidatePath('/transporte');
  return { ok: true, clave };
}

/** Activa o desactiva el usuario de una transportadora (por ejemplo, si la persona sale de la empresa). */
export async function activarUsuarioTransportadora(d: { usuario: string; activo: boolean }): Promise<Resultado> {
  const p = await permisoEscritura('transportadoras');
  if ('error' in p) return { ok: false, error: p.error };
  const r = await ejecutar("UPDATE usuarios SET activo = ? WHERE id = ? AND rol = 'transportadora'", [d.activo ? 1 : 0, String(d.usuario ?? '')]);
  if (r.filasAfectadas !== 1) return { ok: false, error: 'El usuario no existe.' };
  await auditar(p.usuario.id, d.activo ? 'usuario_activado' : 'usuario_desactivado', String(d.usuario));
  revalidatePath('/transporte');
  return { ok: true };
}

/** Nueva clave para el usuario de una transportadora (la olvidó o hay que cambiarla). Se muestra una sola vez. */
export async function nuevaClaveTransportadora(usuario: string): Promise<Resultado<{ clave: string }>> {
  const p = await permisoEscritura('transportadoras');
  if ('error' in p) return { ok: false, error: p.error };
  const clave = claveAlAzar();
  const r = await ejecutar("UPDATE usuarios SET clave_hash = ? WHERE id = ? AND rol = 'transportadora'", [await cifrarClave(clave), String(usuario ?? '')]);
  if (r.filasAfectadas !== 1) return { ok: false, error: 'El usuario no existe.' };
  await auditar(p.usuario.id, 'clave_nueva', String(usuario));
  return { ok: true, clave };
}
