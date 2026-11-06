// @ts-nocheck
/* eslint-disable */
// Flujograma del proceso: datos y trazado del SVG, portados tal cual del prototipo.
import { AP } from './ap';

const T=[
 {s:'Etapa 1 · Compra de crudo',w:'Comercial / Gerencia'},
 {k:'start',l:'Inicio · oferta de un pozo'},
 {k:'a',n:'1.1',l:'Recibir oferta del pozo (volumen, API, precio)',h:'2 h',p:'30 min',r:'Comercial',ap:['AP1']},
 {k:'a',n:'1.2',l:'Consultar Brent/TRM y calcular precio',h:'1 h',p:'5 min',r:'Comercial',ap:['AP2']},
 {k:'d',n:'1.3',l:'¿Margen ≥ mínimo?',side:'Renegociar o rechazar',r:'Comercial',ap:['AP2']},
 {k:'a',n:'1.4',l:'Emitir y aprobar orden de compra',h:'4 h',p:'30 min',r:'Gerencia',ap:['AP3']},
 {k:'a',n:'1.5',l:'Programar transporte (mula, conductor, cita)',h:'2 h',p:'30 min',r:'Logística',ap:['AP4']},
 {s:'Etapa 2 · Transporte desde el pozo',w:'Transportador / Logística'},
 {k:'a',n:'2.1',l:'Cargue en pozo: pesaje, sellos, guía',h:'3 h',p:'3 h física + tiquete digital',r:'Pozo / Transportador',ap:['AP5']},
 {k:'a',n:'2.2',l:'Tránsito con GPS (24–72 h)',h:'~2 h/día en llamadas',p:'0,5 h/día con alertas',r:'Logística',ap:['AP6']},
 {k:'d',n:'2.3',l:'¿Desvío, parada no autorizada o apertura de sello?',side:'Alerta y novedad',sideLbl:'Sí',contLbl:'No',r:'Logística',ap:['AP6']},
 {s:'Etapa 3 · Recepción en planta, por mula',w:'Portería / Báscula / Laboratorio / Operaciones'},
 {k:'a',n:'3.1',l:'Llegada y registro en portería',h:'20 min',p:'5 min',r:'Portería',ap:['AP7']},
 {k:'a',n:'3.2',l:'Verificación documental (guía, remisión, OC)',h:'30 min',p:'10 min',r:'Recepción',ap:['AP8']},
 {k:'a',n:'3.3',l:'Verificación de sellos contra origen',h:'15 min',p:'10 min',r:'Recepción',ap:['AP8']},
 {k:'d',n:'3.4',l:'¿Documentos y sellos OK?',side:'Retener, acta de novedad y avisar',r:'Recepción',ap:['AP8']},
 {k:'a',n:'3.5',l:'Pesaje lleno',h:'15 min',p:'10 min',r:'Báscula',ap:['AP9']},
 {k:'a',n:'3.6',l:'Muestra y análisis (API, agua, temperatura)',h:'60 min',p:'40 min',r:'Laboratorio',ap:['AP10']},
 {k:'d',n:'3.7',l:'¿Cumple especificación?',side:'Rechazo o descuento',r:'Laboratorio',ap:['AP10']},
 {k:'a',n:'3.8',l:'Descarga a tanque',h:'60 min',p:'60 min',r:'Operaciones',ap:null},
 {k:'a',n:'3.9',l:'Pesaje vacío (tara)',h:'15 min',p:'10 min',r:'Báscula',ap:['AP9']},
 {k:'a',n:'3.10',l:'Conciliación origen vs recibido y registro de inventario',h:'45 min',p:'5 min',r:'Inventarios',ap:['AP11']},
 {k:'d',n:'3.11',l:'¿Diferencia ≤ tolerancia 0,5 %?',side:'Investigación y reclamo al transportador',r:'Inventarios',ap:['AP11']},
 {s:'Etapa 4 · Producción',w:'Producción / Laboratorio'},
 {k:'a',n:'4.1',l:'Programar corrida según crudo disponible',h:'2 h',p:'30 min',r:'Producción',ap:['AP12']},
 {k:'a',n:'4.2',l:'Destilación → nafta + IFO 380',h:'continuo',p:'continuo',r:'Producción',ap:null},
 {k:'a',n:'4.3',l:'Medición de tanques (sondeo + Excel)',h:'1 h/turno',p:'15 min/turno',r:'Producción',ap:['AP13']},
 {k:'a',n:'4.4',l:'Análisis de producto y certificado',h:'1 h',p:'45 min',r:'Laboratorio',ap:['AP10']},
 {k:'d',n:'4.5',l:'¿Producto en especificación?',side:'Reproceso / mezcla',r:'Laboratorio',ap:['AP10']},
 {k:'a',n:'4.6',l:'Balance de masa y rendimientos del día',h:'3 h',p:'10 min',r:'Inventarios',ap:['AP14']}];
