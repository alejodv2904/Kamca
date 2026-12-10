import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { DR, conciliar, fAC, fmt, fmtFecha, fmtS } from './calculos';
import { CHECKLIST, densidadCalculada, type Alerta, type Despacho } from './despacho';

// Guía, remisión y certificado de calidad de un despacho, en un solo PDF.
// Fuentes estándar (Helvetica/Courier): sin archivos de fuente que empaquetar.

const A4: [number, number] = [595.28, 841.89];
const M = 48;
const OSCURO = rgb(0.055, 0.078, 0.094);
const TINTA = rgb(0.1, 0.12, 0.14);
const GRIS = rgb(0.42, 0.47, 0.5);
const LINEA = rgb(0.84, 0.86, 0.88);
const ROJO = rgb(0.78, 0.2, 0.18);
const CLARO = rgb(0.9, 0.93, 0.94);

/** Helvetica estándar solo cubre WinAnsi: se cambian los signos que no tiene. */
const seguro = (s: string) =>
  s.replace(/−/g, '-').replace(/≈/g, 'aprox.').replace(/→/g, '->').replace(/[^\x20-\x7E\xA0-\xFF–—‘’“”•…€]/g, '?');

type Fuentes = { r: PDFFont; b: PDFFont; m: PDFFont };

class Hoja {
  y: number;
  constructor(public p: PDFPage, public f: Fuentes) { this.y = A4[1]; }

  texto(s: string, x: number, y: number, o: { f?: PDFFont; t?: number; c?: ReturnType<typeof rgb> } = {}) {
    this.p.drawText(seguro(s), { x, y, font: o.f ?? this.f.r, size: o.t ?? 10, color: o.c ?? TINTA });
  }

  /** Corta un texto en líneas que quepan en «ancho». */
  lineas(s: string, ancho: number, f: PDFFont, t: number): string[] {
    const out: string[] = [];
    let cur = '';
    for (const w of seguro(s).split(/\s+/)) {
      const prueba = cur ? cur + ' ' + w : w;
      if (f.widthOfTextAtSize(prueba, t) > ancho && cur) { out.push(cur); cur = w; } else cur = prueba;
    }
    if (cur) out.push(cur);
    return out;
  }

  seccion(t: string) {
    this.y -= 22;
    this.texto(t.toUpperCase(), M, this.y, { f: this.f.b, t: 8.5, c: GRIS });
    this.y -= 6;
    this.p.drawLine({ start: { x: M, y: this.y }, end: { x: A4[0] - M, y: this.y }, thickness: 0.6, color: LINEA });
    this.y -= 4;
  }

  /** Filas clave/valor en dos columnas. Un valor nulo se marca «Falta». */
  filas(pares: [string, string | null, boolean?][]) {
    const colW = (A4[0] - 2 * M - 20) / 2;
    for (let i = 0; i < pares.length; i += 2) {
      let alto = 0;
      for (let j = 0; j < 2 && i + j < pares.length; j++) {
        const [k, v, mono] = pares[i + j];
        const x = M + j * (colW + 20);
        this.texto(k, x, this.y - 12, { t: 8, c: GRIS });
        const falta = v == null || v === '';
        const f = mono && !falta ? this.f.m : this.f.b;
        const ls = this.lineas(falta ? 'Falta' : v!, colW, f, 10);
        ls.forEach((l, n) => this.texto(l, x, this.y - 25 - n * 12, { f, t: 10, c: falta ? ROJO : TINTA }));
        alto = Math.max(alto, 18 + ls.length * 12);
      }
      this.y -= alto + 4;
    }
  }

  parrafo(s: string, t = 9, c = GRIS) {
    for (const l of this.lineas(s, A4[0] - 2 * M, this.f.r, t)) { this.y -= t + 3.5; this.texto(l, M, this.y, { t, c }); }
  }

  firmas(nombres: [string, string | null][]) {
    this.y -= 56;
    const w = (A4[0] - 2 * M - 24 * (nombres.length - 1)) / nombres.length;
    nombres.forEach(([rol, nombre], i) => {
      const x = M + i * (w + 24);
      this.p.drawLine({ start: { x, y: this.y }, end: { x: x + w, y: this.y }, thickness: 0.6, color: TINTA });
      this.texto(nombre ?? ' ', x, this.y - 12, { f: this.f.b, t: 9 });
      this.texto(rol, x, this.y - 23, { t: 8, c: GRIS });
    });
    this.y -= 30;
  }
}

