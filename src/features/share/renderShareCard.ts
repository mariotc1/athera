import type { ShareStats } from '@/domain/shareStats';
import type { BodyFigure, MuscleId } from '@/domain/types';
import { figurePaths } from '@/features/anatomy/assets/bodyMap';

/**
 * Tarjetas para compartir (formato historia, 1080 × 1920) dibujadas en un canvas, sin
 * dependencias ni red. La paleta es fija y oscura, la de la marca, sea cual sea el tema de la app.
 * Lo importante queda en la franja central: Instagram tapa arriba y abajo con su interfaz.
 */
export const CARD_W = 1080;
export const CARD_H = 1920;

const C = {
  bg: '#080A09',
  surface: '#121614',
  line: '#232A26',
  text: '#F2F5F0',
  text2: '#9BA59D',
  text3: '#5F6862',
  volt: '#C6F06A',
  voltDeep: '#9FD13E',
  body: '#1B201D',
  bodyStroke: '#2C3430',
  muscleOff: '#262D29',
};
const FONT = '"Inter Variable", Inter, system-ui, -apple-system, sans-serif';
const PAD = 90;

export interface CardStat {
  label: string;
  value: string;
}

interface Base {
  /** Texto pequeño de arriba a la derecha («16 DIC 2026», «SEMANA 14–20 DIC»). */
  stamp: string;
  title: string;
  subtitle: string;
  stats: CardStat[];
  figure: BodyFigure;
}

export type CardSpec =
  | (Base & { kind: 'workout'; muscles: ShareStats['muscles']; highlight: string | null })
  | (Base & { kind: 'week'; muscles: ShareStats['muscles']; days: boolean[]; highlight: string | null })
  | (Base & { kind: 'month'; month: { year: number; month: number; active: Set<number> }; highlight: string | null });

async function fontsReady() {
  if (!('fonts' in document)) return;
  await Promise.all(['400', '600', '700', '800'].map((w) => document.fonts.load(`${w} 40px ${FONT}`).catch(() => undefined)));
}

const font = (weight: number, size: number) => `${weight} ${size}px ${FONT}`;

/** Texto con tracking (el canvas no lo soporta en todos los navegadores). */
function tracked(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number, align: 'left' | 'right' = 'left') {
  const width = [...text].reduce((w, ch) => w + ctx.measureText(ch).width + spacing, -spacing);
  let cx = align === 'right' ? x - width : x;
  ctx.textAlign = 'left';
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

/** Parte el texto en líneas que caben en `max` (como mucho `lines`; la última con «…»). */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, lines: number): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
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

