/**
 * La demo troceada para editarla en CapCut: un MP4 por escena, numerados en orden, en dos versiones
 * (con los textos y sin ellos, para escribirlos en CapCut). Mismo tamaño y calidad que el vídeo entero.
 *
 * Uso: node video/render-capcut.mjs   →   video/out/capcut/{con-texto,sin-texto}/NN-escena.mp4
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { DEMO_PLAN } from './src/demoPlan.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const serveUrl = await bundle({ entryPoint: path.join(here, 'src', 'index.ts'), publicDir: path.join(here, 'public') });
const fps = 30;
const steps = DEMO_PLAN.map((x) => x.key);

for (const showText of [true, false]) {
  const dir = path.join(here, 'out', 'capcut', showText ? 'con-texto' : 'sin-texto');
  fs.mkdirSync(dir, { recursive: true });
  const composition = await selectComposition({ serveUrl, id: 'Demo', inputProps: { steps, showText } });
  let from = 0;
  for (const [i, scene] of DEMO_PLAN.entries()) {
    const frames = Math.round(scene.d * fps);
    const output = path.join(dir, `${String(i + 1).padStart(2, '0')}-${scene.file}.mp4`);
    await renderMedia({ composition, serveUrl, inputProps: { steps, showText }, codec: 'h264', crf: 17, scale: 2, frameRange: [from, from + frames - 1], outputLocation: output, concurrency: 6 });
    console.log(`✓ ${path.relative(here, output)}`);
    from += frames;
  }
}
