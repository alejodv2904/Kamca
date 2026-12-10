// Contrasta lib/calculos.ts con las cifras que dio el prototipo original.
import { calc, PARAMETROS_EJEMPLO, DR, conciliar, fmt } from '../lib/calculos.ts';
const ok = (n, c) => { console.log((c ? 'OK   ' : 'FALLA') + ' ' + n); if (!c) process.exitCode = 1; };
ok('margen ≈ 7,8892', Math.abs(calc(PARAMETROS_EJEMPLO).margen - 7.889220425) < 1e-6);
ok('DR(17,3) ≈ 0,9509', Math.abs(DR(17.3) - 0.9509) < 1e-4);
const c = conciliar(33150, 11260, 50, 0.5);
ok('despacho 30/09 ≈ −0,24 %', fmt(c.dif, 2) === '−0,24');
ok('merma 0,1 % ≈ US$ 22,80', fmt(calc(PARAMETROS_EJEMPLO).merma, 2) === '22,80' || console.log(fmt(calc(PARAMETROS_EJEMPLO).merma, 2)));

// ---------- permisos por rol (KAM-14) ----------
import { puedeVer, puedeEscribir, ROLES, MODULOS, inicioDe } from '../lib/roles.ts';
ok('roles operador y porteria existen', ROLES.includes('operador') && ROLES.includes('porteria'));
ok('operador mide tanques, no guarda análisis ni balances', puedeEscribir('operador', 'medicion') && !puedeEscribir('operador', 'laboratorio') && !puedeEscribir('operador', 'balance'));
ok('operador ve inventario y laboratorio, no compras ni despacho', puedeVer('operador', 'inventario') && puedeVer('operador', 'laboratorio') && !puedeVer('operador', 'compras') && !puedeVer('operador', 'despacho'));
ok('porteria registra vehículos, no genera documentos de despacho', puedeEscribir('porteria', 'porteria') && !puedeEscribir('porteria', 'despacho') && !puedeEscribir('porteria', 'recepcion'));
ok('porteria ve recepción y despacho, no inventario ni laboratorio', puedeVer('porteria', 'recepcion') && puedeVer('porteria', 'despacho') && !puedeVer('porteria', 'inventario') && !puedeVer('porteria', 'laboratorio'));
ok('todos los roles internos ven tablero y flujograma', ROLES.filter((r) => r !== 'transportadora').every((r) => puedeVer(r, 'tablero') && puedeVer(r, 'flujograma')));
// ---------- transportadoras (KAM-15, visita a planta 10-DIC) ----------
ok('transportadora: solo Transporte; registra viajes y novedades', ROLES.includes('transportadora')
  && MODULOS.filter((m) => puedeVer('transportadora', m[0])).map((m) => m[0]).join() === 'transporte'
  && puedeEscribir('transportadora', 'viaje') && puedeEscribir('transportadora', 'novedad')
  && !puedeEscribir('transportadora', 'porteria') && !puedeEscribir('transportadora', 'recepcion'));
ok('transportadora entra por Transporte; los internos por Tablero', inicioDe('transportadora') === '/transporte' && inicioDe('operador') === '/tablero');
ok('solo gerencia/admin aprueban OC y reinician la demo', ROLES.filter((r) => puedeEscribir(r, 'oc_aprobar') || puedeEscribir(r, 'demo_reiniciar')).join() === 'admin,gerencia');
ok('cada módulo lo ve algún rol', MODULOS.every((m) => ROLES.some((r) => puedeVer(r, m[0]))));

// ---------- inventario de tanques (KAM-11): cifras del «Reporte inventarios tanques 09-DIC-2026» ----------
import { createClient } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { calcularMedicion, vcf, alturaMaxima, sondaAMm, redondear, barrilesPorTonelada } from '../lib/inventario.ts';

const mem = createClient({ url: ':memory:' });
for (const f of readdirSync('db/migraciones').filter((x) => x.endsWith('.sql')).sort()) {
  await mem.executeMultiple(readFileSync(`db/migraciones/${f}`, 'utf8'));
}
const metodos = Object.fromEntries((await mem.execute('SELECT id, metodo_agua FROM tanques')).rows.map((r) => [r.id, r.metodo_agua]));
const aforos = Object.fromEntries((await mem.execute('SELECT tanque, mm_inicial, paso_mm, bbl FROM aforo_tanque')).rows
  .map((r) => [r.tanque, { mmInicial: r.mm_inicial, pasoMm: r.paso_mm, bbl: JSON.parse(r.bbl) }]));
