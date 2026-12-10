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
| comercial | tablero, indicadores, compras, transporte, despacho, documentos | parámetros de compra, enviar OC a aprobación, programar transporte |
| logistica | transporte, recepción | programar transporte |
| recepcion | recepción, laboratorio, inventario | cerrar recepciones |
| laboratorio | recepción, laboratorio, inventario, producción, despacho | guardar análisis |
| produccion | laboratorio, inventario, producción, barcaza | guardar balances, API de tanques |
| despacho | despacho, barcaza, documentos | generar documentos de despacho |

Todos ven Tablero y Flujograma. El permiso se exige en el servidor, en cada
página (`exigirModulo`) y en cada acción (`exigirEscritura`); ocultar el menú es
solo cortesía. La tabla está en `lib/roles.ts`.

## Dónde está cada cosa

- `lib/calculos.ts` — fórmulas y formato es-CO (compra, conciliación, barcaza). Lo usan servidor y navegador.
- `lib/despacho.ts` — campos de la plantilla de cargue, validación y revisión (alertas que bloquean la emisión). Lo usan el formulario, el servidor, la ficha y el PDF.
- `lib/pdf-despacho.ts` — remisión, guía y certificado de calidad en un solo PDF (`/despacho/<id>/pdf`, con `pdf-lib`). Sin emitir o con alertas sale marcado «BORRADOR».
- `lib/db.ts`, `db/migraciones/` — acceso y esquema. `002_semilla.sql` trae las filas del prototipo; `ejemplo = 1` las marca como de muestra y el despacho del 30/09 a QUIMSAM es el único dato real.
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

Indicadores de mercado (Brent, WTI, TRM), mulas en ruta, tanques de planta y
mapa son datos de ejemplo; GPS, báscula, SICOM, factura DIAN y tablas de aforo
siguen «por conectar». El flujograma es el trazado SVG original
(`lib/flujograma.ts`).
