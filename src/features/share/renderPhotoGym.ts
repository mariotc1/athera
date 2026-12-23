import type { ShareLoad } from '@/domain/shareStats';
import type { BodyFigure, MuscleId } from '@/domain/types';
import { drawBodies, font, fontsReady, loadImage, medalSvg, svgImage, trackedWidth, type CardMedal } from './canvasKit';
import { activePalette } from '@/ui/palettes';

/**
 * Foto Gym: gráficos ligeros y transparentes para superponer sobre tus fotos del gimnasio en
 * historias de Instagram, sin tapar el físico. Se dibujan como vectores (texto, anillos, medallas)
 * a 4 px por unidad de diseño (la horizontal sale a ~3.800 px de ancho) y se recortan al contenido:
 * el PNG no lleva fondo ni márgenes vacíos. La legibilidad sobre fotos claras y oscuras sale de una
 * sombra suave alrededor de cada trazo, del color contrario a la tinta.
 */
export type PhotoGymTemplate = 'horizontal' | 'compact' | 'minimal' | 'rings' | 'rings-row' | 'body';
export type PhotoGymInk = 'light' | 'dark';

export const PHOTO_GYM_TEMPLATES: { value: PhotoGymTemplate; label: string }[] = [
  { value: 'horizontal', label: 'Horizontal' },
  { value: 'body', label: 'Cuerpo' },
  { value: 'rings-row', label: 'Anillos' },
  { value: 'rings', label: 'Anillos XL' },
  { value: 'compact', label: 'Compacta' },
  { value: 'minimal', label: 'Minimal' },
];

/** Colores de carga sobre una foto (los mismos que el mapa del cuerpo de la app). */
const LOAD_COLOR: Record<ShareLoad, string> = { light: '#C6F06A', moderate: '#F2BE4A', high: '#F07171' };
const LOAD_LABEL: Record<ShareLoad, string> = { high: 'Alta', moderate: 'Media', light: 'Ligera' };

export interface PhotoGymMetric {
  label: string;
  value: string;
  /** Cómo se lee en una frase («19 series», «54 min»), para la plantilla minimal. */
  inline: string;
}

export interface PhotoGymRing {
  label: string;
  /** Texto del valor («3/4», «120/180 min»). */
  text: string;
  /** Progreso de 0 a 1. */
  progress: number;
  color: string;
}

export interface PhotoGymSpec {
  /** Qué es, en pequeño y sin repetir el título («Hoy», «Jue 17 dic», «Semana 14–20 dic»). */
  eyebrow: string;
  title: string;
  /** La horizontal no lleva título: en un entreno, su nombre va delante de la fecha. */
  titleInEyebrow: boolean;
  /** Las cifras que importan (duración, series, repeticiones, días…), como mucho cuatro. */
  metrics: PhotoGymMetric[];
  /** Grupos trabajados, en una línea. */
  groups: string;
  /** Anillos de actividad de la semana (solo los que tienen objetivo). */
  rings: PhotoGymRing[];
  /** Lo que se destaca en el centro de los anillos (p. ej. «3/4»). */
  ringsCenter: { value: string; label: string };
  medals: CardMedal[];
  /** Récords del entreno o de la semana, si los hay. */
  records: string | null;
  /** Cómo quedaron los músculos (un entreno) o cuánto se trabajaron (una semana). */
  body: { figure: BodyFigure; loads: ReadonlyMap<MuscleId, ShareLoad> } | null;
}

/** Unidades de diseño → píxeles (la horizontal sale a ~3.700 px de ancho). */
const S = 3;
/**
 * Lienzo de trabajo en unidades (se recorta al contenido). 4.500 × 3.300 px: por debajo del límite
 * de tamaño de un canvas en el Safari de iPhone (≈ 16,7 millones de píxeles).
 */
const BOX_W = 1500;
const BOX_H = 1100;