ok('aforo cargado para los 7 tanques con medición', ['101', '102', '103', '104', '105', '111', '112'].every((t) => aforos[t]?.bbl.length > 10000));
ok('110 (sedimentos) existe pero inactivo y sin aforo', !aforos['110'] && (await mem.execute("SELECT activo FROM tanques WHERE id='110'")).rows[0].activo === 0);
ok('aforo 101: 2080 mm → 979,57 bl y 0 mm → 20,06 bl', aforos['101'].bbl[2080] === 979.57 && aforos['101'].bbl[0] === 20.06 && alturaMaxima(aforos['101']) === 18266);

// [tanque, altura, agua, API, °F, VCF, brutos, netos, toneladas] tal como los calcula el Excel de Kamca.
const EXCEL = [
  ['101', 2080, 0, 17, 140, 0.9678, 959.51, 928.61, 140.593018644213],
  ['102', 1830, 0, 24, 90, 0.9873, 842.48, 831.78, 120.263803100175],
  ['103', 300, 10, 53, 86, 0.9831, 21.13, 20.77, 2.53102817216002],
  ['104', 3787, 80, 51, 92, 0.9803, 273.64, 268.25, 33.0471274229995],
  ['105', 603, 10, 50.1, 86, 0.9846, 43.53, 42.86, 5.30631681001291],
  ['111', 10118, 0, 20.1, 180, 0.9503, 743.75, 706.79, 104.820939550359],
  ['112', 384, 0, 21, 150, 0.9625, 28.24, 27.18, 4.00715795487267],
];
for (const [t, h, w, api, f, v, br, ne, ton] of EXCEL) {
  const r = calcularMedicion(aforos[t], { alturaMm: h, aguaMm: w, api, tempF: f, metodoAgua: metodos[t] });
  ok(`TK ${t}: VCF ${v}, brutos ${br}, netos ${ne}, ${ton.toFixed(2)} t`,
    r.ok && r.vcf === v && r.bblBrutos === br && r.bblNetos === ne && Math.abs(r.toneladas - ton) < 1e-9);
}
// Segundo reporte: «Reporte Inventarios Planta 06NOV2026» (foto de la pantalla en la visita; toneladas con 2 decimales).
const NOV = [
  ['101', 55, 0, 18.5, 140, 25.43, 24.60, 3.69], ['102', 1330, 0, 15, 90, 611.71, 604.49, 92.77],
  ['111', 684, 0, 19, 90, 49.89, 49.28, 7.36], ['112', 275, 0, 15, 140, 20.19, 19.55, 3.00],
  ['103', 0, 0, 57, 83, 0, 0, 0], ['104', 4333, 10, 51, 80, 318.82, 314.90, 38.79], ['105', 625, 0, 50.2, 88, 45.5, 44.74, 5.54],
];
ok('reporte 06-NOV: los 7 tanques dan brutos, netos y toneladas del Excel', NOV.every(([t, h, w, api, f, br, ne, ton]) => {
  const r = calcularMedicion(aforos[t], { alturaMm: h, aguaMm: w, api, tempF: f, metodoAgua: metodos[t] });
  return r.ok && r.bblBrutos === br && r.bblNetos === ne && r.toneladas.toFixed(2) === ton.toFixed(2);
}));
const r101 = calcularMedicion(aforos['101'], { alturaMm: 2080, aguaMm: 0, api: 17, tempF: 140, metodoAgua: 'volumen' });
ok('TK 101: 959,51 bl brutos / 928,61 bl netos / 140,59 t (fmt es-CO)', r101.ok && fmt(r101.bblBrutos) === '959,51' && fmt(r101.bblNetos) === '928,61' && fmt(r101.toneladas) === '140,59');
ok('mediciones sembradas (009) = lo que calcula lib/inventario.ts', await (async () => {
  for (const m of (await mem.execute('SELECT * FROM mediciones_tanque')).rows) {
    const r = calcularMedicion(aforos[m.tanque], { alturaMm: m.altura_mm, aguaMm: m.agua_mm, api: m.api, tempF: m.temp_f, metodoAgua: metodos[m.tanque] });
    if (!(r.ok && r.vcf === m.vcf && r.bblBrutos === m.bbl_brutos && r.bblNetos === m.bbl_netos && Math.abs(r.toneladas - m.toneladas) < 1e-9)) return false;
  }
  return true;
})());
ok('VCF = 1 a 60 °F; baja al subir la temperatura', vcf(30, 60) === 1 && vcf(30, 100) < 1 && vcf(30, 40) > 1);
ok('redondeo de Excel (mitad hacia afuera)', redondear(2.675, 2) === 2.68 && redondear(-0.125, 2) === -0.13 && redondear(0.00005, 4) === 0.0001);
ok('bl/ton del 101 = 6,6050', fmt(barrilesPorTonelada(17), 4) === '6,6050');
ok('sonda 46 ft 1 pulg = 14.046,2 mm (hoja resumen)', Math.abs(sondaAMm(46, 1) - 14046.1995513344) < 1e-6);
const malo = (m) => !calcularMedicion(aforos['101'], { alturaMm: 2080, aguaMm: 0, api: 17, tempF: 140, metodoAgua: 'volumen', ...m }).ok;
ok('rechaza mm con decimales, agua > altura, sobre la tabla, API y °F absurdos',
  malo({ alturaMm: 2080.5 }) && malo({ aguaMm: 3000 }) && malo({ aguaMm: -1 }) && malo({ alturaMm: 18267, aguaMm: 0 }) && malo({ api: 0 }) && malo({ api: 90 }) && malo({ tempF: 500 }) && malo({ api: NaN }));
