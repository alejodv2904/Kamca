# KAMCA · Plataforma de operaciones

Planta Mamonal, Cartagena. Next.js 16 (App Router) + libSQL/SQLite. Nació del
prototipo `kamca-plataforma.html`; los 12 módulos son ahora rutas reales con
datos guardados en base de datos, ingreso con usuario y permisos por rol.

## Arrancar

```bash
npm install
cp .env.example .env.local     # y ponga un SESSION_SECRET (ver el archivo)
npm run migrar                 # opcional: el servidor ya lo hace solo al arrancar (instrumentation.ts)
npm run crear-admin            # pide correo, nombre y clave (la clave no se ve ni se guarda en ningún archivo)
npm run dev
```

Requiere Node 24 o superior. La base por defecto es un archivo local
(`data/kamca.sqlite`, fuera de git). Para Turso: `KAMCA_DB_URL` y
`KAMCA_DB_TOKEN`. **No** use las variables de Control Urbano.

Otros usuarios: `npm run crear-usuario -- <rol>` (roles abajo).
Comprobar el cálculo contra las cifras del prototipo: `npm run verificar`.

## Roles

| Rol | Entra a | Escribe |
|---|---|---|
| admin, gerencia | todo | todo (solo ellos aprueban órdenes de compra) |
| comercial | tablero, tablero comercial, indicadores, compras, transporte, despacho, documentos | parámetros de compra, enviar OC a aprobación, programar transporte, registrar viajes, nominaciones |
| logistica | transporte, recepción | programar transporte, registrar viajes de mulas, transportadoras y sus usuarios, documentos de vehículos |
| recepcion | recepción, laboratorio, inventario | cerrar recepciones |
| laboratorio | recepción, laboratorio, inventario, producción, despacho | guardar análisis, muestras de crudo y sus resultados, cerrar reprocesos |
| produccion | laboratorio, inventario, producción, barcaza | guardar balances, API de tanques, medición de turno, cerrar reprocesos |
| despacho | despacho, barcaza, documentos, tablero comercial (solo mira) | generar documentos de despacho |
| operador | laboratorio, inventario, producción, barcaza (solo mira laboratorio y producción) | medición de turno de tanques (6:00 y 18:00) |
| porteria | recepción, despacho (solo mira) | registrar la llegada de las mulas (`porteria`, también recepción) |
| transportadora | solo Transporte, y solo los viajes y documentos de su empresa (sin resultados de laboratorio ni recepción) | registrar viajes con manifiesto, reportar novedades en ruta, registrar documentos |

Todos los roles internos ven Tablero y Flujograma; la transportadora (externa) entra directo a Transporte (`inicioDe` en `lib/roles.ts`). El permiso se exige en el servidor, en cada
página (`exigirModulo`) y en cada acción (`exigirEscritura`); ocultar el menú es
solo cortesía. La tabla está en `lib/roles.ts`.

## Dónde está cada cosa

