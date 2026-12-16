# ATHÉRA

**Entrena con propósito.** Planificación semanal, registro de entrenamientos y análisis de progreso.
Aplicación web progresiva (PWA), *local-first*: funciona sin conexión, sin cuentas y sin backend.
Todos los datos se guardan en el dispositivo (IndexedDB).

## Funcionalidades

| Módulo | Qué incluye |
| --- | --- |
| Inicio | Entreno de hoy, reanudar entreno en curso, semana, racha y objetivos, próximas sesiones, resumen de 7 días y observaciones del coach. Widgets configurables. |
| Plan | Plan semanal (plantilla lunes–domingo) y semana concreta: crear, editar, duplicar, mover (con conflictos, avisos de recuperación y fechas sugeridas), saltar, cancelar, eliminar y reordenar ejercicios (arrastrar o subir/bajar en la hoja de cada ejercicio). Dos caminos para crear la semana (con Atlas o a mano, con puntos de partida y ejercicios propuestos por Atlas) y un plan de ejemplo para aprender. Análisis semanal. |
| Asistente | 13 preguntas en 7 pasos. Motor determinista que compara distribuciones con un sistema de puntuación y explica la elección. La propuesta es editable y se guarda como un plan normal. |
| Biblioteca | 89 ejercicios con músculos principales/secundarios, equipamiento, patrón, técnica, consejos y errores comunes. Búsqueda sin acentos, filtros, favoritos, recientes y ejercicios propios. |
| Entreno activo | Pantalla inmersiva: series con peso, repeticiones, RIR, RPE y tipo (calentamiento, efectiva, drop, al fallo), «última vez» con copia, propagación de valores, temporizador de descanso persistente, cardio con métricas manuales y resumen con récords y comparación. Se guarda cada acción; se puede recargar y reanudar. |
| Progreso | Periodos semana/mes/3m/6m/año/personalizado, volumen y sesiones semanales, series efectivas por grupo, mapa de actividad, progresión por ejercicio (carga, reps, 1RM *estimado*, volumen). |
| Anatomía | Mapa anterior/posterior con zonas de toque por músculo, mapa de calor con datos reales y ficha de cada músculo. |
| Coach | Motor de reglas local: frecuencia, recuperación, progresión, equilibrio y constancia, cada observación con su evidencia. |
| Historial | Calendario con intensidad y estados, filtros y detalle de cada sesión (con snapshot histórico de los ejercicios). |
| Perfil | Ajustes, metodología configurable, objetivos semanales, logros, medidas corporales, copia de seguridad, importación validada y restablecimiento. |

## Requisitos