mem.close();

// ---------- laboratorio de crudo (KAM-12) ----------
import { evaluarMuestra, CRITERIOS_LAB } from '../lib/laboratorio.ts';
const ev = (flashC, extra = {}, c) => evaluarMuestra({ flashC, aguaPct: 0.5, densidad15: 950, ...extra }, c);
ok('flash 60 y 90 (límites inclusive) → conforme, tanque 101', ev(60).conforme && ev(60).destino === '101' && ev(90).conforme && ev(75).destino === '101');
ok('flash 58 → reproceso, tanque 102 (caso de la visita)', !ev(58).conforme && ev(58).destino === '102' && ev(58).motivos.length === 1);
ok('flash 59,9 y 90,1 → reproceso', ev(59.9).destino === '102' && ev(90.1).destino === '102');
ok('sin límites de agua y densidad: no deciden y se informan', ev(75, { aguaPct: 40 }).conforme && ev(75).sinCriterio.join() === 'agua,densidad');
ok('con límite de agua configurado, el agua decide', !ev(75, { aguaPct: 2 }, { ...CRITERIOS_LAB, aguaMaxPct: 1 }).conforme);
ok('rechaza datos faltantes o imposibles', !ev(NaN).ok && !ev(75, { aguaPct: 120 }).ok && !ev(75, { densidad15: 95 }).ok);

// ---------- cadena del crudo y balance automático (KAM-13) ----------
import { balanceDia, inicioTurnoUtc, diaSiguiente } from '../lib/balance.ts';
ok('06:00 de Cartagena = 11:00 UTC', inicioTurnoUtc('2026-12-09') === '2026-12-09 11:00:00');
ok('día siguiente cruza mes y año', diaSiguiente('2026-12-31') === '2027-01-01' && diaSiguiente('2026-02-28') === '2026-03-01');
const bal = balanceDia({
  tanques: ['101', '102'], inicial: { 101: 140, 102: 120 }, final: { 101: 160, 102: 118 },
  entradasKg: [33150, 32000], salidasKg: [14000], salidasSinRegistro: [],
});
ok('balance: 260 + 65,15 − 14 − 278 = 33,15 t de merma (50,88 %)',
  bal.completo && Math.abs(bal.inicial - 260) < 1e-9 && Math.abs(bal.entradas - 65.15) < 1e-9 && Math.abs(bal.salidas - 14) < 1e-9
  && Math.abs(bal.merma - 33.15) < 1e-9 && Math.abs(bal.mermaPct - 50.882578664620105) < 1e-9);
const incompleto = balanceDia({ tanques: ['101', '102'], inicial: { 101: 140 }, final: { 101: 150, 102: 1 }, entradasKg: [], salidasKg: [], salidasSinRegistro: ['barcaza'] });
ok('balance sin medición de un tanque: incompleto y dice cuál', !incompleto.completo && incompleto.faltan.length === 1 && incompleto.faltan[0].tanque === '102' && incompleto.faltan[0].cuando === 'inicial');
ok('sin entradas no hay porcentaje; avisa salidas sin registro', incompleto.mermaPct === null && incompleto.avisos.some((a) => a.includes('barcaza')));
ok('merma negativa genera aviso', balanceDia({ tanques: ['101'], inicial: { 101: 10 }, final: { 101: 20 }, entradasKg: [], salidasKg: [], salidasSinRegistro: [] }).avisos.some((a) => a.includes('negativa')));

