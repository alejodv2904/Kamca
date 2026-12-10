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
| comercial | tablero, indicadores, compras, transporte, despacho, documentos | parámetros de compra, enviar OC a aprobación, programar transporte, registrar viajes |
| logistica | transporte, recepción | programar transporte, registrar viajes de mulas |
| recepcion | recepción, laboratorio, inventario | cerrar recepciones |
| laboratorio | recepción, laboratorio, inventario, producción, despacho | guardar análisis, muestras de crudo y sus resultados, cerrar reprocesos |
| produccion | laboratorio, inventario, producción, barcaza | guardar balances, API de tanques, medición de turno, cerrar reprocesos |
| despacho | despacho, barcaza, documentos | generar documentos de despacho |
| operador | laboratorio, inventario, producción, barcaza (solo mira laboratorio y producción) | medición de turno de tanques (6:00 y 18:00) |
| porteria | recepción, despacho (solo mira) | registrar la llegada de las mulas (`porteria`, también recepción) |

Todos ven Tablero y Flujograma. El permiso se exige en el servidor, en cada
página (`exigirModulo`) y en cada acción (`exigirEscritura`); ocultar el menú es
solo cortesía. La tabla está en `lib/roles.ts`.

## Dónde está cada cosa

- `lib/calculos.ts` — fórmulas y formato es-CO (compra, conciliación, barcaza). Lo usan servidor y navegador.
- `lib/inventario.ts` — inventario de tanques: aforo (mm→bbl), VCF (ASTM D1250), barriles brutos y netos a 60 °F y toneladas, con el redondeo del Excel de Kamca. Puro. `lib/inventario-datos.ts` lee tanques, aforo y mediciones; `app/(app)/inventario/acciones.ts` trae `previsualizarMedicion` y `guardarMedicion` (permiso `medicion`, validan y calculan en el servidor).
- `lib/laboratorio.ts` — crudo: criterios (flash point 60–90 °C inclusive; agua y densidad sin límite hasta que Kamca lo dé) y `evaluarMuestra` (conforme → tanque 101, si no → 102 y reproceso). Puro. `app/(app)/laboratorio/acciones.ts` trae `tomarMuestra` → `registrarResultado` → `cerrarReproceso`; `lib/laboratorio-datos.ts` lee muestras y reprocesos.
- `lib/balance.ts` y `lib/cadena-datos.ts` — cadena del crudo (KAM-13): orden de compra → viaje de la mula (`transporte/acciones.ts`: `registrarViaje`, `registrarLlegada`) → muestra del viaje → recepción (el tanque 101/102 lo fija el laboratorio, aunque el resultado llegue después) → inventario → balance automático del día, de 06:00 a 06:00 (`produccion/acciones.ts`: `guardarBalanceAutomatico`). Las transferencias a la barcaza aún no se registran: el balance lo avisa.
- `lib/despacho.ts` — campos de la plantilla de cargue, validación y revisión (alertas que bloquean la emisión). Lo usan el formulario, el servidor, la ficha y el PDF.
- `lib/pdf-despacho.ts` — remisión, guía y certificado de calidad en un solo PDF (`/despacho/<id>/pdf`, con `pdf-lib`). Sin emitir o con alertas sale marcado «BORRADOR».
- `lib/db.ts`, `db/migraciones/` — acceso y esquema. `002_semilla.sql` trae las filas del prototipo; `007`–`009` traen los tanques reales, sus tablas de aforo (generadas del Excel con `scripts/aforo-desde-excel.py`) y las mediciones del 09-DIC; `ejemplo = 1` las marca como de muestra y el despacho del 30/09 a QUIMSAM es el único dato real.
- `app/(app)/<módulo>/` — cada módulo: `page.tsx` (servidor), componentes de cliente y `acciones.ts` (escrituras validadas en el servidor: la conciliación, la merma y el «conforme» se recalculan allí, no se confía en el navegador).
- `auditoria` — cada inicio de sesión y cada escritura queda registrada.

## Rediseño propuesto

`prototipo/index.html` es la versión compacta de la interfaz: menú de tres
rayitas, Inicio en una pantalla, módulos unificados, Proveedores con solicitudes
de ingreso y Configuración. Se abre con doble clic. `prototipo/CAMBIOS.md`
explica cómo pasarla a esta app.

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

Indicadores de mercado (Brent, WTI, TRM), mulas en ruta y
mapa son datos de ejemplo; GPS, báscula, SICOM y factura DIAN
siguen «por conectar». El flujograma es el trazado SVG original
(`lib/flujograma.ts`).
