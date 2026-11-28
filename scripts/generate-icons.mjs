// Genera los iconos PNG de la PWA a partir del logo oficial (public/logo.svg).
// Uso: node scripts/generate-icons.mjs
// El SVG se obtuvo vectorizando scripts/assets/athera-logo.jpeg.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const publicDir = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
const svg = readFileSync(publicDir('logo.svg'), 'utf8');
const paths = svg.split('\n').filter((line) => line.trim().startsWith('<path')).join('\n  ');

const icon = (size, radius, scale, offset) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="${radius}" fill="#ffffff"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})">
  ${paths}
  </g>
</svg>`;

const targets = [
  { file: 'favicon.png', size: 64, radius: 22, scale: 0.86, offset: 7 },
  { file: 'pwa-192.png', size: 192, radius: 22, scale: 0.86, offset: 7 },
  { file: 'pwa-512.png', size: 512, radius: 22, scale: 0.86, offset: 7 },
  // Maskable: fondo completo y logo dentro de la zona segura (80 %).
  { file: 'pwa-maskable-512.png', size: 512, radius: 0, scale: 0.72, offset: 14 },
  // iOS aplica su propia máscara: sin esquinas redondeadas y con margen.
  { file: 'apple-touch-icon.png', size: 180, radius: 0, scale: 0.78, offset: 11 },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(`<html><body style="margin:0">${icon(t.size, t.radius, t.scale, t.offset)}</body></html>`);
  await page.locator('svg').screenshot({ path: publicDir(t.file) });
  console.log('✓', t.file);
}
await browser.close();