interface Ink {
  text: string;
  soft: string;
  accent: string;
  line: string;
  halo: string;
  track: string;
  logo: string;
}
const INK: Record<PhotoGymInk, Ink> = {
  light: { text: '#FFFFFF', soft: 'rgba(255,255,255,0.82)', accent: '#C6F06A', line: 'rgba(255,255,255,0.45)', halo: 'rgba(0,0,0,0.5)', track: 'rgba(255,255,255,0.2)', logo: '/logo-dark.webp' },
  dark: { text: '#0E110D', soft: 'rgba(14,17,13,0.78)', accent: '#3F6E0A', line: 'rgba(14,17,13,0.4)', halo: 'rgba(255,255,255,0.55)', track: 'rgba(14,17,13,0.16)', logo: '/logo-light.webp' },
};

interface Kit {
  ctx: CanvasRenderingContext2D;
  ink: Ink;
  logo: HTMLImageElement | null;
}

/** Sombra suave del color contrario a la tinta: se lee igual sobre una foto clara que sobre una oscura. */
function halo(k: Kit, blur = 14) {
  k.ctx.shadowColor = k.ink.halo;
  k.ctx.shadowBlur = blur;
  k.ctx.shadowOffsetY = 2;
}

function text(k: Kit, value: string, x: number, y: number, size: number, weight: number, color: string, opts: { spacing?: number; align?: 'left' | 'center' | 'right' } = {}) {
  const { ctx } = k;
  ctx.font = font(weight, size);
  ctx.fillStyle = color;
  halo(k, size > 60 ? 22 : 12);
  const spacing = opts.spacing ?? 0;
  const width = spacing ? trackedWidth(ctx, value, spacing) : ctx.measureText(value).width;
  let x0 = opts.align === 'center' ? x - width / 2 : opts.align === 'right' ? x - width : x;
  if (!spacing) {
    ctx.textAlign = 'left';
    ctx.fillText(value, x0, y);
  } else {
    for (const ch of value) {
      ctx.fillText(ch, x0, y);
      x0 += ctx.measureText(ch).width + spacing;
    }
  }
  return width;
}

/** Sello de marca: el logo y ATHÉRA con espaciado, a la izquierda o centrado. */
function brand(k: Kit, x: number, y: number, size: number, align: 'left' | 'center' = 'left') {
  const { ctx } = k;
  ctx.font = font(800, size * 0.55);
  const word = trackedWidth(ctx, 'ATHÉRA', size * 0.16);
  const total = size + size * 0.32 + word;
  const x0 = align === 'center' ? x - total / 2 : x;
  if (k.logo) {
    ctx.save();
    halo(k, 12);
    ctx.beginPath();
    ctx.roundRect(x0, y, size, size, size * 0.24);
    ctx.fillStyle = k.ink.halo;
    ctx.fill();
    ctx.clip();
    ctx.shadowColor = 'transparent';
    ctx.drawImage(k.logo, x0, y, size, size);
    ctx.restore();
  }
  text(k, 'ATHÉRA', x0 + size + size * 0.32, y + size * 0.73, size * 0.55, 800, k.ink.text, { spacing: size * 0.16 });
}

async function medals(k: Kit, list: CardMedal[], x: number, y: number, size: number, align: 'left' | 'center' | 'right' = 'left') {
  const shown = list.slice(0, 3);
  if (!shown.length) return 0;
  const gap = size * 0.22;
  const total = shown.length * size + (shown.length - 1) * gap;
  let x0 = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const images = await Promise.all(shown.map((m) => svgImage(medalSvg(m))));
  for (const img of images) {
    if (img) {
      k.ctx.save();
      halo(k, 10);
      k.ctx.drawImage(img, x0, y, size, size);
      k.ctx.restore();
    }
    x0 += size + gap;
  }
  return total;
}

function rule(k: Kit, x: number, y: number, w: number, h: number, color: string) {
  k.ctx.save();
  halo(k, 8);
  k.ctx.fillStyle = color;
  k.ctx.beginPath();
  k.ctx.roundRect(x, y, w, h, h / 2);
  k.ctx.fill();
  k.ctx.restore();
}

