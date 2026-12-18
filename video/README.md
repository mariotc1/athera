# Vídeos de ATHÉRA

Vídeos promocionales hechos con [Remotion](https://www.remotion.dev) a partir de la app real.
Carpeta independiente: no afecta a la app ni a su tamaño.

| Vídeo | Duración | Contenido |
| --- | --- | --- |
| `Demo` | ~2:10 | La demo completa: el dolor, ATHÉRA como solución y todas las funciones. Guion de voz en `GUION-DEMO.md` |
| `Lanzamiento` | ~41 s | Gancho, logo, Atlas, registrar una serie y el descanso, el cuerpo, racha y medallas, tarjeta para compartir y cierre |
| `Atlas` | ~15 s | Atlas rotando en el inicio y lo que haces bien y mal |
| `Cuerpo` | ~14 s | El mapa del cuerpo y la técnica ilustrada |
| `Entreno` | ~13 s | Apuntar una serie y descansar viendo lo siguiente |
| `Comparte` | ~15 s | Racha, medallas y la tarjeta para compartir |

Formato 4:5 (el que más ocupa en el feed de LinkedIn e Instagram) a 2160 × 2700, el doble de 1080 × 1350 para que LinkedIn parta de un original nítido; 30 fps, H.264. Sin
música: añádela en CapCut o en LinkedIn si quieres (el feed reproduce en silencio por defecto).

## Regenerar

Con la app compilada y servida (`npm run build && npx vite preview --port 4174` en la raíz):

```bash
npm i --prefix video            # una vez
cp src/assets/fonts/*.woff2 video/public/fonts/
npx tsx video/seed.ts           # historial sintético de 4 semanas (nunca datos reales)
node video/capture.mjs          # capturas a 3× y clips de interacción de la app real
node video/capture-demo.mjs     # material extra de la demo (asistente, técnica, sin cobertura…)
node video/render.mjs           # todos los vídeos en video/out/ (o: node video/render.mjs Atlas)
node video/render-capcut.mjs    # la demo troceada por escenas, con y sin textos, para CapCut
npm run studio --prefix video   # editor visual para retocar escenas
```

Remotion es gratuito para particulares y equipos de hasta tres personas; para empresas más grandes
requiere licencia (https://www.remotion.dev/license).
