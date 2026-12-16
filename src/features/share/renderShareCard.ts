import { Trophy } from 'lucide-react';
import type { AchievementIcon, Tier } from '@/domain/achievements';
import type { ShareLoad } from '@/domain/shareStats';
import type { BodyFigure, MuscleId } from '@/domain/types';
import { MEDAL_ICON, TIER_METAL } from '@/ui/medalStyle';
import { figurePaths } from '@/features/anatomy/assets/bodyMap';
import { iconMarkup } from './iconMarkup';

/**
 * Tarjetas para compartir (formato historia, 1080 × 1920) dibujadas en un canvas, sin
 * dependencias ni red. Todo centrado y con la paleta oscura de la marca, sea cual sea el tema:
 * arriba el logo y qué es (entreno de hoy, resumen semanal o del mes); en medio lo visual (la
 * figura con la carga de cada músculo o el calendario); abajo tres cifras y lo ganado.
 */
export const CARD_W = 1080;
export const CARD_H = 1920;
export const APP_HOST = 'athera-pi.vercel.app';

const C = {
  bg: '#060807',
  surface: '#111513',
  line: '#222925',
  text: '#F4F7F2',
  text2: '#9BA59D',
  text3: '#5C655F',
  volt: '#C6F06A',
  /** Trazo de la figura: el texto de la tarjeta a media opacidad; y su relleno, casi imperceptible. */
  line2: 'rgba(244,247,242,0.42)',
  bodyTint: 'rgba(244,247,242,0.07)',
};
/** Carga de cada músculo: los mismos colores que el mapa del cuerpo de la app. */
export const LOAD_COLOR: Record<ShareLoad, string> = { light: '#C6F06A', moderate: '#F2BE4A', high: '#F07171' };
const LOAD_LABEL: Record<ShareLoad, string> = { light: 'Ligera', moderate: 'Media', high: 'Alta' };

const FONT = '"Inter Variable", Inter, system-ui, -apple-system, sans-serif';
const CX = CARD_W / 2;

export interface CardStat {
  label: string;
  value: string;
}

export interface CardMedal {
  icon: AchievementIcon;
  tier: Tier;
  title: string;
}

interface Base {
  /** Qué es la tarjeta, en la píldora de arriba («ENTRENO DE HOY», «RESUMEN SEMANAL · 14–20 DIC»). */
  badge: string;
  title: string;
  subtitle: string;
  /** Tres cifras centradas. */
  stats: CardStat[];
  medals: CardMedal[];
  /** Récords del periodo, en una línea («3 récords nuevos»), si no hay medallas que enseñar. */
  records: string | null;
}

export type CardSpec =
  | (Base & { kind: 'workout'; loads: Map<MuscleId, ShareLoad>; figure: BodyFigure })
  | (Base & { kind: 'week'; loads: Map<MuscleId, ShareLoad>; figure: BodyFigure; days: boolean[] })
  | (Base & { kind: 'month'; month: { year: number; month: number; active: Set<number> } });

const font = (weight: number, size: number) => `${weight} ${size}px ${FONT}`;

async function fontsReady() {
  if (!('fonts' in document)) return;
  await Promise.all(['500', '600', '700', '800'].map((w) => document.fonts.load(`${w} 40px ${FONT}`).catch(() => undefined)));
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

const svgImage = (svg: string) => loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);

