# KAMCA: versión compacta (prototipo)

Prototipo: `index.html` (un solo archivo, se abre con doble clic). Se rehízo a partir de la captura del tablero, porque el código está en el PC del trabajo.

## Módulos: de 12 a 6

| Menú nuevo | Antes | AP |
|---|---|---|
| 01 Inicio | 01 Tablero + 12 Flujograma y tiempos | AP17 |
| 02 Compras | 02 Indicadores de compra + 03 Compras | AP1–3 |
| 03 **Proveedores (nuevo)** | — | AP1·3 |
| 04 Transporte y recepción | 04 Transporte y GPS + 05 Recepción en planta + 06 Laboratorio | AP4–11 |
| 05 Tanques y producción | 07 Inventario de tanques + 08 Producción y balance + 10 Barcaza Opita | AP12–14 |
| 06 Despacho y facturación | 09 Despacho de nafta + 11 Documentos y factura | AP15·16 |

Los módulos que se unieron quedan como **pestañas** dentro del módulo nuevo. No se pierde ninguna pantalla.

La numeración y los códigos AP de esta tabla son solo una referencia para la migración. **La interfaz ya no muestra números de módulo, códigos AP ni subtítulos** en ninguna parte.

## Qué cambia en la interfaz

- Se quita la barra lateral fija. Los módulos van en un **menú de tres rayitas** (arriba a la izquierda) que se abre encima del contenido.
  - El menú muestra solo los nombres, en dos grupos: Módulos y Sistema.
- La barra superior mide 48 px: menú, KAMCA, nombre del módulo y el icono del usuario.
- **Inicio** en 3 bloques:
  - **Bienvenida**: saludo según la hora y resumen del día ("2 al día, 1 en riesgo, 2 atrasados…").
    - Barra con el reparto de estados y botón que lleva a lo más urgente.
    - A la derecha, Brent, TRM, margen por mula y último despacho.
  - **Procesos de hoy**: 6 tarjetas, cada una con un anillo de progreso: Compras, Transporte y recepción, Laboratorio, Barcaza Opita, Balance de masa, Despacho y factura.
    - Cada tarjeta muestra el estado (al día / en riesgo / atrasado / pendiente) y el tiempo de gestión con su punto de semáforo.
    - Verde para menos de 30 min, amarillo de 30 min a 2 h y rojo para más de 2 h. Estos umbrales son una propuesta y hay que confirmarlos.
  - **Alertas abiertas** en dos columnas.
- El avance de cada proceso es de ejemplo, salvo la barcaza (654,9 de 1.400 t). En la app real se calcula con los registros del día: OC aprobadas, mulas pesadas, muestras completas, etc.
- Lo que salió de Inicio quedó en su módulo:
  - Crudo en tanques: Tanques y producción.
  - Mulas en ruta: Transporte y recepción.
  - Resumen de proveedores: Proveedores.
  - El detalle de cuellos de botella y el flujo del proceso quedan como indicadores dentro de cada módulo.
- Todo lo que se ve en Inicio se puede tocar y lleva al módulo y pestaña que corresponde.
- **Color solo en el semáforo**:
  - Todo lo demás es gris neutro: etiquetas REAL / EJEMPLO / POR CONECTAR, pestañas, botones y listas de chequeo.
  - Los estados (Al día, Vencido, Crítica…) llevan solo un punto de semáforo; el texto va neutro.
- Tipografía más chica (13 px base), tarjetas con menos relleno y separación de 8–10 px.

## Cuadros clicables

Todo cuadro de información lleva a su detalle. Al llegar, el cuadro de destino se resalta unos segundos.

| Se toca en… | Lleva a… |
|---|---|
| Inicio: Brent / TRM / margen / último despacho | Indicadores de compra / calculadora de margen / tabla de despachos |
| Inicio: barra de estados (al día, en riesgo, atrasado, pendiente) | Resalta en Inicio los procesos con ese estado |
| Inicio: tarjeta de cada proceso | La tabla de ese proceso (órdenes, báscula, laboratorio, barcaza, balance, plantilla) |
| Inicio: cada alerta | La plantilla del despacho o la revisión de la hoja de la barcaza |
| Indicadores de cada módulo (fila superior) | La pestaña y el cuadro que explican ese número |
| Filas de órdenes de compra, báscula y vencimientos | Ficha del proveedor correspondiente |
| Fila de laboratorio | Despacho o pesaje que originó la muestra |

- Los cuadros clicables cambian de borde al pasar el mouse.
- También se pueden abrir con el teclado: Tab para llegar y Enter para abrir.
- En Next.js: un `Link` con `href="/modulo?tab=…#cuadro"`, y al cargar se resalta el `id` de destino.

## Ingreso (login)

- Pantalla de ingreso con correo, clave (con botón "Mostrar") y "Recordarme en este equipo".
- Usuarios de demostración por rol: ver `USUARIOS-DEMO.md`. Cada rol ve solo los módulos que le da la matriz de permisos.
  - En los módulos de solo lectura aparece un aviso y se ocultan los botones de editar.
  - Si un rol toca algo sin acceso, sale un aviso y no navega.