const mem2 = createClient({ url: ':memory:' });
for (const f of readdirSync('db/migraciones').filter((x) => x.endsWith('.sql')).sort()) await mem2.executeMultiple(readFileSync(`db/migraciones/${f}`, 'utf8'));
await mem2.execute("INSERT INTO viajes (oc, placa, galones_origen, api_origen) VALUES ('OC-ej-002', 'QOO869', 11000, 17)");
await mem2.execute("INSERT INTO recepciones (docs_ok, sellos, sellos_ok, lleno_kg, tara_kg, neto_kg, galones, api, tolerancia, cumple_spec, esperado_kg, dif_pct, concilia_ok, viaje) VALUES (1,'[]',1,1,0,1,1,17,0.5,1,1,0,1,1)");
let dupl = false;
try { await mem2.execute("INSERT INTO recepciones (docs_ok, sellos, sellos_ok, lleno_kg, tara_kg, neto_kg, galones, api, tolerancia, cumple_spec, esperado_kg, dif_pct, concilia_ok, viaje) VALUES (1,'[]',1,1,0,1,1,17,0.5,1,1,0,1,1)"); } catch { dupl = true; }
let ocMala = false;
try { await mem2.execute("INSERT INTO viajes (oc, placa, galones_origen, api_origen) VALUES ('OC-no-existe', 'AAA111', 1, 1)"); } catch { ocMala = true; }
ok('011: una sola recepción por viaje y el viaje exige OC existente', dupl && ocMala);
mem2.close();

// ---------- manifiesto de carga (KAM-15) ----------
import { revisarManifiesto, DESTINO_PLANTA, esTipoNovedad } from '../lib/transporte.ts';
ok('manifiesto hacia la planta se acepta', revisarManifiesto({ manifiesto: 'MC-102345', origen: 'Campo Rubiales', destino: DESTINO_PLANTA }) === null);
ok('manifiesto con otro destino se rechaza', /no tiene como destino la planta/.test(revisarManifiesto({ manifiesto: 'MC-1', origen: 'Campo Rubiales', destino: 'Otro destino' }) ?? ''));
ok('manifiesto sin número o sin origen se rechaza', revisarManifiesto({ manifiesto: '#', origen: 'Campo', destino: DESTINO_PLANTA }) !== null
  && revisarManifiesto({ manifiesto: 'MC-1', origen: '', destino: DESTINO_PLANTA }) !== null);
ok('tipos de novedad', esTipoNovedad('varado') && esTipoNovedad('documentos') && !esTipoNovedad('toString') && !esTipoNovedad('x'));
const m3 = createClient({ url: ':memory:' });
for (const f of readdirSync('db/migraciones').filter((x) => x.endsWith('.sql')).sort()) {
  await m3.executeMultiple(readFileSync(`db/migraciones/${f}`, 'utf8'));
}
const u012 = (await m3.execute("SELECT rol FROM usuarios WHERE id = 'demo-transportadora'")).rows[0];
ok('012: cuenta demo de transportadora', u012?.rol === 'transportadora');
await m3.execute("INSERT INTO viajes (oc, placa, galones_origen, api_origen, transportadora, manifiesto, origen_carga, destino_carga) SELECT id, 'AAA111', 9000, 20, 'TR1', 'M-1', 'Campo', 'x' FROM ordenes_compra LIMIT 1");
let dup = false;
try { await m3.execute("INSERT INTO viajes (oc, placa, galones_origen, api_origen, transportadora, manifiesto) SELECT id, 'BBB222', 9000, 20, 'TR1', 'M-1' FROM ordenes_compra LIMIT 1"); } catch { dup = true; }
ok('012: un manifiesto no se repite por transportadora', dup);
let malTipo = false;
try { await m3.execute("INSERT INTO novedades_viaje (viaje, tipo) SELECT id, 'fiesta' FROM viajes LIMIT 1"); } catch { malTipo = true; }
ok('012: novedad solo con tipo conocido', malTipo);
const cap = (await m3.execute('SELECT id, capacidad_nominal_bl c FROM tanques')).rows;
ok('013: capacidad total de planta = 20.000 bl (2 × 8.000 + 5 × 800)', cap.reduce((a, r) => a + (r.c ?? 0), 0) === 20000
  && ['103', '104', '105', '111', '112'].every((id) => cap.find((r) => r.id === id)?.c === 800));