/** Una cifra con su etiqueta encima, alineada a la izquierda o al centro. */
function metric(k: Kit, m: PhotoGymMetric, x: number, y: number, size: number, align: 'left' | 'center' = 'left') {
  text(k, m.label.toUpperCase(), x, y, size * 0.27, 700, k.ink.soft, { spacing: size * 0.05, align });
  text(k, m.value, x, y + size * 1.02, size, 800, k.ink.text, { align });
}

// —— Plantillas (en unidades de diseño, desde (60, 60)) ——

async function horizontal(k: Kit, s: PhotoGymSpec) {
  const x = 60;
  brand(k, x, 60, 46);
  text(k, (s.titleInEyebrow ? `${s.title} · ${s.eyebrow}` : s.eyebrow).toUpperCase(), x + 330, 96, 22, 700, k.ink.accent, { spacing: 4 });
  const cols = s.metrics.slice(0, 4);
  let cx = x;
  cols.forEach((m, i) => {
    if (i) {
      rule(k, cx - 34, 160, 3, 118, k.ink.line);
    }
    k.ctx.font = font(800, 84);
    const w = Math.max(k.ctx.measureText(m.value).width, trackedWidth(k.ctx, m.label.toUpperCase(), 4) * 0.3);
    metric(k, m, cx, 178, 84);
    cx += w + 70;
  });
  const line = [s.groups, s.records].filter(Boolean).join('  ·  ');
  if (line) text(k, line, x, 330, 28, 600, k.ink.soft);
  await medals(k, s.medals, cx - 20, 168, 92);
}

async function compact(k: Kit, s: PhotoGymSpec) {
  const x = 60;
  brand(k, x, 60, 40);
  text(k, s.eyebrow.toUpperCase(), x, 158, 22, 700, k.ink.accent, { spacing: 4 });
  k.ctx.font = font(800, 70);
  text(k, s.title, x, 236, 70, 800, k.ink.text);
  // Tres cifras en una fila; cuatro, en dos por dos. Cada columna mide lo que su cifra.
  const grid = s.metrics.slice(0, 4);
  const perRow = grid.length === 3 ? 3 : 2;
  k.ctx.font = font(800, 60);
  const colW = Array.from({ length: perRow }, (_, c) => Math.max(...grid.filter((_, i) => i % perRow === c).map((m) => k.ctx.measureText(m.value).width)) + 56);
  grid.forEach((m, i) => {
    const col = i % perRow;
    metric(k, m, x + colW.slice(0, col).reduce((a, b) => a + b, 0), 300 + Math.floor(i / perRow) * 120, 60);
  });
  const bottom = 300 + Math.ceil(grid.length / perRow) * 120;
  if (s.groups) text(k, s.groups, x, bottom + 20, 26, 600, k.ink.soft);
  await medals(k, s.medals, x, bottom + 50, 72);
}

async function minimal(k: Kit, s: PhotoGymSpec) {
  const x = 60;
  const title = s.title.toUpperCase();
  let size = 132;
  k.ctx.font = font(900, size);
  while (k.ctx.measureText(title).width > 900 && size > 70) {
    size -= 6;
    k.ctx.font = font(900, size);
  }
  text(k, title, x, 60 + size * 0.85, size, 900, k.ink.text);
  rule(k, x + 4, 60 + size + 14, 150, 10, k.ink.accent);
  const line = s.metrics.slice(0, 3).map((m) => m.inline).join('  ·  ');
  text(k, line.toUpperCase(), x, 60 + size + 84, 30, 700, k.ink.text, { spacing: 3 });
  brand(k, x, 60 + size + 128, 34);
}

