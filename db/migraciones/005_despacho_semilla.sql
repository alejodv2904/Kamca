-- Datos completos del despacho de ejemplo del 30/09/2026, tal como quedaron en la
-- plantilla de papel: cinco casillas vacías (hora y operador de báscula, densidad a
-- 15 °C, precinto, código SICOM), producto escrito «NAFTA», remisión escrita «684»
-- y hora de salida sin confirmar. «Reiniciar demo» vuelve a aplicar este archivo.
UPDATE despachos SET
  orden_cargue = '30037602', cliente = 'Quimsam Químicos SAS', cliente_nit = '901020959-1',
  destino = 'Bogotá, Calle 64 #112C-04',
  producto_plantilla = 'NAFTA', remision_escrita = '684',
  placa = 'QOO-869', placa_tanque = 'R-75581', transportadora = 'Gayco SAS',
  conductor = 'A. Ospina', conductor_cc = '79.667.***', hora_ingreso = '10:43', checklist_ok = 6,
  tara_kg = 18920, lleno_kg = 52070, hora_pesaje = NULL, operador_bascula = NULL,
  temp_f = 89, color = 'Transparente', densidad15 = NULL,
  hora_inicio_cargue = '11:00', hora_fin_cargue = '11:45', operador_cargue = 'Carmelo Pájaro',
  hora_contramuestra = '11:40', responsable_muestra = 'Diego Beltrán Serrano', precinto = NULL,
  sellos = '20381930–20381934', vigencia_h = 108, hora_salida = NULL, codigo_sicom = NULL,
  supervisor = 'D. Beltrán Serrano', analista_calidad = 'G. Cervantes', representante = 'R. Rojas Rubiano',
  tolerancia = 0.5
WHERE fecha = '2026-09-30' AND remision = '654';
