import type { AchievementIcon, Tier } from '@/domain/achievements';
import type { ShareLoad } from '@/domain/shareStats';
import type { BodyFigure, MuscleId } from '@/domain/types';
import { figurePaths } from '@/features/anatomy/assets/bodyMap';
import { MEDAL_ICON, TIER_METAL } from '@/ui/medalStyle';
import { iconMarkup } from './iconMarkup';

/**
 * Piezas de dibujo comunes a las imágenes para compartir (la tarjeta de historia y Photo Gym):
 * la tipografía de la app, carga de imágenes, medallas en vector y texto con espaciado.
 */
export const FONT = '"Inter Variable", Inter, system-ui, -apple-system, sans-serif';

export interface CardMedal {
  icon: AchievementIcon;
  tier: Tier;
  title: string;
}

export const font = (weight: number, size: number) => `${weight} ${size}px ${FONT}`;

export async function fontsReady() {
  if (!('fonts' in document)) return;
  await Promise.all(['500', '600', '700', '800'].map((w) => document.fonts.load(`${w} 40px ${FONT}`).catch(() => undefined)));
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export const svgImage = (svg: string) => loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);

/** Medalla en miniatura: canto metálico, cara con luz y el icono grabado (como en la app). */
export function medalSvg({ icon, tier }: CardMedal): string {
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
export function trackedWidth(ctx: CanvasRenderingContext2D, text: string, spacing: number) {
  return [...text].reduce((w, ch) => w + ctx.measureText(ch).width + spacing, -spacing);
}


export interface BodiesOptions {
  figure: BodyFigure;
  loads: ReadonlyMap<MuscleId, ShareLoad>;
  colors: Record<ShareLoad, string>;
  /** Esquina superior izquierda de la figura anterior y alto de cada figura. */
  left: number;
  top: number;
  height: number;
  /** Separación entre la figura anterior y la posterior. */
  gap: number;
  /** Relleno suave del cuerpo y de los músculos sin carga. */
  tint: string;
  /** Contorno del cuerpo. */
  line: string;
  /** Hueco entre músculos: un color, o «cut» para recortarlo (transparente de verdad). */
  seam: string | 'cut';
  /** Brillo de los músculos cargados. */
  glow?: number;
}

/**
 * Las dos figuras (delante y detrás) como en la app: cuerpo con un tono suave, cada músculo con el
 * color de su carga y separado del siguiente por un hueco, recortados dentro de la silueta, y el
 * contorno abierto por el eje (sin raya en la cabeza). La usan la tarjeta de historia y Photo Gym.
 */
export function drawBodies(ctx: CanvasRenderingContext2D, o: BodiesOptions) {
  const paths = figurePaths(o.figure);
  const scale = o.height / 430;
  const w = 200 * scale;
  const silhouette = new Path2D(paths.silhouette);
  const outline = new Path2D(paths.silhouette.replace(/\s*Z\s*$/i, ''));
  for (const [i, list] of [paths.front, paths.back].entries()) {
    ctx.save();
    ctx.translate(o.left + i * (w + o.gap), o.top);
    ctx.scale(scale, scale);
    for (const mirror of [false, true]) {
      ctx.save();
      if (mirror) {
        ctx.translate(200, 0);
        ctx.scale(-1, 1);
      }
      ctx.save();
      ctx.fillStyle = o.tint;
      ctx.fill(silhouette);
      ctx.clip(silhouette);
      for (const { muscle, d } of list) {
        const p = new Path2D(d);
        const load = o.loads.get(muscle);
        ctx.save();
        if (load) {
          ctx.shadowColor = o.colors[load];
          ctx.shadowBlur = o.glow ?? 16;
        }
        ctx.fillStyle = load ? o.colors[load] : o.tint;
        ctx.fill(p);
        ctx.restore();
        ctx.save();
        if (o.seam === 'cut') ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = o.seam === 'cut' ? '#000' : o.seam;
        ctx.lineWidth = 1.3;
        ctx.stroke(p);
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = o.line;
      ctx.lineWidth = 1.1;
      ctx.stroke(outline);
      ctx.restore();
    }
    ctx.restore();
  }
}