- `lib/calculos.ts` — fórmulas y formato es-CO (compra, conciliación, barcaza). Lo usan servidor y navegador.
- `lib/inventario.ts` — inventario de tanques: aforo (mm→bbl), VCF (ASTM D1250), barriles brutos y netos a 60 °F y toneladas, con el redondeo del Excel de Kamca. Puro. `lib/inventario-datos.ts` lee tanques, aforo y mediciones; `app/(app)/inventario/acciones.ts` trae `previsualizarMedicion` y `guardarMedicion` (permiso `medicion`, validan y calculan en el servidor).
- `lib/laboratorio.ts` — crudo: criterios (flash point 60–90 °C inclusive; agua y densidad sin límite hasta que Kamca lo dé) y `evaluarMuestra` (conforme → tanque 101, si no → 102 y reproceso). Puro. `app/(app)/laboratorio/acciones.ts` trae `tomarMuestra` → `registrarResultado` → `cerrarReproceso`; `lib/laboratorio-datos.ts` lee muestras y reprocesos.
- `lib/balance.ts` y `lib/cadena-datos.ts` — cadena del crudo (KAM-13): orden de compra → viaje de la mula (`transporte/acciones.ts`: `registrarViaje`, `registrarLlegada`) → muestra del viaje → recepción (el tanque 101/102 lo fija el laboratorio, aunque el resultado llegue después) → inventario → balance automático del día, de 06:00 a 06:00 (`produccion/acciones.ts`: `guardarBalanceAutomatico`). Las transferencias a la barcaza aún no se registran: el balance lo avisa.
- `lib/transporte.ts` — manifiesto de carga y novedades en ruta (KAM-15, de la visita a planta del 10-DIC-2026). Puro. `revisarManifiesto` rechaza el viaje si el destino no es la planta KAMCA en Mamonal («lo que no viene para acá no se carga»); un manifiesto no se repite por transportadora. `transporte/acciones.ts`: `registrarViaje` (con transportadora, manifiesto, origen y destino) y `registrarNovedad` (varado, desvío, retraso, documentos vencidos, otra; la transportadora solo sobre sus viajes). El Tablero muestra el crudo en camino con sus novedades y el inventario de la última medición de turno.
- Portal de transportadoras (`014`): cada empresa está en `transportadoras` y cada usuario externo queda atado a la suya (`usuarios.transportadora`); todos los usuarios de una empresa ven sus viajes y documentos. Logística (y gerencia/admin) registra empresas, crea usuarios con una clave al azar que se muestra una vez, la renueva o desactiva el usuario (`Empresas.tsx`). `documentos_transporte`: SOAT, técnico-mecánica y póliza por placa; licencia y curso de mercancías peligrosas por cédula. `lib/transporte.ts`: `estadoDocumento` (vencido, por vencer a 15 días, vigente) y `revisarDocumentosViaje`: un viaje con un documento vencido del vehículo o del conductor no se carga. Los avisos salen en Transporte y en el Tablero.
- `lib/comercial.ts`, `app/(app)/comercial/` — tablero comercial: producto en tanque (última medición de turno; IFO 380 de la barcaza convertido de t a bl con su API), en tránsito (viajes con manifiesto en ruta) y nominado (`015`, `nominaciones`: nominada → confirmada → cumplida o cancelada). Libre para nominar = en tanque − nominado pendiente.
- `lib/despacho.ts` — campos de la plantilla de cargue, validación y revisión (alertas que bloquean la emisión). Lo usan el formulario, el servidor, la ficha y el PDF.
- `lib/pdf-despacho.ts` — remisión, guía y certificado de calidad en un solo PDF (`/despacho/<id>/pdf`, con `pdf-lib`). Sin emitir o con alertas sale marcado «BORRADOR».
- `lib/db.ts`, `db/migraciones/` — acceso y esquema. `002_semilla.sql` trae las filas del prototipo; `007`–`009` traen los tanques reales (capacidades nominales en `013`: 2 × 8.000 + 5 × 800 = 20.000 bl, de la visita), sus tablas de aforo (generadas del Excel con `scripts/aforo-desde-excel.py`) y las mediciones del 09-DIC; `ejemplo = 1` las marca como de muestra y el despacho del 30/09 a QUIMSAM es el único dato real.
- `app/(app)/<módulo>/` — cada módulo: `page.tsx` (servidor), componentes de cliente y `acciones.ts` (escrituras validadas en el servidor: la conciliación, la merma y el «conforme» se recalculan allí, no se confía en el navegador).
- `auditoria` — cada inicio de sesión y cada escritura queda registrada.

## Interfaz

Estructura de aplicación de escritorio (`components/Shell.tsx`):

- **Menú lateral fijo** con iconos, agrupado en General, Compra y logística,
  Planta y Venta. Se pliega a solo iconos con el botón de abajo o `Ctrl/⌘ B`
  (se recuerda en la cookie `kamca-lateral`). En pantallas de menos de 900 px
  se abre encima con el botón de tres rayitas.
- **Barra de herramientas**: miga de pan (planta › grupo › módulo), búsqueda,
  tema claro/oscuro y menú del usuario.
- **Paleta de comandos** (`Ctrl/⌘ K`, `components/Paleta.tsx`): escribir para
  saltar a un módulo o cambiar el tema; no distingue tildes.
- **Barra de estado** abajo: conexión, planta, rol y hora de Colombia.
- En escritorio la ventana queda fija y solo se desplaza el área de trabajo.

## Pantallas de captura

