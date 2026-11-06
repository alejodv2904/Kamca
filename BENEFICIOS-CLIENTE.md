# Beneficios de la plataforma KAMCA para el cliente que compra el combustible

Análisis de la demo `index (5).html` (plataforma de operaciones, Planta Mamonal, Cartagena).

## Alcance: qué es la demo y qué no

La demo es una herramienta **interna** de KAMCA con siete módulos: Inicio, Compras, Proveedores, Transporte y recepción, Tanques y producción, Despacho y facturación, y Configuración. El único punto de contacto con terceros es el formulario público donde un transportador o proveedor sube sus documentos.

**No incluye un portal para el cliente que compra el combustible.** Los beneficios de abajo son indirectos: resultan de que KAMCA opere con más orden y mejores controles. Se vuelven visibles para el cliente solo si se le entrega la información (ver «Qué falta»).

## Beneficios

### 1. Documentos sin errores

- La guía, la remisión y la factura salen del mismo registro del despacho, con un solo nombre de producto y una sola numeración.
- La demo muestra el problema que resuelve: la remisión 654 escrita a mano como 684, el producto con dos nombres («Diluyente liviano» y «Nafta») y cinco campos vacíos (densidad a 15 °C, precinto de la contramuestra, hora de pesaje, operador de báscula y código SICOM).
- Las alertas bloquean la factura hasta que se corrigen.

**Para el cliente:** menos rechazos en su recepción, menos reprocesos con su área contable y menos problemas en carretera por guías incompletas.

### 2. Cantidad que se puede comprobar

- Se concilia el peso de la báscula contra los galones corregidos a 60 °F, con tolerancia configurable (0,5 %).
- Lo que se sale de la tolerancia se marca. El despacho del 30/09 a QUIMSAM da −0,24 %, dentro del rango.

**Para el cliente:** confianza en que lo facturado coincide con lo despachado y menos motivos de reclamo.

### 3. Calidad con respaldo

- Cada despacho tendría densidad a 15 °C, API, temperatura, color y precinto de la contramuestra, con certificado de calidad generado del mismo registro.

**Para el cliente:** si hay una disputa por calidad, la contramuestra sellada y registrada protege a ambas partes.

### 4. Menos tiempo del camión del cliente en planta

- Antes de llegar, el transportador sube SOAT, revisión tecnomecánica, licencia, documentos del vehículo y del conductor, manifiesto y fotos de los sellos. KAMCA los revisa de antemano y aprueba o rechaza el ingreso.
- Se mide la espera de ingreso (17 min el 30/09).

**Para el cliente:** menos horas de camión parado, que es un costo directo de su flete.

### 5. Factura rápida y correcta

- Hoy la factura sale entre 8 y 24 horas después del despacho. En la demo se genera del mismo registro, al cerrar las alertas.

**Para el cliente:** recibe un único juego coherente (guía, remisión y factura) y menos notas crédito por correcciones.

### 6. Seguridad de la carga

- Fotos de cada sello y validación de los documentos del vehículo y del conductor.

**Para el cliente:** menor riesgo de adulteración o de que entre un vehículo no apto.

## Qué falta para que el cliente lo vea

| Pendiente | Detalle |
|---|---|
| Portal de cliente | Pedidos, cupo de crédito, seguimiento del despacho y descarga de certificados, remisiones y facturas. El prototipo anterior mencionaba pedido y orden de cargue (AP15); esta demo no lo incluye. |
| Datos reales | Casi todo está marcado «ejemplo» o «por conectar»: GPS, tanques, báscula, SICOM, factura electrónica DIAN. |
| Línea base de tiempos | Las metas (por ejemplo, despacho de 137 a 60 min) vienen del prototipo anterior y son estimaciones hasta medir dos semanas en planta. |

## Advertencia al presentarla

La demo muestra los errores reales del despacho del 30/09 a QUIMSAM. Si se enseña a ese cliente u a otro, conviene usar datos de ejemplo neutros, o explicar que esos errores son justo lo que la plataforma elimina.