function encabezado(h: Hoja, logo: PDFImage | null, titulo: string, numero: string, d: Despacho) {
  const alto = 86;
  h.p.drawRectangle({ x: 0, y: A4[1] - alto, width: A4[0], height: alto, color: OSCURO });
  if (logo) {
    const lw = 64, lh = (logo.height / logo.width) * lw;
    h.p.drawImage(logo, { x: M, y: A4[1] - alto / 2 - lh / 2, width: lw, height: lh });
  }
  const x = M + (logo ? 80 : 0);
  h.texto('C.I. KAMCA Energy S.A.S.', x, A4[1] - 34, { f: h.f.b, t: 11, c: CLARO });
  h.texto('Planta Mamonal, Km 12 Cra. 56 No. 02-100 · Cartagena', x, A4[1] - 48, { t: 8.5, c: rgb(0.6, 0.66, 0.7) });
  const tw = h.f.b.widthOfTextAtSize(seguro(titulo), 14);
  h.texto(titulo, A4[0] - M - tw, A4[1] - 36, { f: h.f.b, t: 14, c: CLARO });
  const nw = h.f.m.widthOfTextAtSize(seguro(numero), 11);
  h.texto(numero, A4[0] - M - nw, A4[1] - 53, { f: h.f.m, t: 11, c: CLARO });
  const fecha = `Fecha ${d.fecha.split('-').reverse().join('/')}`;
  const fw = h.f.r.widthOfTextAtSize(fecha, 8.5);
  h.texto(fecha, A4[0] - M - fw, A4[1] - 68, { t: 8.5, c: rgb(0.6, 0.66, 0.7) });
  h.y = A4[1] - alto - 6;
}

function pie(h: Hoja, pag: number, total: number, emitido: string) {
  h.p.drawLine({ start: { x: M, y: 46 }, end: { x: A4[0] - M, y: 46 }, thickness: 0.6, color: LINEA });
  h.texto(`${emitido} · Documento de demostración, sin validez legal ni tributaria.`, M, 32, { t: 7.5, c: GRIS });
  const t = `Página ${pag} de ${total}`;
  h.texto(t, A4[0] - M - h.f.r.widthOfTextAtSize(t, 7.5), 32, { t: 7.5, c: GRIS });
}

function marcaBorrador(h: Hoja) {
  const t = 'BORRADOR';
  const tam = 110;
  const w = h.f.b.widthOfTextAtSize(t, tam);
  h.p.drawText(t, {
    x: A4[0] / 2 - (w / 2) * Math.cos(Math.PI / 6) + 20, y: A4[1] / 2 - (w / 2) * Math.sin(Math.PI / 6),
    size: tam, font: h.f.b, color: ROJO, opacity: 0.09, rotate: degrees(30),
  });
}

function avisoAlertas(h: Hoja, alertas: Alerta[]) {
  const crit = alertas.filter((a) => a.nivel === 'crit');
  if (!crit.length) return;
  const ls = crit.flatMap((a) => h.lineas('• ' + a.texto, A4[0] - 2 * M - 24, h.f.r, 8.5));
  const alto = 26 + ls.length * 11.5;
  h.y -= 12;
  h.p.drawRectangle({ x: M, y: h.y - alto, width: A4[0] - 2 * M, height: alto, color: rgb(0.99, 0.94, 0.93), borderColor: ROJO, borderWidth: 0.8 });
  h.texto(`No emitible: ${crit.length} alerta${crit.length > 1 ? 's' : ''} por resolver`, M + 12, h.y - 16, { f: h.f.b, t: 9, c: ROJO });
  ls.forEach((l, i) => h.texto(l, M + 12, h.y - 30 - i * 11.5, { t: 8.5, c: TINTA }));
  h.y -= alto;
}

const v = (x: unknown) => (x == null || String(x).trim() === '' ? null : String(x));
const n = (x: number | null, d: number, u = '') => (x == null ? null : fmt(x, d) + u);