/** Medalla en miniatura: canto metálico, cara con luz y el icono grabado (como en la app). */
function medalSvg({ icon, tier }: CardMedal): string {
  const m = TIER_METAL[tier];
  // El icono entero (con su fill="none"), colocado y escalado dentro de la cara.
  const glyph = iconMarkup(MEDAL_ICON[icon], m.ink, 2.4).replace(/width="24"/, '').replace(/height="24"/, '').replace('<svg', '<svg x="31" y="31" width="38" height="38"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.light}"/><stop offset=".45" stop-color="${m.mid}"/><stop offset=".75" stop-color="${m.dark}"/><stop offset="1" stop-color="${m.mid}"/></linearGradient>
      <radialGradient id="f" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${m.light}" stop-opacity=".9"/><stop offset=".5" stop-color="${m.mid}"/><stop offset="1" stop-color="${m.dark}"/></radialGradient>
      <linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    <circle cx="50" cy="50" r="46" fill="url(#r)"/>
    <circle cx="50" cy="50" r="43.5" fill="none" stroke="${m.dark}" stroke-opacity=".55" stroke-width="3" stroke-dasharray="1.6 1.4"/>
    <circle cx="50" cy="50" r="39" fill="${m.dark}"/>
    <circle cx="50" cy="50" r="37" fill="url(#f)"/>
    <circle cx="50" cy="50" r="31" fill="none" stroke="${m.light}" stroke-opacity=".45" stroke-width=".8"/>
    <path d="M14 40 A37 37 0 0 1 60 13 L50 50 Z" fill="url(#s)"/>
    ${glyph}
  </svg>`;
}

/** Ancho de un texto con tracking (el canvas no lo soporta en todos los navegadores). */
function trackedWidth(ctx: CanvasRenderingContext2D, text: string, spacing: number) {
  return [...text].reduce((w, ch) => w + ctx.measureText(ch).width + spacing, -spacing);
}

/** Texto con tracking centrado en `x`. */
function trackedCenter(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  let cx = x - trackedWidth(ctx, text, spacing) / 2;
  ctx.textAlign = 'left';
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, lines: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= max || !cur) cur = next;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  if (out.length <= lines) return out;
  const kept = out.slice(0, lines);
  let last = kept[lines - 1]!;
  while (ctx.measureText(`${last}…`).width > max && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '));
  kept[lines - 1] = `${last}…`;
  return kept;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(198,240,106,${alpha})`);
  g.addColorStop(1, 'rgba(198,240,106,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}

function background(ctx: CanvasRenderingContext2D, focusY: number) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  glow(ctx, CX, -200, 900, 0.16);
  // El foco detrás de la figura o del calendario: lo que hace que la tarjeta «salte» en el móvil.
  glow(ctx, CX, focusY, 620, 0.12);
}

function header(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, badge: string) {
  // Logo y nombre, centrados como un sello.
  const size = 76;
  ctx.font = font(800, 38);
  const word = 'ATHÉRA';
  const wordW = trackedWidth(ctx, word, 10);
  const total = (logo ? size + 22 : 0) + wordW;
  let x = CX - total / 2;
  const y = 140;
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 18);
    ctx.clip();
    ctx.drawImage(logo, x, y, size, size);
    ctx.restore();
    x += size + 22;
  }
  ctx.fillStyle = C.text;
  trackedCenter(ctx, word, x + wordW / 2, y + size / 2 + 13, 10);

  // Qué es, en una píldora que se lee de un vistazo.
  ctx.font = font(700, 28);
  const text = badge.toUpperCase();
  const pw = trackedWidth(ctx, text, 5) + 64;
  const py = 276;
  ctx.beginPath();
  ctx.roundRect(CX - pw / 2, py, pw, 62, 31);
  ctx.fillStyle = 'rgba(198,240,106,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(198,240,106,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = C.volt;
  trackedCenter(ctx, text, CX, py + 41, 5);
}

/** Título centrado (hasta dos líneas) y subtítulo; devuelve dónde acaba. */
function titleBlock(ctx: CanvasRenderingContext2D, title: string, subtitle: string): number {
  ctx.textAlign = 'center';
  ctx.fillStyle = C.text;
  ctx.font = font(800, 92);
  const lines = wrap(ctx, title, CARD_W - 160, 2);
  let y = 460;
  for (const l of lines) {
    ctx.fillText(l, CX, y);
    y += 100;
  }
  y -= 42;
  ctx.font = font(500, 38);
  ctx.fillStyle = C.text2;
  ctx.fillText(subtitle, CX, y);
  ctx.textAlign = 'left';
  return y;
}

/** Figura anterior y posterior, con cada músculo trabajado del color de su carga. */
function bodies(ctx: CanvasRenderingContext2D, figure: BodyFigure, loads: Map<MuscleId, ShareLoad>, top: number, height: number) {
  const paths = figurePaths(figure);
  const scale = height / 430;
  const w = 200 * scale;
  const gap = 30;
  const left = CX - w - gap / 2;
  const silhouette = new Path2D(paths.silhouette);
  const outline = new Path2D(paths.silhouette.replace(/\s*Z\s*$/i, ''));
  for (const [i, list] of [paths.front, paths.back].entries()) {
    ctx.save();
    ctx.translate(left + i * (w + gap), top);
    ctx.scale(scale, scale);
    for (const mirror of [false, true]) {
      ctx.save();
      if (mirror) {
        ctx.translate(200, 0);
        ctx.scale(-1, 1);
      }
      // Como en la app: cuerpo con un tono suave, músculos separados por un hueco, recortados
      // dentro de la silueta, y el contorno abierto por el eje (sin raya en la cabeza).
      ctx.save();
      ctx.fillStyle = C.bodyTint;
      ctx.fill(silhouette);
      ctx.clip(silhouette);
      for (const { muscle, d } of list) {
        const p = new Path2D(d);
        const load = loads.get(muscle);
        ctx.save();
        if (load) {
          ctx.shadowColor = LOAD_COLOR[load];
          ctx.shadowBlur = 16;
        }
        ctx.fillStyle = load ? LOAD_COLOR[load] : C.bodyTint;
        ctx.fill(p);
        ctx.restore();
        ctx.strokeStyle = C.bg;
        ctx.lineWidth = 1.3;
        ctx.stroke(p);
      }
      ctx.restore();
      ctx.strokeStyle = C.line2;
      ctx.lineWidth = 1.1;
      ctx.stroke(outline);
      ctx.restore();
    }
    ctx.restore();
  }
}

