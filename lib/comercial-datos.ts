import 'server-only';
import { consultar } from './db';

export type Nominacion = {
  id: number; cliente: string; producto: string; cantidad_bl: number; desde: string; hasta: string;
  estado: string; referencia: string | null; nota: string | null; ejemplo: number; creado: string;
};

/** Pendientes primero (por fecha de inicio), luego las cerradas más recientes. */
export const nominaciones = (limite = 60) => consultar<Nominacion>(`
  SELECT id, cliente, producto, cantidad_bl, desde, hasta, estado, referencia, nota, ejemplo, creado
    FROM nominaciones
   ORDER BY estado IN ('cumplida','cancelada'), CASE WHEN estado IN ('cumplida','cancelada') THEN '' ELSE desde END, id DESC
   LIMIT ?`, [limite]);