export async function pdfDespacho(d: Despacho, alertas: Alerta[], borrador: boolean): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Despacho ${d.fecha} · remisión ${d.remision}`);
  doc.setAuthor('Plataforma KAMCA');
  doc.setCreator('Plataforma KAMCA');
  const f: Fuentes = {
    r: await doc.embedFont(StandardFonts.Helvetica),
    b: await doc.embedFont(StandardFonts.HelveticaBold),
    m: await doc.embedFont(StandardFonts.Courier),
  };
  let logo: PDFImage | null = null;
  try { logo = await doc.embedPng(await readFile(join(process.cwd(), 'public', 'kamca-logo.png'))); } catch { /* sin logo */ }

  const conc = conciliar(d.kg_netos, d.galones, d.api, d.tolerancia);
  const bl = d.galones / 42;
  const emitido = borrador
    ? `Borrador generado el ${fmtFecha(new Date().toISOString())}`
    : `Emitido el ${fmtFecha(d.documentos_hora)}`;
  const vehiculo = [d.placa, d.placa_tanque].filter(Boolean).join(' / ') || null;
  const conductor = d.conductor ? `${d.conductor}${d.conductor_cc ? ' · CC ' + d.conductor_cc : ''}` : null;
  const cliente = `${d.cliente}${d.cliente_nit ? ' · NIT ' + d.cliente_nit : ''}`;
  const hojas: Hoja[] = [];
  const nueva = () => { const h = new Hoja(doc.addPage(A4), f); hojas.push(h); if (borrador) marcaBorrador(h); return h; };

  // 1. Remisión
  let h = nueva();
  encabezado(h, logo, 'REMISIÓN', `N.º ${d.remision}`, d);
  if (borrador) avisoAlertas(h, alertas);
  h.seccion('Cliente y destino');
  h.filas([['Cliente', cliente], ['Destino', v(d.destino)], ['Orden de cargue', v(d.orden_cargue), true], ['Guía de transporte', v(d.guia), true]]);
  h.seccion('Producto y cantidad');
  h.filas([
    ['Producto', d.producto], ['Cantidad', `${fmt(d.galones, 0)} gal a 60 °F (${fmt(bl, 1)} bl)`],
    ['API', fmt(d.api, 1)], ['Densidad a 15 °C', n(d.densidad15, 1, ' kg/m³')],
  ]);
  h.seccion('Pesaje y conciliación');
  h.filas([
    ['Tara', n(d.tara_kg, 0, ' kg')], ['Lleno', n(d.lleno_kg, 0, ' kg')],
    ['Peso neto', `${fmt(d.kg_netos, 0)} kg`], ['Conciliación báscula vs volumen', `${fmtS(conc.dif, 2)} % (tolerancia ±${fmt(d.tolerancia, 2)} %)`],
    ['Hora de pesaje', v(d.hora_pesaje)], ['Operador de báscula', v(d.operador_bascula)],
  ]);
  h.seccion('Transporte');
  h.filas([['Vehículo', vehiculo, true], ['Transportadora', v(d.transportadora)], ['Conductor', conductor], ['Sellos', v(d.sellos), true]]);
  h.firmas([['Despachó (supervisor de cargue)', v(d.supervisor)], ['Recibió (conductor)', v(d.conductor)]]);

  // 2. Guía de transporte
  h = nueva();
  encabezado(h, logo, 'GUÍA DE TRANSPORTE', `N.º ${d.guia ?? '—'}`, d);
  h.parrafo('Guía para transportar derivados del petróleo. Borrador interno con los datos del despacho; la guía oficial se expide en SICOM.', 8.5);
  h.seccion('Origen y destino');
  h.filas([['Origen', 'C.I. KAMCA Energy S.A.S. · Mamonal, Cartagena'], ['Destino', v(d.destino)], ['Destinatario', cliente], ['Remisión', d.remision, true]]);
  h.seccion('Carga');
  h.filas([['Producto', d.producto], ['Cantidad', `${fmt(d.galones, 0)} gal (${fmt(bl, 1)} bl)`], ['Peso neto', `${fmt(d.kg_netos, 0)} kg`], ['Sellos', v(d.sellos), true]]);
  h.seccion('Vehículo y conductor');
  h.filas([['Vehículo', vehiculo, true], ['Transportadora', v(d.transportadora)], ['Conductor', conductor], ['Ingreso a planta', v(d.hora_ingreso)]]);
  h.seccion('Vigencia y control');
  h.filas([
    ['Salida de planta', d.hora_salida ? `${d.fecha.split('-').reverse().join('/')} ${d.hora_salida}` : null],
    ['Vigencia', n(d.vigencia_h, 0, ' horas')], ['Código SICOM', v(d.codigo_sicom), true],
    ['Lista de chequeo', `${d.checklist_ok ?? 0} de ${CHECKLIST.length} «Sí»`],
  ]);
  h.firmas([['Expide (representante de planta)', v(d.representante)], ['Transporta (conductor)', v(d.conductor)]]);

  // 3. Certificado de calidad
  h = nueva();
  encabezado(h, logo, 'CERTIFICADO DE CALIDAD', `Remisión ${d.remision}`, d);
  h.seccion('Producto');
  h.filas([['Producto', d.producto], ['Cliente', cliente], ['Cantidad', `${fmt(d.galones, 0)} gal a 60 °F`], ['Orden de cargue', v(d.orden_cargue), true]]);
  h.seccion('Resultados');
  const dCalc = densidadCalculada(d.api);
  h.filas([
    ['Gravedad API', fmt(d.api, 1)], ['Temperatura de la muestra', d.temp_f == null ? null : `${fmt(d.temp_f, 0)} °F (${fmt(fAC(d.temp_f), 1)} °C)`],
    ['Densidad relativa 60/60 °F', fmt(DR(d.api), 4)], ['Densidad a 15 °C', n(d.densidad15, 1, ' kg/m³')],
    ['Color', v(d.color)], ['Densidad calculada del API', `${fmt(dCalc, 1)} kg/m³`],
  ]);
  h.seccion('Contramuestra');
  h.filas([
    ['Recipiente', '1 L'], ['Sellada a las', v(d.hora_contramuestra)],
    ['N.º de precinto', v(d.precinto), true], ['Responsable', v(d.responsable_muestra)],
  ]);
  h.parrafo('Densidad a 15 °C ≈ densidad relativa × 999,0 kg/m³. En producción se calcula con API MPMS 11.1 / ASTM D1250.', 8);
  h.firmas([['Calidad', v(d.analista_calidad)], ['Representante de planta', v(d.representante)]]);

  hojas.forEach((x, i) => pie(x, i + 1, hojas.length, emitido));
  return doc.save();
}