function background(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  // Un halo volt arriba y otro, más tenue, abajo: profundidad sin ruido.
  const top = ctx.createRadialGradient(CARD_W * 0.2, -120, 0, CARD_W * 0.2, -120, 1100);
  top.addColorStop(0, 'rgba(198,240,106,0.22)');
  top.addColorStop(1, 'rgba(198,240,106,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const bottom = ctx.createRadialGradient(CARD_W, CARD_H + 200, 0, CARD_W, CARD_H + 200, 900);
  bottom.addColorStop(0, 'rgba(198,240,106,0.10)');
  bottom.addColorStop(1, 'rgba(198,240,106,0)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}

function header(ctx: CanvasRenderingContext2D, stamp: string) {
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.text;
  ctx.font = font(800, 34);
  tracked(ctx, 'ATHÉRA', PAD, 190, 9);
  ctx.fillStyle = C.text2;
  ctx.font = font(600, 28);
  tracked(ctx, stamp.toUpperCase(), CARD_W - PAD, 190, 4, 'right');
}

/** Título (hasta dos líneas) y subtítulo; devuelve dónde acaba. */
function titleBlock(ctx: CanvasRenderingContext2D, title: string, subtitle: string, highlight: string | null): number {
  ctx.fillStyle = C.text;
  ctx.font = font(800, 104);
  const lines = wrap(ctx, title, CARD_W - PAD * 2, 2);
  let y = 330;
  for (const l of lines) {
    ctx.fillText(l, PAD, y);
    y += 112;
  }
  y -= 40;
  ctx.font = font(500, 40);
  ctx.fillStyle = C.text2;
  ctx.fillText(subtitle, PAD, y);
  if (highlight) {
    y += 40;
    ctx.font = font(700, 32);
    const w = ctx.measureText(highlight).width + 56;
    ctx.fillStyle = C.volt;
    ctx.beginPath();
    ctx.roundRect(PAD, y, w, 64, 32);
    ctx.fill();
    ctx.fillStyle = C.bg;
    ctx.fillText(highlight, PAD + 28, y + 43);
    y += 64;
  }
  return y;
}

/** Figura anterior y posterior con los músculos trabajados en volt (más intenso, más trabajo). */
function bodies(ctx: CanvasRenderingContext2D, figure: BodyFigure, muscles: Map<MuscleId, number>, top: number, height: number) {
  const paths = figurePaths(figure);
  const scale = height / 430;
  const w = 200 * scale;
  const gap = 70;
  const left = (CARD_W - (w * 2 + gap)) / 2;
  const silhouette = new Path2D(paths.silhouette);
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
      ctx.fillStyle = C.body;
      ctx.strokeStyle = C.bodyStroke;
      ctx.lineWidth = 1;
      ctx.fill(silhouette);
      ctx.stroke(silhouette);
      for (const { muscle, d } of list) {
        const p = new Path2D(d);
        const v = muscles.get(muscle) ?? 0;
        if (v > 0) {
          ctx.save();
          ctx.shadowColor = 'rgba(198,240,106,0.55)';
          ctx.shadowBlur = 14 * v;
          ctx.globalAlpha = 0.35 + 0.65 * v;
          ctx.fillStyle = C.volt;
          ctx.fill(p);
          ctx.restore();
        } else {
          ctx.fillStyle = C.muscleOff;
          ctx.fill(p);
        }
        ctx.strokeStyle = C.bg;
        ctx.lineWidth = 0.8;
        ctx.stroke(p);
      }
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.fillStyle = C.text3;
  ctx.font = font(600, 24);
  ctx.textAlign = 'center';
  ctx.fillText('DELANTE', left + w / 2, top + height + 44);
  ctx.fillText('DETRÁS', left + w + gap + w / 2, top + height + 44);
  ctx.textAlign = 'left';
}

/** Rejilla de 2 × 2 cifras grandes. */
function statGrid(ctx: CanvasRenderingContext2D, stats: CardStat[], top: number) {
  const colW = (CARD_W - PAD * 2) / 2;
  stats.slice(0, 4).forEach((s, i) => {
    const x = PAD + (i % 2) * colW;
    const y = top + Math.floor(i / 2) * 170;
    ctx.fillStyle = C.text;
    ctx.font = font(800, 88);
    let size = 88;
    while (ctx.measureText(s.value).width > colW - 30 && size > 50) {
      size -= 4;
      ctx.font = font(800, size);
    }
    ctx.fillText(s.value, x, y + 88);
    ctx.fillStyle = C.text2;
    ctx.font = font(600, 26);
    tracked(ctx, s.label.toUpperCase(), x, y + 132, 4);
  });
}

function weekDots(ctx: CanvasRenderingContext2D, days: boolean[], top: number) {
  const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const size = 104;
  const gap = (CARD_W - PAD * 2 - size * 7) / 6;
  days.forEach((on, i) => {
    const x = PAD + i * (size + gap);
    ctx.beginPath();
    ctx.arc(x + size / 2, top + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = on ? C.volt : C.surface;
    ctx.fill();
    if (!on) {
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = on ? C.bg : C.text3;
    ctx.font = font(700, 36);
    ctx.textAlign = 'center';
    ctx.fillText(labels[i]!, x + size / 2, top + size / 2 + 13);
    ctx.textAlign = 'left';
  });
}

function monthGrid(ctx: CanvasRenderingContext2D, { year, month, active }: { year: number; month: number; active: Set<number> }, top: number): number {
  const days = new Date(year, month, 0).getDate();
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  // Celdas contenidas para que seis semanas quepan sin pisar las cifras.
  const gap = 14;
  const size = 100;
  const left = (CARD_W - (size * 7 + gap * 6)) / 2;
  ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((l, i) => {
    ctx.fillStyle = C.text3;
    ctx.font = font(700, 26);
    ctx.textAlign = 'center';
    ctx.fillText(l, left + i * (size + gap) + size / 2, top);
  });
  const gridTop = top + 30;
  for (let d = 1; d <= days; d++) {
    const cell = offset + d - 1;
    const x = left + (cell % 7) * (size + gap);
    const y = gridTop + Math.floor(cell / 7) * (size + gap);
    const on = active.has(d);
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 24);
    ctx.fillStyle = on ? C.volt : C.surface;
    ctx.fill();
    ctx.fillStyle = on ? C.bg : C.text3;
    ctx.font = font(on ? 800 : 600, 32);
    ctx.fillText(String(d), x + size / 2, y + size / 2 + 11);
  }
  ctx.textAlign = 'left';
  const rows = Math.ceil((offset + days) / 7);
  return gridTop + rows * (size + gap) - gap;
}

function footer(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, 1740);
  ctx.lineTo(CARD_W - PAD, 1740);
  ctx.stroke();
  ctx.fillStyle = C.text2;
  ctx.font = font(500, 30);
  ctx.fillText('Train with purpose.', PAD, 1800);
  ctx.fillStyle = C.volt;
  ctx.font = font(700, 30);
  ctx.textAlign = 'right';
  ctx.fillText('athera-pi.vercel.app', CARD_W - PAD, 1800);
  ctx.textAlign = 'left';
}

/** Dibuja la tarjeta en un canvas nuevo y la devuelve como PNG. */
export async function renderShareCard(spec: CardSpec): Promise<Blob> {
  await fontsReady();
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');
  background(ctx);
  header(ctx, spec.stamp);
  const afterTitle = titleBlock(ctx, spec.title, spec.subtitle, spec.highlight);

  if (spec.kind === 'workout') {
    const top = Math.max(afterTitle + 50, 560);
    bodies(ctx, spec.figure, spec.muscles, top, 1330 - top);
    statGrid(ctx, spec.stats, 1400);
  } else if (spec.kind === 'week') {
    const dotsTop = Math.max(afterTitle + 50, 540);
    weekDots(ctx, spec.days, dotsTop);
    const top = dotsTop + 150;
    bodies(ctx, spec.figure, spec.muscles, top, 1330 - top);
    statGrid(ctx, spec.stats, 1400);
  } else {
    const gridEnd = monthGrid(ctx, spec.month, Math.max(afterTitle + 80, 580));
    // Las cifras, a medio camino entre el calendario y el pie (un mes ocupa cinco o seis filas).
    statGrid(ctx, spec.stats, Math.min(1400, Math.round(gridEnd + (1700 - gridEnd - 300) / 2)));
  }
  footer(ctx);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), 'image/png'));
}