const BA=[
 {s:'Etapa 5a · Nafta en mulas',w:'Comercial / Despacho'},
 {k:'a',n:'5.1',l:'Recibir pedido y verificar cupo de crédito',h:'1 h',p:'15 min',r:'Comercial / Cartera',ap:['AP15']},
 {k:'a',n:'5.2',l:'Generar orden de cargue',h:'30 min',p:'5 min',r:'Despacho',ap:['AP15']},
 {k:'a',n:'5.3',l:'Ingreso, check list (EPP, limpieza) y tara',h:'17 min',p:'5 min',r:'Portería / Báscula',ap:['AP7','AP9'],med:'medido'},
 {k:'a',n:'5.5',l:'Cargue y contramuestra (sellada durante el cargue, 11:40)',h:'45 min',p:'45 min',r:'Operador / Calidad',ap:['AP10'],med:'medido'},
 {k:'a',n:'5.7',l:'Pesaje lleno y conciliación',h:'15 min',p:'5 min',r:'Báscula',ap:['AP9','AP11'],id:'b57'},
 {k:'d',n:'5.8',l:'¿Peso vs volumen dentro de tolerancia?',loop:'b57',loopTxt:'Revisar antes de salir',r:'Despacho',ap:['AP11']},
 {k:'a',n:'5.9',l:'Guía, remisión, sellos y salida',h:'60 min',p:'5 min',r:'Despacho',ap:['AP16'],med:'salida ≈13:00'},
 {k:'a',n:'5.10',l:'Factura',h:'8–24 h',p:'< 1 h',r:'Facturación',ap:['AP16']},
 {k:'end',l:'Fin · nafta facturada'}];
const BB=[
 {s:'Etapa 5b · IFO 380 por barcaza Opita',w:'Comercial / Op. marinas'},
 {k:'a',n:'5.11',l:'Nominación del buque / pedido',h:'2 h',p:'30 min',r:'Comercial',ap:['AP15']},
 {k:'a',n:'5.12',l:'Transferencia planta → barcaza y medición de 6 tanques',h:'2 h',p:'30 min',r:'Operaciones',ap:['AP13'],id:'b512'},
 {k:'a',n:'5.13',l:'Cálculo de toneladas (API, temperatura, VCF)',h:'1 h',p:'≈5 min, automático',r:'Operaciones',ap:['AP13']},
 {k:'d',n:'5.14',l:'¿Cantidad cuadra con lo transferido?',loop:'b512',loopTxt:'Remedir',r:'Operaciones',ap:['AP13']},
 {k:'a',n:'5.15',l:'Navegación y entrega al buque',h:'según buque',p:'según buque',r:'Barcaza',ap:null},
 {k:'a',n:'5.16',l:'BDN (Bunker Delivery Note) y muestra MARPOL',h:'45 min',p:'15 min',r:'Operaciones',ap:['AP16']},
 {k:'a',n:'5.17',l:'Medición final (ROB) y conciliación',h:'1 h',p:'15 min',r:'Operaciones',ap:['AP13','AP11']},
 {k:'a',n:'5.18',l:'Factura',h:'8–24 h',p:'< 1 h',r:'Facturación',ap:['AP16']},
 {k:'end',l:'Fin · IFO 380 facturado'}];
