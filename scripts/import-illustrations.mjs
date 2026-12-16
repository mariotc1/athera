/**
 * Descarga las ilustraciones de técnica de Everkinetic (CC BY-SA 4.0) que usa la biblioteca y las
 * adapta a ATHÉRA: se quita el fondo blanco y queda solo el trazo, que la app pinta con el color
 * del tema (máscara CSS). Fijado a un commit concreto para que el resultado sea reproducible.
 *
 * Uso: node scripts/import-illustrations.mjs
 * Lee los ids de src/db/seed/illustrations.ts y escribe public/ill/NNNN-1.svg (inicio) y -2.svg (final).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const COMMIT = '6f3ce86eb79b17e7bbaf588b7960149725bc8fc7';
const BASE = `https://raw.githubusercontent.com/everkinetic/data/${COMMIT}/dist/svg`;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public', 'ill');

const map = fs.readFileSync(path.join(root, 'src/db/seed/illustrations.ts'), 'utf8');
const ids = [...new Set([...map.matchAll(/'ek:(\d{4})'/g)].map((m) => m[1]))];
fs.mkdirSync(out, { recursive: true });

/** Solo el trazo: fuera el grupo de relleno blanco; el resto en negro opaco (la máscara usa el alfa). */
function adapt(svg) {
  const white = '(?:#fff|#ffffff|white)';
  const cleaned = svg
    // El relleno blanco viene como grupo o como trazado suelto, según el dibujo.
    .replace(new RegExp(`<g[^>]*fill="${white}"[^>]*>[\\s\\S]*?<\\/g>`, 'gi'), '')
    .replace(new RegExp(`<path[^>]*fill="${white}"[^>]*\\/>`, 'gi'), '')
    .replace(/fill="#[0-9a-f]{3,6}"/gi, 'fill="#000"')
    .replace(/\swidth="[^"]*"\sheight="[^"]*"/, '');
  if (!/<path/.test(cleaned)) throw new Error('SVG sin trazo');
  // Ningún trazo puede ser el rectángulo del lienzo: taparía la ilustración al usarla de máscara.
  if (/d="M0 0h/.test(cleaned)) throw new Error('Queda el fondo');
  return cleaned;
}

let done = 0;
for (const id of ids) {
  for (const [frame, name] of [
    ['1', 'relaxation'],
    ['2', 'tension'],
  ]) {
    const res = await fetch(`${BASE}/${id}-${name}.svg`);
    if (!res.ok) throw new Error(`${id}-${name}: ${res.status}`);
    fs.writeFileSync(path.join(out, `${id}-${frame}.svg`), adapt(await res.text()));
  }
  done++;
}

fs.writeFileSync(
  path.join(out, 'LICENSE.txt'),
  `Ilustraciones de técnica adaptadas de Everkinetic (https://github.com/everkinetic/data, commit ${COMMIT}),
creadas por Greg Priday / everkinetic.com y publicadas bajo Creative Commons Attribution-ShareAlike 4.0
(https://creativecommons.org/licenses/by-sa/4.0/). Los .svg salen de dist/svg y los .png de src/images-ai.
Cambios: se elimina el fondo para colorear el trazo según el tema de ATHÉRA (los .png, además,
recortados y reducidos). Estas versiones adaptadas se distribuyen con la misma licencia CC BY-SA 4.0.
`,
);
console.log(`${done} ilustraciones (×2) en public/ill`);