// ---------- portal de transportadoras: usuario por empresa y documentos (014) ----------
const u014 = (await m3.execute("SELECT u.transportadora, t.nombre FROM usuarios u JOIN transportadoras t ON t.id = u.transportadora WHERE u.id = 'demo-transportadora'")).rows[0];
ok('014: la cuenta demo queda atada a su transportadora', u014?.nombre === 'Transportadora (demo)');
let docDup = false;
try { await m3.execute("INSERT INTO documentos_transporte (transportadora, tipo, sujeto, vence) SELECT transportadora, tipo, sujeto, vence FROM documentos_transporte LIMIT 1"); } catch { docDup = true; }
let docMal = false;
try { await m3.execute("INSERT INTO documentos_transporte (transportadora, tipo, sujeto, vence) SELECT id, 'pasaporte', 'AAA111', '2027-01-01' FROM transportadoras LIMIT 1"); } catch { docMal = true; }
ok('014: un documento por tipo y sujeto, solo tipos conocidos', docDup && docMal);
// ---------- nominaciones (015) ----------
const n015 = (await m3.execute("SELECT COUNT(*) n FROM nominaciones WHERE ejemplo = 1")).rows[0].n;
let nomMala = false;
try { await m3.execute("INSERT INTO nominaciones (cliente, producto, cantidad_bl, desde, hasta) VALUES ('X', 'nafta', 10, '2027-01-05', '2027-01-01')"); } catch { nomMala = true; }
ok('015: nominaciones de ejemplo y ventana que no termina antes de empezar', n015 === 2 && nomMala);
m3.close();

import { estadoDocumento, revisarDocumentosViaje, diasHasta } from '../lib/transporte.ts';
ok('documento: vence hoy = por vencer; ayer = vencido; en 16 días = vigente',
  estadoDocumento('2026-12-10', '2026-12-10') === 'por_vencer' && estadoDocumento('2026-12-09', '2026-12-10') === 'vencido'
  && estadoDocumento('2026-12-26', '2026-12-10') === 'vigente' && estadoDocumento('2026-12-25', '2026-12-10') === 'por_vencer'
  && diasHasta('2027-01-01', '2026-12-31') === 1);
const docsV = [{ tipo: 'soat', sujeto: 'AAA111', vence: '2026-12-01' }, { tipo: 'licencia', sujeto: '123456', vence: '2027-06-01' }, { tipo: 'soat', sujeto: 'BBB222', vence: '2027-06-01' }];
ok('viaje con SOAT vencido se rechaza; otro vehículo pasa', /SOAT de AAA111/.test(revisarDocumentosViaje(docsV, 'AAA111', null, '2026-12-10') ?? '')
  && revisarDocumentosViaje(docsV, 'BBB222', '123456', '2026-12-10') === null);
ok('viaje con licencia del conductor vencida se rechaza', /Licencia de conducción de 123456/.test(
  revisarDocumentosViaje([{ tipo: 'licencia', sujeto: '123456', vence: '2026-11-30' }], 'BBB222', '123456', '2026-12-10') ?? ''));

import { resumenComercial, toneladasABarriles, SIGUIENTE } from '../lib/comercial.ts';
const rc = resumenComercial({ crudoTanqueBl: 5000, crudoTransitoGal: 22000, naftaTanqueBl: 2000, ifoTanqueBl: 3000, nominaciones: [
  { producto: 'nafta', cantidad_bl: 1500, estado: 'confirmada' }, { producto: 'nafta', cantidad_bl: 700, estado: 'cumplida' },
  { producto: 'ifo380', cantidad_bl: 4000, estado: 'nominada' }, { producto: 'ifo380', cantidad_bl: 100, estado: 'cancelada' }] });
ok('comercial: crudo en tránsito 22.000 gal = 523,8 bl; nafta libre 500; IFO faltan 1.000',
  Math.abs(rc[0].enTransito - 523.8095) < 1e-3 && rc[0].nominado === null && rc[1].libre === 500 && rc[2].libre === -1000);
ok('comercial: 1.000 t de IFO con API 15 ≈ 6.518,6 bl (964,9 kg/m³)', Math.abs(toneladasABarriles(1000, 15) - 6518.58) < 0.1);
ok('nominación: cumplida o cancelada no cambia más', SIGUIENTE.cumplida.length === 0 && SIGUIENTE.cancelada.length === 0 && SIGUIENTE.nominada.includes('confirmada'));
ok('tablero comercial: comercial y gerencia lo ven y nominan; transportadora no', puedeVer('comercial', 'comercial') && puedeVer('gerencia', 'comercial')
  && puedeEscribir('comercial', 'nominacion') && !puedeVer('transportadora', 'comercial') && !puedeEscribir('despacho', 'nominacion'));
ok('documentos: transportadora y logística los registran; solo logística crea empresas', puedeEscribir('transportadora', 'documento')
  && puedeEscribir('logistica', 'transportadoras') && !puedeEscribir('transportadora', 'transportadoras') && !puedeEscribir('comercial', 'transportadoras'));