function wrapT(str,max){const w=str.split(' ');const out=[];let cur='';w.forEach(x=>{if((cur+' '+x).trim().length>max&&cur){out.push(cur);cur=x;}else cur=(cur+' '+x).trim();});if(cur) out.push(cur);return out;}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function apSvg(list,x,y,anchor){ // returns [svg,width]
  if(!list) return ['<text x="'+x+'" y="'+(y+10)+'" class="fc-who" text-anchor="'+(anchor||'start')+'">sin AP</text>',40];
  let s='',w=0;const ws=list.map(a=>a.length*6.6+10);const tot=ws.reduce((a,b)=>a+b,0)+(list.length-1)*4;
  let cx=anchor==='end'?x-tot:x;
  list.forEach((a,i)=>{s+=`<g class="fc-ap"><title>${a} · ${AP[a]}</title><rect x="${cx}" y="${y}" width="${ws[i]}" height="15" rx="2.5"/><text x="${cx+ws[i]/2}" y="${y+11}" text-anchor="middle">${a}</text></g>`;cx+=ws[i]+4;});
  return [s,tot];
}
export function dibujarFlujo(){
  const W=800, out=[], arrows=[], pos={};
  let y=12;
  const arrow=(x1,y1,x2,y2,no)=>arrows.push(`<path d="M${x1},${y1} L${x2},${y2}" class="fc-line${no?' no':''}" marker-end="url(#${no?'ahn':'ah'})"/>`);
  function stage(n,x0,w){
    if(w<400){out.push(`<g class="fc-stage"><rect x="${x0}" y="${y}" width="${w}" height="42" rx="3"/><text x="${x0+10}" y="${y+18}" class="fc-stage-t">${esc(n.s)}</text><text x="${x0+10}" y="${y+34}" class="fc-stage-w">${esc(n.w)}</text></g>`);return 42;}
    out.push(`<g class="fc-stage"><rect x="${x0}" y="${y}" width="${w}" height="28" rx="3"/><text x="${x0+10}" y="${y+18}" class="fc-stage-t">${esc(n.s)}</text><text x="${x0+w-10}" y="${y+18}" class="fc-stage-w" text-anchor="end">${esc(n.w)}</text></g>`);return 28;}
  // nodo genérico: devuelve {top,bottom,h}
  function node(n,cx,yy,aw,col){
    if(n.k==='start'||n.k==='end'){const w=230,h=40;out.push(`<rect x="${cx-w/2}" y="${yy}" width="${w}" height="${h}" rx="20" class="fc-term"/><text x="${cx}" y="${yy+25}" text-anchor="middle" class="fc-term-t">${esc(n.l)}</text>`);return {h,cx};}
    if(n.k==='a'){
      const tl=wrapT(n.l,(aw>330?40:36)-(n.med?7:0)), h=16+tl.length*16+38, x0=cx-aw/2;
      out.push(`<rect x="${x0}" y="${yy}" width="${aw}" height="${h}" rx="2" class="fc-box"/>`);
      out.push(`<text x="${x0+12}" y="${yy+20}" class="fc-n">${n.n}</text>`);
      tl.forEach((t,i)=>out.push(`<text x="${x0+46}" y="${yy+20+i*16}" class="fc-t">${esc(t)}</text>`));
      const my=yy+20+tl.length*16+2;
      out.push(`<text x="${x0+46}" y="${my}" class="fc-m">Hoy ${esc(n.h)} <tspan class="fc-plat">→ ${esc(n.p)}</tspan></text>`);
      out.push(`<text x="${x0+46}" y="${my+17}" class="fc-who">${esc(n.r)}</text>`);
      const [aps]=apSvg(n.ap,x0+aw-10,my+5,'end'); out.push(aps);
      if(n.med){const mw=n.med.length*5.8+12;out.push(`<g class="fc-med"><rect x="${x0+aw-10-mw}" y="${yy+8}" width="${mw}" height="14" rx="2"/><text x="${x0+aw-10-mw/2}" y="${yy+18}" text-anchor="middle">${esc(n.med)}</text></g>`);}
      if(n.id) pos[n.id]={x0,x1:x0+aw,cy:yy+h/2};
      return {h,cx};
    }
    if(n.k==='d'){
      const dl=wrapT(n.l,22), dw=aw>330?250:220, h=62+dl.length*15;
      out.push(`<polygon points="${cx},${yy} ${cx+dw/2},${yy+h/2} ${cx},${yy+h} ${cx-dw/2},${yy+h/2}" class="fc-dec"/>`);
      const ty=yy+h/2-(dl.length*15)/2+2;
      out.push(`<text x="${cx}" y="${ty}" text-anchor="middle" class="fc-n">${n.n}</text>`);
      dl.forEach((t,i)=>out.push(`<text x="${cx}" y="${ty+15+i*15}" text-anchor="middle" class="fc-dect">${esc(t)}</text>`));
      // responsable + AP en el lado opuesto a la salida
      const leftSide = !(n.loop && col==='L');
      if(leftSide){ const ax=cx-dw/2-10; out.push(`<text x="${ax}" y="${yy+h/2-4}" text-anchor="end" class="fc-who">${esc(n.r)}</text>`); out.push(apSvg(n.ap,ax,yy+h/2+2,'end')[0]); }
      else { const ax=cx+dw/2+10; out.push(`<text x="${ax}" y="${yy+h/2-4}" class="fc-who">${esc(n.r)}</text>`); out.push(apSvg(n.ap,ax,yy+h/2+2,'start')[0]); }
      out.push(`<text x="${cx+8}" y="${yy+h+14}" class="fc-lbl">${n.contLbl||'Sí'}</text>`);
      if(n.side){ // salida lateral a la derecha
        const sx=560, sw=220, sl=wrapT(n.side,30), sh=18+sl.length*15, sy=yy+h/2-sh/2;
        arrow(cx+dw/2,yy+h/2,sx-2,yy+h/2,true);
        out.push(`<text x="${cx+dw/2+12}" y="${yy+h/2-6}" class="fc-lbl no">${n.sideLbl||'No'}</text>`);
        out.push(`<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="2" class="fc-side"/>`);
        sl.forEach((t,i)=>out.push(`<text x="${sx+12}" y="${sy+18+i*15}" class="fc-sidet">${esc(t)}</text>`));
      }
      if(n.loop){ const tg=pos[n.loop];
        if(col==='L'){const lx=12; arrows.push(`<path d="M${cx-dw/2},${yy+h/2} H${lx} V${tg.cy} H${tg.x0-2}" class="fc-line no" marker-end="url(#ahn)"/>`); out.push(`<text x="${cx-dw/2-8}" y="${yy+h/2-6}" text-anchor="end" class="fc-lbl no">No</text><text x="${lx+6}" y="${(yy+h/2+tg.cy)/2}" class="fc-sidet" transform="rotate(-90 ${lx+6} ${(yy+h/2+tg.cy)/2})" text-anchor="middle" dy="10">${esc(n.loopTxt)}</text>`);}
        else {const lx=W-10; arrows.push(`<path d="M${cx+dw/2},${yy+h/2} H${lx} V${tg.cy} H${tg.x1+2}" class="fc-line no" marker-end="url(#ahn)"/>`); out.push(`<text x="${cx+dw/2+8}" y="${yy+h/2-6}" class="fc-lbl no">No</text><text x="${lx-6}" y="${(yy+h/2+tg.cy)/2}" class="fc-sidet" transform="rotate(90 ${lx-6} ${(yy+h/2+tg.cy)/2})" text-anchor="middle" dy="10">${esc(n.loopTxt)}</text>`);}
      }
      return {h,cx};
    }
  }
  function column(list,cx,aw,x0band,wband,col,startB){
    let prevB=startB==null?null:startB;
    list.forEach(n=>{
      if(n.s){y+=stage(n,x0band,wband)+16;return;}
      const top=y; const r=node(n,cx,y,aw,col);
      if(prevB!=null) arrow(cx,prevB,cx,top-2);
      prevB=top+r.h; y=top+r.h+(n.k==='d'?26:20);
    });
    return prevB;
  }
  const CX=300;
  const endTrunk=column(T,CX,340,8,W-16,'T');
  // bifurcación
  const fy=endTrunk+20; arrows.push(`<path d="M${CX},${endTrunk} V${fy}" class="fc-line"/>`);
  out.push(`<line x1="200" x2="600" y1="${fy}" y2="${fy}" class="fc-fork"/><text x="${CX+10}" y="${fy-6}" class="fc-who">Producto terminado</text>`);
  const by=fy+18;
  y=by; column(BA,200,330,30,345,'L',fy); const yA=y;
  y=by; column(BB,600,330,425,345,'R',fy); const yB=y;
  const H=Math.max(yA,yB)+10;
  const html=`<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="fc-ah"/></marker><marker id="ahn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="fc-ah-no"/></marker></defs>`+out.join('')+arrows.join('');
  return {W,H,html};
}