| Pantalla | Dónde | Quién escribe |
|---|---|---|
| Registrar viaje (manifiesto y tiquete de origen) | Transporte | transportadora, logística, comercial |
| Reportar novedad en ruta | Transporte | transportadora, logística, comercial |
| Registrar llegada | Recepción · «Portería» | portería, recepción |
| Recepción de la mula (asistente 3.1–3.11) | Recepción | recepción |
| Tomar muestra · resultado · cerrar reproceso | Laboratorio | laboratorio (cerrar: también producción) |
| Medición de turno (06:00 / 18:00) | Inventario (con el estado de hoy por tanque y turno) | operador, producción |
| Documentos de vehículos y conductores | Transporte | transportadora, logística, comercial |
| Transportadoras y usuarios | Transporte | logística |
| Nominaciones | Tablero comercial | comercial |
| Balance del día | Producción | producción |

## Integraciones pendientes (dónde se conectan)

Faltan los accesos de cada sistema externo; la plataforma ya tiene el punto donde entra cada dato:

- **GPS de los transportistas** → hoy el viaje se crea a mano (`registrarViaje` en `app/(app)/transporte/acciones.ts`) y la tabla `mulas` es de ejemplo. Con la API: crear o actualizar `viajes` y posición/ETA desde el proveedor; la llegada puede marcarse sola por geocerca (`registrarLlegada`).
- **Software de contabilidad / factura DIAN** → los despachos (`despachos`) y las recepciones (`recepciones`, con su OC) son los documentos a enviar; falta la API del proveedor contable.
- **SCADA de Kamca** (controlador Schneider, red Modbus) → niveles (mm) y temperaturas por tanque entrarían como `mediciones_tanque` con `origen = 'scada'`, usando el mismo cálculo de `lib/inventario.ts`. Hoy las señales de nivel no son confiables (en la visita solo el 105 cuadraba con el sondeo), así que la medición manual sigue siendo la oficial; con la integración se pueden comparar SCADA y manual para detectar sensores dañados.
- **Medidores de flujo del llenadero (FT-401A/B/C, t/h)** → si funcionan, darían los kilos de cada carga/descarga como respaldo de la báscula.

## Rediseño propuesto

`prototipo/index.html` es la versión compacta de la interfaz: menú de tres
rayitas, Inicio en una pantalla, módulos unificados, Proveedores con solicitudes
de ingreso y Configuración. Se abre con doble clic. `prototipo/CAMBIOS.md`
explica cómo pasarla a esta app.

## Pasar a la base real

La demo en Vercel usa una base temporal (`/tmp` de cada instancia: lo guardado se pierde). Para la base real:

1. Cree la base en Turso: `turso db create kamca`, y saque la URL (`turso db show kamca --url`) y un token (`turso db tokens create kamca`).
2. Pruébela desde su equipo, con las dos variables:
   `KAMCA_DB_URL=libsql://… KAMCA_DB_TOKEN=… npm run probar-base`. Aplica las migraciones, revisa tablas, tanques y aforo, escribe una fila de prueba y la deshace, y avisa lo que falta.
3. Con las mismas variables, `npm run crear-admin` (y `npm run crear-usuario -- <rol>` para cada persona).
4. En Vercel: `KAMCA_DB_URL`, `KAMCA_DB_TOKEN`, `SESSION_SECRET` y `KAMCA_ACCESO_DIRECTO=0` (sin esto cualquiera entra sin clave). Vuelva a desplegar.
5. Vuelva a correr `npm run probar-base`: debe decir «Base lista».

## Demo en Vercel

- **Reiniciar demo**: Administrador y Gerencia lo tienen en el menú del usuario
  (arriba a la derecha). Borra recepciones, análisis, balances y cambios, y
  vuelve a cargar la semilla `002`. Usuarios y auditoría se conservan. Solo
  aparece con el acceso directo activo.
- **Para que lo guardado no se pierda**, conecte una base Turso (plan
  gratuito): cree la base (`turso db create kamca-demo`), saque la URL
  (`turso db show kamca-demo --url`) y un token (`turso db tokens create
  kamca-demo`), y póngalos en Vercel como `KAMCA_DB_URL` y `KAMCA_DB_TOKEN`.
  Las migraciones se aplican solas al primer arranque. Sin esto, la base vive en
  `/tmp` de cada instancia: lo guardado puede no verse en la siguiente visita.
- Las horas se guardan en UTC y se muestran en hora de Colombia (`fmtFecha`).

## Lo que sigue siendo del prototipo

Indicadores de mercado (Brent, WTI, TRM), la posición GPS de las mulas en ruta y el
mapa son datos de ejemplo (los viajes con manifiesto y sus novedades sí son reales); GPS, báscula, SICOM y factura DIAN
siguen «por conectar». El flujograma es el trazado SVG original
(`lib/flujograma.ts`).