- "Cerrar sesión" (menú del usuario) vuelve a la pantalla de ingreso.
- **Es solo de demostración:** las claves están dentro del HTML. En Next.js el ingreso lo valida el servidor.

## Usuario arriba a la derecha

- Icono redondo en la esquina superior derecha. Al tocarlo se abre un menú con:
  - Nombre y rol.
  - Mi perfil, Configuración y Supuestos a confirmar.
  - Cerrar sesión.
- El botón "Supuestos · 7" salió de la barra y ahora está dentro de este menú.

## Configuración (nuevo, menú 07 · grupo "Sistema")

- **Mi perfil**: nombre, cargo, correo, teléfono, planta y pantalla al ingresar. Botón para cambiar clave.
- **Usuarios y permisos**:
  - Lista de usuarios por rol con su estado y último ingreso.
  - Matriz de permisos módulo × rol: Edita / Ve / sin acceso.
  - Los usuarios son de ejemplo, salvo el administrador.
- **Parámetros**:
  - Umbrales del semáforo, que cambian Inicio en vivo.
  - Capacidad de la barcaza, tolerancia de conciliación, temperatura de referencia y barriles por mula.
  - Plazos de aviso de factura pendiente y de documentos de proveedor.
  - Estado de las integraciones: Brent/TRM, báscula, GPS, tablas de aforo y SICOM.
- **Avisos**: interruptores para cada tipo de notificación.
- En el prototipo los parámetros se guardan en el navegador. En Next.js deben ir a una tabla `parametros` por planta, y los permisos a `roles` y `permisos`.

## Proveedores (nuevo)

Sirve para que KAMCA revise las **solicitudes de ingreso** que mandan los proveedores.

**Pestaña "Solicitudes de ingreso":**
- **Cuadro derecho:** lista de proveedores que enviaron su solicitud. Muestra estado, placa, conductor, fecha y cuántos documentos adjuntaron. Tiene filtro por estado.
- **Cuadro izquierdo:** al tocar una solicitud se ven los datos del vehículo y del conductor y los **7 documentos** que el proveedor subió:
  - SOAT, revisión tecnomecánica y licencia de conducción, con fecha de vencimiento.
  - Documentos del vehículo, documentos del conductor y manifiesto de carga.
  - Fotos de los sellos, en miniatura.
- **Revisión de cada documento:** Ver, Aprobar o Rechazar. Un documento vencido o que falta no se puede aprobar.
- **Decisión sobre el ingreso:**
  - "Aprobar ingreso" se habilita solo cuando los 7 documentos están aprobados.
  - "Rechazar ingreso" rechaza la solicitud completa.
  - "Pedir corrección" genera un link nuevo para que el proveedor reenvíe lo que falta.
- **Estados:** Nueva, En revisión, Lista para aprobar, Incompleta (falta o hay un documento vencido o rechazado), Aprobada y Rechazada.
- **"+ Generar link":**
  - Pide proveedor, a quién se envía (correo o celular) y fecha de ingreso.
  - Crea el link con botones para copiarlo, enviarlo por correo o por WhatsApp, o ver el formulario.
- **Formulario del proveedor** (lo que abre con el link, sin usuario ni clave):
  - Pide datos de la empresa, del vehículo y del conductor, y la fecha de ingreso.
  - Pide adjuntar los 7 documentos (PDF o foto; los sellos aceptan varias fotos) y la fecha de vencimiento de SOAT, tecnomecánica y licencia.
  - Si falta algo, no deja enviar. Al enviar, la solicitud aparece en la lista de KAMCA.
- **Pestaña "Directorio":** el directorio y la ficha de proveedores de antes. Ahí siguen llegando los enlaces desde Compras y Recepción.

**Limitación del prototipo:**
- Las solicitudes nuevas y las revisiones se guardan solo en el navegador donde se usan.
- Por eso un proveedor en otro computador no puede enviarle la solicitud a KAMCA todavía.
- Para eso hace falta la app real con servidor: Next.js con una tabla `solicitudes` y otra `documentos_solicitud`, y los archivos en un almacenamiento como Vercel Blob o S3.

## Para pasarlo a Next.js

1. Layout: reemplazar la barra lateral por una barra superior y un componente `Drawer` con la lista de módulos de la tabla.
2. Rutas: dejar 6 rutas (`/`, `/compras`, `/proveedores`, `/recepcion`, `/tanques`, `/despacho`). Los módulos viejos pasan a ser pestañas (`?tab=`), y las rutas viejas redirigen a la nueva.
3. Inicio: usar la grilla del prototipo (`.kpis`, `.grid3`, `.flow`) y los mismos datos que ya muestra el tablero.
4. Proveedores: tabla `proveedores` (nombre, tipo, ciudad, evaluación) y `documentos_proveedor` (tipo, vence, estado).
5. Supuestos: copiar los 7 supuestos reales de la §11. Los del prototipo son provisionales.
