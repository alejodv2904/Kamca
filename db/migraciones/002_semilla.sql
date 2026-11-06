-- Filas del prototipo. ejemplo = 1 las marca como de muestra en pantalla;
-- el despacho del 30/09/2026 a QUIMSAM es el único dato real.
INSERT INTO parametros_compra (id, datos) VALUES (1,
 '{"brent":101.55,"trm":3216.01,"vol":268.1,"desc":30,"fleteCop":650,"proc":5,"rN":20,"rI":76,"dN":0,"dI":-6,"mMin":3}');

INSERT INTO ofertas (id, pozo, volumen_bl, api, descuento) VALUES
 ('OF-ej-01','Pozo ejemplo A · Meta',268.1,'18,0',30),
 ('OF-ej-02','Pozo ejemplo B · Casanare',268.1,'16,5',24),
 ('OF-ej-03','Pozo ejemplo C · Santander',250.0,'15,8',22);

INSERT INTO ordenes_compra (id, oferta, estado) VALUES
 ('OC-ej-001','OF-ej-01',1),
 ('OC-ej-002','(anterior)',3),
 ('OC-ej-003','OF-ej-02',0);

INSERT INTO mulas (id, origen, oc, progreso, eta, estado_clase, estado_txt) VALUES
 ('Mula ej. 1','Meta','OC-ej-002',0.82,'07/10 16:40','ok','En ruta'),
 ('Mula ej. 2','Santander','OC-ej-002',0.55,'07/10 21:15','alert','Parada no autorizada'),
 ('Mula ej. 3','Casanare','OC-ej-002',0.24,'08/10 18:30','warn','Fuera de corredor');

INSERT INTO despachos (fecha, cliente, producto, remision, guia, galones, kg_netos, api, base_60f, real)
 VALUES ('2026-09-30','QUIMSAM','Diluyente liviano','654','3035 00000193-7',11260,33150,50,1,1);

INSERT INTO barcaza_tanques (t, cap, toneladas, api, densidad_usada, texto_usado) VALUES
 ('1B',240,118.4,16.8,0.9541,NULL),
 ('1E',240,121.7,16.9,0.9535,NULL),
 ('2B',230,104.6,17.0,0.9529,NULL),
 ('2E',230,107.9,17.0,0.9529,NULL),
 ('3B',230,98.2,17.3,0.9653,NULL),
 ('3E',230,104.1,17.1,NULL,'279,70 gal/t (del 1B)');
