// Los 17 puntos de automatización (AP) de la plataforma.
export const AP: Record<string, string> = {
  AP1: 'Portal de ofertas de pozos',
  AP2: 'Indicadores y calculadora de compra',
  AP3: 'Orden de compra digital',
  AP4: 'Programación de transporte',
  AP5: 'Tiquete digital de origen',
  AP6: 'GPS integrado con alertas',
  AP7: 'Portería con cita y lectura de placa',
  AP8: 'Validación de documentos y sellos',
  AP9: 'Báscula integrada',
  AP10: 'Laboratorio digital',
  AP11: 'Conciliación automática',
  AP12: 'Inventario en línea por tanque',
  AP13: 'Medición de tanques con tablas de aforo',
  AP14: 'Balance de masa y rendimientos',
  AP15: 'Pedidos, cupo y orden de cargue',
  AP16: 'Documentos de un solo registro + factura electrónica',
  AP17: 'Tablero gerencial y alertas',
};

export function tituloAp(k: string): string | undefined {
  if (AP[k]) return `${k} · ${AP[k]}`;
  if (k === 'AP1–AP17') return 'Los 17 puntos de automatización';
  if (k === 'AP') return 'Punto de automatización';
  return undefined;
}