async function rings(k: Kit, s: PhotoGymSpec) {
  const { ctx } = k;
  const cx = 330;
  const cy = 330;
  const list = s.rings.slice(0, 3);
  ringSet(k, list, cx, cy, 250);
  text(k, s.ringsCenter.value, cx, cy + 26, 92, 800, k.ink.text, { align: 'center' });
  text(k, s.ringsCenter.label.toUpperCase(), cx, cy + 70, 22, 700, k.ink.soft, { spacing: 4, align: 'center' });
  text(k, s.title, cx, 660, 46, 800, k.ink.text, { align: 'center' });
  text(k, s.eyebrow.toUpperCase(), cx, 704, 22, 700, k.ink.accent, { spacing: 4, align: 'center' });
  // Leyenda: un punto del color de cada anillo y su valor.
  let y = 760;
  for (const r of list) {
    ctx.font = font(600, 26);
    const label = `${r.label}  ${r.text}`;
    const w = ctx.measureText(label).width + 30;
    ctx.save();
    halo(k, 8);
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(cx - w / 2 + 9, y - 9, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(k, label, cx - w / 2 + 30, y, 26, 600, k.ink.text);
    y += 44;
  }
  const medalTop = y + 4;
  const drawn = await medals(k, s.medals, cx, medalTop, 72, 'center');
  brand(k, cx, drawn ? medalTop + 100 : medalTop + 10, 34, 'center');
}

/** Los anillos dibujados en un círculo de radio `r` centrado en (cx, cy). */
function ringSet(k: Kit, list: PhotoGymRing[], cx: number, cy: number, r: number) {
  const { ctx } = k;
  const width = r * 0.12;
  list.forEach((ring, i) => {
    const radius = r - i * (width * 1.45);
    ctx.save();
    halo(k, 12);
    ctx.lineCap = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = k.ink.track;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (ring.progress > 0) {
      ctx.save();
      ctx.shadowColor = ring.color;
      ctx.shadowBlur = 16;
      ctx.lineCap = 'round';
      ctx.lineWidth = width;
      ctx.strokeStyle = ring.color;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.9999, ring.progress));
      ctx.stroke();
      ctx.restore();
    }
  });
}

/** Anillos a la izquierda y, a su derecha, qué es, las cifras y la leyenda. */
async function ringsRow(k: Kit, s: PhotoGymSpec) {
  const list = s.rings.slice(0, 3);
  const r = 165;
  const cx = 60 + r;
  const cy = 60 + r;
  ringSet(k, list, cx, cy, r);
  text(k, s.ringsCenter.value, cx, cy + 20, 70, 800, k.ink.text, { align: 'center' });
  text(k, s.ringsCenter.label.toUpperCase(), cx, cy + 54, 16, 700, k.ink.soft, { spacing: 3, align: 'center' });
  const x = 60 + r * 2 + 64;
  text(k, (s.titleInEyebrow ? `${s.title} · ${s.eyebrow}` : s.eyebrow).toUpperCase(), x, 104, 22, 700, k.ink.accent, { spacing: 4 });
  if (!s.titleInEyebrow) text(k, s.title, x, 162, 46, 800, k.ink.text);
  const top = s.titleInEyebrow ? 140 : 196;
  let mx = x;
  for (const m of s.metrics.slice(0, 3)) {
    k.ctx.font = font(800, 54);
    const w = k.ctx.measureText(m.value).width;
    metric(k, m, mx, top + 18, 54);
    mx += Math.max(w, 90) + 48;
  }
  let y = top + 128;
  for (const ring of list) {
    k.ctx.save();
    halo(k, 8);
    k.ctx.fillStyle = ring.color;
    k.ctx.beginPath();
    k.ctx.arc(x + 9, y - 9, 9, 0, Math.PI * 2);
    k.ctx.fill();
    k.ctx.restore();
    text(k, `${ring.label}  ${ring.text}`, x + 30, y, 24, 600, k.ink.text);
    y += 38;
  }
  await medals(k, s.medals, mx + 10, top + 10, 78);
  brand(k, x, Math.max(y + 2, cy + r - 40), 32);
}