/** Leyenda de la carga, solo con los niveles que aparecen. */
function legend(ctx: CanvasRenderingContext2D, loads: Map<MuscleId, ShareLoad>, y: number) {
  const present = (['light', 'moderate', 'high'] as ShareLoad[]).filter((l) => [...loads.values()].includes(l));
  if (!present.length) return;
  ctx.font = font(600, 26);
  const items = present.map((l) => ({ l, w: 30 + ctx.measureText(LOAD_LABEL[l]).width }));
  const label = 'CARGA';
  const labelW = trackedWidth(ctx, label, 4);
  const total = labelW + 28 + items.reduce((a, it) => a + it.w, 0) + (items.length - 1) * 30;
  let x = CX - total / 2;
  ctx.fillStyle = C.text3;
  trackedCenter(ctx, label, x + labelW / 2, y, 4);
  x += labelW + 28;
  for (const it of items) {
    ctx.beginPath();
    ctx.arc(x + 9, y - 9, 9, 0, Math.PI * 2);
    ctx.fillStyle = LOAD_COLOR[it.l];
    ctx.fill();
    ctx.fillStyle = C.text2;
    ctx.fillText(LOAD_LABEL[it.l], x + 30, y);
    x += it.w + 30;
  }
}

/** Tres cifras centradas, separadas por finas líneas verticales. */
function statRow(ctx: CanvasRenderingContext2D, stats: CardStat[], top: number) {
  const cols = stats.slice(0, 3);
  const colW = (CARD_W - 120) / cols.length;
  cols.forEach((s, i) => {
    const cx = 60 + colW * i + colW / 2;
    let size = 76;
    ctx.font = font(800, size);
    while (ctx.measureText(s.value).width > colW - 36 && size > 44) {
      size -= 4;
      ctx.font = font(800, size);
    }
    ctx.fillStyle = C.text;
    ctx.textAlign = 'center';
    ctx.fillText(s.value, cx, top + 76);
    ctx.font = font(600, 24);
    ctx.fillStyle = C.text2;
    trackedCenter(ctx, s.label.toUpperCase(), cx, top + 122, 4);
    if (i > 0) {
      ctx.fillStyle = C.line;
      ctx.fillRect(60 + colW * i - 1, top + 10, 2, 110);
    }
  });
  ctx.textAlign = 'left';
}