- Node.js 20 o superior (desarrollado con Node 25) y npm.

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:5173
```

El service worker solo se activa en el build de producción (`npm run build && npm run preview`).

## Scripts

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Typecheck + build de producción en `dist/` (incluye service worker y manifest) |
| `npm run preview` | Sirve el build de producción |
| `npm run typecheck` | TypeScript en modo estricto |
| `npm run lint` | ESLint |
| `npm test` | Tests unitarios e integración (Vitest + fake-indexeddb) |
| `npm run test:e2e` | Tests end-to-end (Playwright; compila y sirve el build automáticamente) |
| `npm run validate` | Typecheck + lint + tests + build |

Primera vez con Playwright: `npx playwright install chromium`.

## Tests

- **Unitarios (dominio)**: volumen, e1RM, series efectivas, agregación muscular, frecuencia, récords, rachas, logros, objetivos, recuperación, conflictos de calendario, análisis semanal, motor de planificación, coach, anatomía, búsqueda y validación de copias.
- **Integración (IndexedDB)**: esquema y migraciones, repositorios, persistencia y reanudación de entrenos, creación de planes y sincronización de semanas, edición/archivado de ejercicios con historial, copia y restauración.
- **E2E**: onboarding, plan semanal, añadir ejercicios, iniciar entreno, registrar series, recargar y reanudar, completar, historial, progreso, exportar/restaurar, navegación, tema oscuro y funcionamiento sin conexión.

## Despliegue en Vercel

No requiere backend, base de datos ni variables de entorno.

1. Importa el repositorio en Vercel (framework detectado: Vite).
2. Build command `npm run build`, output `dist` (ya configurado en `vercel.json`).
3. `vercel.json` incluye el *fallback* SPA hacia `index.html`, cabeceras sin caché para `sw.js` y caché inmutable para `/assets`.

Desde la CLI: `npx vercel --prod`.

### Analíticas de visitas

La app incluye [Vercel Web Analytics](https://vercel.com/docs/analytics) (`@vercel/analytics`, componente `<Analytics />` en `src/main.tsx`). Para ver datos, activa *Analytics* en el proyecto de Vercel y despliega. Solo cuenta visitas y páginas vistas, sin cookies; nunca envía datos de entrenamiento. Sin conexión no envía nada.

### Variables de entorno

Ninguna. La aplicación no usa claves ni servicios externos.

## Instalación como app

- **iPhone/iPad (Safari)**: Compartir → «Añadir a pantalla de inicio».
- **Android/Chrome/Edge**: menú → «Instalar aplicación» (o el botón en Perfil → Instalar).

El icono de instalación, el favicon y el logotipo de la interfaz salen del mismo original (`scripts/assets/athera-logo.jpeg`). Los PNG de la PWA se regeneran con `node scripts/generate-icons.mjs`.

## Ilustraciones de técnica

- 127 de los 165 ejercicios de la biblioteca tienen ilustración (dos posturas, inicio y final, o una en cardio), adaptadas de [Everkinetic](https://github.com/everkinetic/data) (Greg Priday) bajo **CC BY-SA 4.0**. Las versiones adaptadas (trazo sin fondo, coloreado según el tema) están en `public/ill/` con su `LICENSE.txt` y se comparten con la misma licencia. El crédito está en **Ajustes → Acerca de**.
- Se regeneran con `node scripts/import-illustrations.mjs` (SVG) y `python3 scripts/import-raster-illustrations.py` (dibujos que solo existen en PNG; requiere Pillow), ambos fijados a un commit concreto. La correspondencia ejercicio → ilustración está en `src/db/seed/illustrations.ts`: el mismo movimiento o una variante que se ve igual.
- Los ejercicios sin dibujo muestran su figura anatómica en el mismo estilo de línea. No se precargan al instalar: cada ilustración se guarda la primera vez que se ve y después funciona sin conexión; si no carga, se usa la figura.
- Los ejercicios propios pueden llevar una foto del usuario (reducida a ~900 px, guardada solo en el dispositivo e incluida en las copias) o la ilustración de un movimiento parecido.

## Datos y privacidad

- Todo se guarda localmente en IndexedDB; tus datos de entrenamiento nunca se envían a ningún servidor (las analíticas de Vercel solo cuentan visitas anónimas).
- No hay sincronización entre dispositivos. Borrar los datos del navegador elimina tus datos: exporta copias desde **Perfil → Datos y copias**.
- La app solicita almacenamiento persistente al navegador para reducir el riesgo de purgado.

## Limitaciones conocidas

- **Registro a posteriori**: se puede apuntar un entreno de hasta 14 días atrás; se coloca a las 18:00 de ese día y los récords de entrenos posteriores ya guardados no se recalculan automáticamente.

- **Segundo plano**: los navegadores (especialmente iOS) suspenden la página en segundo plano. El temporizador nunca pierde la cuenta (se calcula con marcas de tiempo), pero el aviso sonoro solo suena con la app abierta. Las notificaciones locales requieren permiso y, en iOS, la app instalada (16.4+).
- **Vibración**: `navigator.vibrate` no existe en Safari/iOS.
- **Ilustraciones**: no se incluyen fotos de ejercicios (licencias y uso sin conexión). Cada ejercicio muestra un mapa anatómico propio con sus músculos y un icono de equipamiento; el modelo admite `imageRef` para imágenes con licencia en el futuro.
- **Idioma**: solo español. Las etiquetas de dominio están centralizadas en `src/i18n/es.ts`; el texto de las pantallas aún no está extraído a diccionarios.
- **Estimaciones**: el 1RM estimado, las ventanas de recuperación y las series efectivas son aproximaciones documentadas en `docs/METHODOLOGY.md`, nunca mediciones.
- **Notas de restricciones** del asistente: se guardan pero no se interpretan automáticamente (sí se aplican los patrones de movimiento a evitar).

## Documentación

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — arquitectura, capas, decisiones y roadmap.
- [`docs/DATABASE.md`](docs/DATABASE.md) — esquema IndexedDB, migraciones y formato de copia.
- [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md) — cálculos y heurísticas.
