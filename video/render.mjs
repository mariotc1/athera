/**
 * Renderiza los vídeos a MP4 (H.264, al doble de resolución: 2160 × 2700) en video/out/. Uso: node video/render.mjs [Lanzamiento Atlas …]
 * Sin argumentos, todos. También hace un póster (primer fotograma con contenido) por vídeo.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition, getCompositions } from '@remotion/renderer';

const here = path.dirname(fileURLToPath(import.meta.url));
const serveUrl = await bundle({ entryPoint: path.join(here, 'src', 'index.ts'), publicDir: path.join(here, 'public') });
const wanted = process.argv.slice(2);
const all = await getCompositions(serveUrl);
for (const c of all.filter((x) => !wanted.length || wanted.includes(x.id))) {
  const composition = await selectComposition({ serveUrl, id: c.id });
  const output = path.join(here, 'out', `athera-${c.id.toLowerCase()}.mp4`);
  await renderMedia({ composition, serveUrl, codec: 'h264', crf: 17, scale: 2, outputLocation: output, concurrency: 6, onProgress: ({ progress }) => process.stdout.write(`\r${c.id} ${Math.round(progress * 100)}%`) });
  await renderStill({ composition, serveUrl, output: output.replace('.mp4', '-poster.jpg'), frame: Math.min(composition.durationInFrames - 1, 150), imageFormat: 'jpeg', scale: 2 });
  console.log(`\n✓ ${output}`);
}
