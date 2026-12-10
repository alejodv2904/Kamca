-- KAM-11: mediciones del «Reporte inventarios tanques 09-DIC-2026» (dato real de Kamca).
-- Las cifras de barriles y toneladas son las del Excel, no las recalculadas; verificar-calculos.mjs
-- comprueba que lib/inventario.ts da lo mismo. La hoja resumen del Excel lleva la fecha 08/12/2026
-- aunque el archivo es del 09-DIC: se usa 09/12 (por confirmar). Sin turno: es un dato importado.
-- La demo reinicia estas filas junto con las demás semillas (ver demo-acciones.ts).
INSERT INTO mediciones_tanque (tanque, fecha, turno, altura_mm, agua_mm, api, temp_f, vcf, bbl_brutos, bbl_netos, toneladas, origen) VALUES
 ('101', '2026-12-09', NULL,  2080,  0, 17,   140, 0.9678, 959.51, 928.61, 140.593018644213,  'excel_09dic'),
 ('102', '2026-12-09', NULL,  1830,  0, 24,    90, 0.9873, 842.48, 831.78, 120.263803100175,  'excel_09dic'),
 ('103', '2026-12-09', NULL,   300, 10, 53,    86, 0.9831,  21.13,  20.77,   2.53102817216002, 'excel_09dic'),
 ('104', '2026-12-09', NULL,  3787, 80, 51,    92, 0.9803, 273.64, 268.25,  33.0471274229995,  'excel_09dic'),
 ('105', '2026-12-09', NULL,   603, 10, 50.1,  86, 0.9846,  43.53,  42.86,   5.30631681001291, 'excel_09dic'),
 ('111', '2026-12-09', NULL, 10118,  0, 20.1, 180, 0.9503, 743.75, 706.79, 104.820939550359,  'excel_09dic'),
 ('112', '2026-12-09', NULL,   384,  0, 21,   150, 0.9625,  28.24,  27.18,   4.00715795487267, 'excel_09dic');
