# Proyecto: automatización para Puerto Bita y su cliente KAMCA

**Contexto (14 oct 2026):** la Sociedad Portuaria BITA RM S.A. (Puerto Bita, Mamonal Km 3, Cartagena) nos llamó para hacer una automatización. C.I. KAMCA Energy S.A.S. es su cliente: compra crudo, produce nafta e IFO 380, despacha nafta en mulas e IFO 380 en la barcaza Opita.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `01_Documentos_KAMCA/` | Documentos originales de KAMCA: plantilla de cargue de nafta del 30/09/2026 con las notas de báscula selladas por Bita (*Documento 466.pdf*), guía 3035 y remisión 654 (*QOO-869 … NAFTA.pdf*), informe de empresa (*KAMCA_Energy_Informe.pdf*) y *Preguntas KAMCA Energy S.A.S.pdf*. **Ignorada por Git: son documentos del cliente** |
| `03_Entregables_KAMCA/` | Copias locales de la plataforma web (`kamca-plataforma.html`), del flujograma con Gantt (`kamca-flujograma-gantt.html`) y el guion del video (`video-kamca-guion-en.md`). **Ignorada por Git** |
| `prototipo/` | Versión compacta de la plataforma, de 12 a 6 módulos (`index.html`, `CAMBIOS.md`, `USUARIOS-DEMO.md`). Sí va en Git |
| `app/`, `components/`, `lib/`, `db/`, `scripts/`, `public/` | Código de la plataforma real (Next.js); ver `README.md`. Es el repo `Nicky-AC/kamca` |

No hay carpeta `02`: era la de Puerto Bita y se movió a `Equipo/Puerto_Bita/`. No se renombra esta carpeta porque es el repositorio.

*Puerto Bita es un proyecto aparte: su carpeta está en `Equipo/Puerto_Bita/` (movida el 15 oct 2026).*

## Entregables publicados (privados; se comparten desde el menú Compartir)

- Presentación principal de KAMCA (15 diapositivas): https://claude.ai/artifact/CUccn45ohZC6Yr83m33u9N
- Presentación de impacto (13 diapositivas): https://claude.ai/artifact/4p1AgCzPvLCb2ee4LJbtj1
- Plataforma web navegable (12 módulos): https://claude.ai/artifact/AyAvYpSZfGKyeiioYkEkYU
- Flujograma por carriles y Gantt de 38 semanas: https://claude.ai/artifact/6iGt3yUs1ttH7tHN73TPHg

## Pendiente

- Definir el alcance con el puerto: sus propios procesos, la operación de KAMCA o la interfaz entre los dos.
- Conseguir la hoja de la barcaza Opita y los datos reales de KAMCA (volúmenes, tiempos, costos).
- Confirmar si la Opita atraca en Bita (el RCTO describe barcazas de 45 × 12 × 2 m) y el estado de la concesión.

## Despliegue

El código se despliega desde la rama `main` en Vercel. El ingreso directo (un clic) se apaga con `KAMCA_ACCESO_DIRECTO=0`.
