/**
 * Regenera design/figma-plugin-auto/code.js con todas las pantallas embebidas.
 *
 *   node design/build-figma-auto.mjs
 *
 * 1. Crea en design/screens-figma una copia 393×852 (1x, nítida en Figma a tamaño real)
 *    de cada captura de design/screens listada en screens.json.
 * 2. Sustituye la constante EMBEDDED del plugin; el resto del código no se toca.
 *
 * Requiere macOS (`sips`) para redimensionar.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const design = path.join(process.cwd(), 'design');
const screens = JSON.parse(fs.readFileSync(path.join(design, 'screens.json'), 'utf8'));
const pluginPath = path.join(design, 'figma-plugin-auto', 'code.js');

const embedded = screens.map((s) => {
  const source = path.join(design, 'screens', `${s.id}.jpg`);
  const target = path.join(design, 'screens-figma', `${s.id}.jpg`);
  if (!fs.existsSync(source)) throw new Error(`Falta la captura ${source}`);
  execFileSync('sips', ['-z', '852', '393', '-s', 'formatOptions', '82', source, '--out', target], { stdio: 'ignore' });
  return { ...s, base64: fs.readFileSync(target).toString('base64') };
});

const code = fs.readFileSync(pluginPath, 'utf8');
const lines = code.split('\n');
if (!lines[0].startsWith('const EMBEDDED = ')) throw new Error('code.js no empieza por la constante EMBEDDED');
lines[0] = `const EMBEDDED = ${JSON.stringify(embedded)};`;
fs.writeFileSync(pluginPath, lines.join('\n'));

const mb = (fs.statSync(pluginPath).size / 1024 / 1024).toFixed(1);
console.log(`figma-plugin-auto: ${embedded.length} pantallas embebidas (${mb} MB)`);