/** Las dos figuras con el estado de cada músculo y, a la derecha, el entreno en cifras. */
async function body(k: Kit, s: PhotoGymSpec) {
  if (!s.body) return horizontal(k, s);
  const height = 430;
  const figW = (200 * height) / 430;
  drawBodies(k.ctx, { figure: s.body.figure, loads: s.body.loads, colors: LOAD_COLOR, left: 60, top: 60, height, gap: 16, tint: k.ink.track, line: k.ink.line, seam: 'cut', glow: 12 });
  const x = 60 + figW * 2 + 16 + 56;
  text(k, s.eyebrow.toUpperCase(), x, 120, 22, 700, k.ink.accent, { spacing: 4 });
  text(k, s.title, x, 182, 54, 800, k.ink.text);
  let y = 214;
  for (const m of s.metrics.slice(0, 3)) {
    text(k, m.value, x, y + 50, 50, 800, k.ink.text);
    k.ctx.font = font(800, 50);
    const w = k.ctx.measureText(m.value).width;
    text(k, m.label.toUpperCase(), x + w + 14, y + 50, 18, 700, k.ink.soft, { spacing: 3 });
    y += 66;
  }
  // Leyenda de carga, solo con los niveles que aparecen.
  const present = (['high', 'moderate', 'light'] as ShareLoad[]).filter((l) => [...s.body!.loads.values()].includes(l));
  let lx = x;
  for (const l of present) {
    k.ctx.save();
    halo(k, 8);
    k.ctx.fillStyle = LOAD_COLOR[l];
    k.ctx.beginPath();
    k.ctx.arc(lx + 8, y + 22, 8, 0, Math.PI * 2);
    k.ctx.fill();
    k.ctx.restore();
    lx += 24 + text(k, LOAD_LABEL[l], lx + 24, y + 30, 22, 600, k.ink.soft) + 22;
  }
  brand(k, x, 60 + height - 36, 32);
}

const DRAW: Record<PhotoGymTemplate, (k: Kit, s: PhotoGymSpec) => Promise<void>> = { horizontal, compact, minimal, rings, 'rings-row': ringsRow, body };

/**
 * Recorta el lienzo a lo que tiene contenido (más un margen para la sombra). Busca cada borde desde
 * fuera y se detiene en el primer píxel visible: en el móvil tarda poco aunque el lienzo sea grande.
 */
function trim(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext('2d')!;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const seen = (x: number, y: number) => data[(y * width + x) * 4 + 3]! > 6;
  const rowHas = (y: number) => {
    for (let x = 0; x < width; x++) if (seen(x, y)) return true;
    return false;
  };
  let top = 0;
  while (top < height && !rowHas(top)) top++;
  if (top === height) return canvas;
  let bottom = height - 1;
  while (bottom > top && !rowHas(bottom)) bottom--;
  const colHas = (x: number) => {
    for (let y = top; y <= bottom; y++) if (seen(x, y)) return true;
    return false;
  };
  let left = 0;
  while (left < width && !colHas(left)) left++;
  let right = width - 1;
  while (right > left && !colHas(right)) right--;
  const pad = 6 * S;
  const out = document.createElement('canvas');
  out.width = Math.min(width, right - left + 1 + pad * 2);
  out.height = Math.min(height, bottom - top + 1 + pad * 2);
  out.getContext('2d')!.drawImage(canvas, left - pad, top - pad, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/** Dibuja la plantilla y la devuelve como PNG transparente recortado. */
export async function renderPhotoGym(spec: PhotoGymSpec, template: PhotoGymTemplate, inkName: PhotoGymInk = 'light'): Promise<Blob> {
  // El acento sigue la paleta elegida: el relleno claro sobre fotos oscuras, la tinta profunda sobre claras.
  const palette = activePalette();
  const ink = { ...INK[inkName], accent: inkName === 'light' ? palette.dark.accentFill : palette.light.accent };
  const [, logo] = await Promise.all([fontsReady(), loadImage(ink.logo)]);
  const canvas = document.createElement('canvas');
  canvas.width = BOX_W * S;
  canvas.height = BOX_H * S;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');
  ctx.scale(S, S);
  ctx.textBaseline = 'alphabetic';
  await DRAW[template]({ ctx, ink, logo }, spec);
  const out = trim(canvas);
  return new Promise((resolve, reject) => out.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), 'image/png'));
}
