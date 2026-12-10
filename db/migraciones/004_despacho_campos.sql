-- Todos los campos de la plantilla «Control y calidad – Proceso de cargue de nafta».
-- Antes estaban escritos en la página; ahora cada despacho los guarda.
ALTER TABLE despachos ADD COLUMN orden_cargue TEXT;
ALTER TABLE despachos ADD COLUMN cliente_nit TEXT;
ALTER TABLE despachos ADD COLUMN destino TEXT;
-- Lo que quedó escrito en el papel, si difiere del registro (inconsistencias).
ALTER TABLE despachos ADD COLUMN producto_plantilla TEXT;
ALTER TABLE despachos ADD COLUMN remision_escrita TEXT;
-- Vehículo e ingreso
ALTER TABLE despachos ADD COLUMN placa TEXT;
ALTER TABLE despachos ADD COLUMN placa_tanque TEXT;
ALTER TABLE despachos ADD COLUMN transportadora TEXT;
ALTER TABLE despachos ADD COLUMN conductor TEXT;
ALTER TABLE despachos ADD COLUMN conductor_cc TEXT;
ALTER TABLE despachos ADD COLUMN hora_ingreso TEXT;
ALTER TABLE despachos ADD COLUMN checklist_ok INTEGER;
-- Pesaje (kg_netos = lleno − tara, lo calcula el servidor)
ALTER TABLE despachos ADD COLUMN tara_kg REAL;
ALTER TABLE despachos ADD COLUMN lleno_kg REAL;
ALTER TABLE despachos ADD COLUMN hora_pesaje TEXT;
ALTER TABLE despachos ADD COLUMN operador_bascula TEXT;
-- Calidad
ALTER TABLE despachos ADD COLUMN temp_f REAL;
ALTER TABLE despachos ADD COLUMN color TEXT;
ALTER TABLE despachos ADD COLUMN densidad15 REAL;
-- Cargue y contramuestra
ALTER TABLE despachos ADD COLUMN hora_inicio_cargue TEXT;
ALTER TABLE despachos ADD COLUMN hora_fin_cargue TEXT;
ALTER TABLE despachos ADD COLUMN operador_cargue TEXT;
ALTER TABLE despachos ADD COLUMN hora_contramuestra TEXT;
ALTER TABLE despachos ADD COLUMN responsable_muestra TEXT;
ALTER TABLE despachos ADD COLUMN precinto TEXT;
-- Guía
ALTER TABLE despachos ADD COLUMN sellos TEXT;
ALTER TABLE despachos ADD COLUMN vigencia_h REAL;
ALTER TABLE despachos ADD COLUMN hora_salida TEXT;
ALTER TABLE despachos ADD COLUMN codigo_sicom TEXT;
-- Aprobación
ALTER TABLE despachos ADD COLUMN supervisor TEXT;
ALTER TABLE despachos ADD COLUMN analista_calidad TEXT;
ALTER TABLE despachos ADD COLUMN representante TEXT;
-- Control
ALTER TABLE despachos ADD COLUMN tolerancia REAL NOT NULL DEFAULT 0.5;
ALTER TABLE despachos ADD COLUMN documentos_hora TEXT;
