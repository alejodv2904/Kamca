import 'server-only';
import { consultar } from './db';

export type MuestraLab = {
  id: number; origen: 'carrotanque' | 'tanque'; recepcion: number | null; placa: string | null; tanque: string | null;
  tipo_muestra: string; estado: 'en_analisis' | 'terminada'; flash_c: number | null; agua_pct: number | null; densidad15: number | null;
  conforme: number | null; destino: string | null; motivo: string | null; nota: string | null; tomada: string; analizada: string | null;
};

export const muestrasLab = (limite = 30) =>
  consultar<MuestraLab>(
    `SELECT id, origen, recepcion, placa, tanque, tipo_muestra, estado, flash_c, agua_pct, densidad15, conforme, destino, motivo, nota, tomada, analizada
       FROM muestras_lab ORDER BY (estado = 'en_analisis') DESC, COALESCE(analizada, tomada) DESC, id DESC LIMIT ?`, [limite]);

export type Reproceso = {
  id: number; muestra: number; tanque: string; motivo: string; estado: 'abierto' | 'cerrado';
  muestra_cierre: number | null; nota_cierre: string | null; creado: string; cerrado: string | null;
  origen: string; placa: string | null; tanque_muestra: string | null;
};

export const reprocesos = (limite = 30) =>
  consultar<Reproceso>(
    `SELECT r.id, r.muestra, r.tanque, r.motivo, r.estado, r.muestra_cierre, r.nota_cierre, r.creado, r.cerrado,
            m.origen, m.placa, m.tanque AS tanque_muestra
       FROM reprocesos r JOIN muestras_lab m ON m.id = r.muestra
      ORDER BY (r.estado = 'abierto') DESC, r.id DESC LIMIT ?`, [limite]);