/** Medallas en miniatura con su nombre, o la línea de récords con su trofeo. */
async function achievements(ctx: CanvasRenderingContext2D, medals: CardMedal[], records: string | null, top: number) {
  if (medals.length) {
    const shown = medals.slice(0, 3);
    const size = 112;
    const gap = 36;
    const total = shown.length * size + (shown.length - 1) * gap;
    const images = await Promise.all(shown.map((m) => svgImage(medalSvg(m))));
    shown.forEach((m, i) => {
      const img = images[i];
      if (!img) return;
      const x = CX - total / 2 + i * (size + gap);
      // Halo redondo del color del metal (la sombra del canvas sigue el cuadrado de la imagen).
      const halo = ctx.createRadialGradient(x + size / 2, top + size / 2, size * 0.42, x + size / 2, top + size / 2, size * 0.72);
      halo.addColorStop(0, `${TIER_METAL[m.tier].glow}59`);
      halo.addColorStop(1, `${TIER_METAL[m.tier].glow}00`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x + size / 2, top + size / 2, size * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(img, x, top, size, size);
    });
    ctx.font = font(600, 30);
    ctx.fillStyle = C.text2;
    ctx.textAlign = 'center';
    ctx.fillText(medals.length === 1 ? `Nueva medalla · ${medals[0]!.title}` : `${medals.length} medallas nuevas`, CX, top + size + 52);
    ctx.textAlign = 'left';
    return;
  }
  if (records) {
    const trophy = await svgImage(iconMarkup(Trophy, C.volt, 2.2));
    ctx.font = font(700, 36);
    const w = 44 + 16 + ctx.measureText(records).width;
    const x = CX - w / 2;
    if (trophy) ctx.drawImage(trophy, x, top + 14, 44, 44);
    ctx.fillStyle = C.text;
    ctx.fillText(records, x + 60, top + 50);
  }
}

function weekDots(ctx: CanvasRenderingContext2D, days: boolean[], top: number) {
  const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const size = 84;
  const gap = 22;
  const left = CX - (size * 7 + gap * 6) / 2;
  ctx.textAlign = 'center';
  days.forEach((on, i) => {
    const x = left + i * (size + gap) + size / 2;
    ctx.beginPath();
    ctx.arc(x, top + size / 2, size / 2, 0, Math.PI * 2);
    if (on) {
      ctx.save();
      ctx.shadowColor = 'rgba(198,240,106,0.6)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = C.volt;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = C.surface;
      ctx.fill();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = on ? C.bg : C.text3;
    ctx.font = font(800, 30);
    ctx.fillText(labels[i]!, x, top + size / 2 + 11);
  });
  ctx.textAlign = 'left';
}

function monthGrid(ctx: CanvasRenderingContext2D, { year, month, active }: { year: number; month: number; active: Set<number> }, top: number, bottom: number) {
  const days = new Date(year, month, 0).getDate();
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const gap = 14;
  const rows = Math.ceil((offset + days) / 7);
  const size = Math.min(104, (bottom - top - 32 - gap * (rows - 1)) / rows);
  const left = CX - (size * 7 + gap * 6) / 2;
  ctx.textAlign = 'center';
  ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((l, i) => {
    ctx.fillStyle = C.text3;
    ctx.font = font(700, 26);
    ctx.fillText(l, left + i * (size + gap) + size / 2, top);
  });
  const gridTop = top + 32;
  for (let d = 1; d <= days; d++) {
    const cell = offset + d - 1;
    const x = left + (cell % 7) * (size + gap);
    const y = gridTop + Math.floor(cell / 7) * (size + gap);
    const on = active.has(d);
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 26);
    if (on) {
      ctx.save();
      ctx.shadowColor = 'rgba(198,240,106,0.55)';
      ctx.shadowBlur = 22;
      ctx.fillStyle = C.volt;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = C.surface;
      ctx.fill();
    }
    ctx.fillStyle = on ? C.bg : C.text3;
    ctx.font = font(on ? 800 : 600, 32);
    ctx.fillText(String(d), x + size / 2, y + size / 2 + 11);
  }
  ctx.textAlign = 'left';
}

function footer(ctx: CanvasRenderingContext2D) {
  ctx.textAlign = 'center';
  ctx.fillStyle = C.text2;
  ctx.font = font(600, 32);
  ctx.fillText('Entrena con propósito.', CX, 1772);
  ctx.fillStyle = C.volt;
  ctx.font = font(700, 30);
  ctx.fillText(APP_HOST, CX, 1822);
  ctx.textAlign = 'left';
}

/** Dibuja la tarjeta y la devuelve como PNG. */
export async function renderShareCard(spec: CardSpec): Promise<Blob> {
  const [, logo] = await Promise.all([fontsReady(), loadImage('/logo-dark.webp')]);
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');

  // Con medallas o récords, las cifras suben para dejarles sitio encima del pie.
  const extra = spec.medals.length ? 200 : spec.records ? 90 : 0;
  const statsTop = 1530 - extra;
  const visualBottom = statsTop - 70;
  background(ctx, (560 + visualBottom) / 2 + 40);
  header(ctx, logo, spec.badge);
  const afterTitle = titleBlock(ctx, spec.title, spec.subtitle);

  if (spec.kind === 'month') {
    monthGrid(ctx, spec.month, afterTitle + 90, statsTop - 70);
  } else {
    let top = afterTitle + 56;
    if (spec.kind === 'week') {
      weekDots(ctx, spec.days, top);
      top += 84 + 40;
    }
    bodies(ctx, spec.figure, spec.loads, top, visualBottom - 50 - top);
    legend(ctx, spec.loads, visualBottom);
  }
  statRow(ctx, spec.stats, statsTop);
  await achievements(ctx, spec.medals, spec.records, statsTop + 172);
  footer(ctx);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), 'image/png'));
}
