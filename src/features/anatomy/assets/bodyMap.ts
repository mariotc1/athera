import type { BodyFigure, MuscleId } from '@/domain/types';

/**
 * Mapa anatómico propio de ATHÉRA (vectorial, sin licencias de terceros).
 * Coordenadas en un lienzo de 200 × 430. Se define la mitad izquierda del cuerpo y la
 * derecha se obtiene por simetría, de modo que cada músculo tiene zonas de toque reales en ambos lados.
 */
export const VIEWBOX = '0 0 200 430';

/** Silueta (media figura, lado izquierdo del lienzo). */
export const SILHOUETTE_HALF =
  'M100 8 C88 8 80 17 80 30 C80 42 86 50 91 53 L91 59 C80 62 66 64 56 68 C46 72 41 82 41 95 C40 113 38 132 37 150 C34 170 31 192 30 214 C29 222 28 232 30 240 C33 245 38 243 39 237 C40 229 41 221 42 214 C45 194 48 172 50 153 C52 137 54 121 57 106 C59 128 63 150 67 172 C66 184 63 196 62 208 C61 240 63 270 67 298 C68 312 67 326 68 340 C69 362 71 384 74 402 C73 410 71 416 77 418 L94 418 C96 412 95 404 94 398 C94 380 96 360 96 340 C96 322 95 312 95 300 C96 270 98 242 100 216 Z';

export interface MusclePath {
  muscle: MuscleId;
  d: string;
}

export const FRONT_MUSCLES: MusclePath[] = [
  { muscle: 'traps', d: 'M91 60 C82 62 70 64 60 67 C70 69 82 69 92 68 Z' },
  { muscle: 'side_delts', d: 'M55 69 C47 72 42 80 42 93 C42 101 43 107 45 112 C46 99 49 86 56 76 C57 73 57 71 55 69 Z' },
  { muscle: 'front_delts', d: 'M58 70 C56 74 53 80 50 88 C48 96 48 104 50 110 C55 104 60 94 66 84 C66 79 64 74 60 70 Z' },
  { muscle: 'chest', d: 'M67 76 C64 82 61 92 59 102 C63 113 74 119 87 119 C93 119 97 117 99 113 L99 76 C89 72 77 72 67 76 Z' },
  { muscle: 'biceps', d: 'M48 110 C45.5 120 44 132 44 145 C46.5 149.5 50.5 149.5 52.5 146 C53.5 134 54 121 54 111 C52.5 107 49.5 106.5 48 110 Z' },
  { muscle: 'forearms', d: 'M43 156 C39 172 36 190 34 208 C36 213 41 213 42 209 C44 191 47 173 50 157 C48 152 45 152 43 156 Z' },
  { muscle: 'abs', d: 'M99 121 C93 121 87 123 85 127 C84 147 85 171 88 197 C92 205 96 207 99 207 Z' },
  { muscle: 'obliques', d: 'M83 124 C75 126 69 129 64 132 C66 148 68 164 70 177 C74 186 80 194 86 199 C84 173 82 149 83 124 Z' },
  { muscle: 'abductors', d: 'M66 199 C64 212 64 226 66 239 C70 229 74 217 78 207 C74 202 70 200 66 199 Z' },
  { muscle: 'quads', d: 'M79 207 C71 223 67 247 68 273 C70 287 75 297 81 301 C87 299 92 293 94 283 C96 263 96 241 92 223 C89 215 85 209 79 207 Z' },
  { muscle: 'adductors', d: 'M95 214 C93 228 94 248 95 266 C97 256 99 236 99 217 C98 214 96 213 95 214 Z' },
  { muscle: 'calves', d: 'M92 314 C88 325 86 341 88 357 C90 363 93 363 94 357 C95 343 95 327 94 316 Z' },
];

export const BACK_MUSCLES: MusclePath[] = [
  { muscle: 'traps', d: 'M100 52 C96 55 92 59 88 62 C80 66 70 68 61 70 C72 75 84 84 91 99 C95 111 98 124 100 134 Z' },
  { muscle: 'side_delts', d: 'M55 69 C47 72 42 80 42 93 C42 101 43 107 45 112 C46 99 49 86 56 76 C57 73 57 71 55 69 Z' },
  { muscle: 'rear_delts', d: 'M59 71 C53 75 49 82 47 91 C48 98 51 101 55 99 C58 90 62 82 67 77 C65 74 62 72 59 71 Z' },
  { muscle: 'upper_back', d: 'M68 79 C63 87 61 97 63 107 C71 111 81 113 90 111 C86 97 79 87 68 79 Z' },
  { muscle: 'lats', d: 'M62 111 C62 127 64 147 68 169 C76 177 86 181 94 183 C94 167 92 149 90 133 C84 123 72 115 62 111 Z' },
  { muscle: 'lower_back', d: 'M99 137 C95 151 93 167 91 187 C94 193 97 195 99 195 Z' },
  { muscle: 'triceps', d: 'M45 101 C42 115 41 131 42 147 C45 151 50 151 52 147 C54 133 55 117 54 105 C51 100 48 99 45 101 Z' },
  { muscle: 'forearms', d: 'M43 156 C39 172 36 190 34 208 C36 213 41 213 42 209 C44 191 47 173 50 157 C48 152 45 152 43 156 Z' },
  { muscle: 'abductors', d: 'M71 196 C67 200 65 206 64 213 C70 205 78 200 87 198 C81 195 75 195 71 196 Z' },
  { muscle: 'glutes', d: 'M98 198 C88 198 77 202 68 212 C64 224 66 238 72 246 C82 252 94 250 99 246 Z' },
  { muscle: 'hamstrings', d: 'M71 252 C69 268 70 284 73 297 C79 303 86 303 92 297 C95 283 95 267 94 254 C86 256 78 256 71 252 Z' },
  { muscle: 'adductors', d: 'M96 254 C95 264 96 274 97 284 C99 274 99 264 99 252 Z' },
  { muscle: 'calves', d: 'M73 316 C69 330 69 348 73 362 C77 370 83 372 87 364 C91 350 92 334 90 318 C84 312 78 312 73 316 Z' },
];


/**
 * Proporciones de la figura femenina: cuánto se acerca (o aleja) del eje cada altura del cuerpo.
 * Hombros y cintura más estrechos, cadera y muslos más anchos. Se aplica a la silueta y a todos
 * los músculos con la misma función, así las zonas de toque siguen encajando.
 */
const FEMALE_WIDTH: [number, number][] = [
  [0, 0.95],
  [55, 0.92],
  [75, 0.86],
  [110, 0.87],
  [150, 0.8],
  [180, 0.86],
  [205, 1.05],
  [235, 1.1],
  [270, 1.05],
  [310, 0.97],
  [430, 0.94],
];

function widthAt(y: number): number {
  for (let i = 1; i < FEMALE_WIDTH.length; i++) {
    const [y1, w1] = FEMALE_WIDTH[i]!;
    const [y0, w0] = FEMALE_WIDTH[i - 1]!;
    if (y <= y1) {
      const t = (y - y0) / (y1 - y0);
      const smooth = t * t * (3 - 2 * t);
      return w0 + (w1 - w0) * smooth;
    }
  }
  return FEMALE_WIDTH[FEMALE_WIDTH.length - 1]![1];
}

/** Deforma un trazado (solo comandos absolutos M/L/C/Z) acercando cada punto al eje según su altura. */
/** Por debajo del hombro, el brazo se desplaza entero (sin curvarse) lo mismo que la axila. */
const ARM_FROM_Y = 95;
const ARM_MAX_X = 58;
const ARM_SHIFT = (100 - ARM_MAX_X) * (1 - widthAt(ARM_FROM_Y));

function warpPoint(x: number, y: number): number {
  if (y > ARM_FROM_Y && x < ARM_MAX_X) return x + ARM_SHIFT;
  return 100 - (100 - x) * widthAt(y);
}

function warp(d: string): string {
  // Los trazados son pares «x y» consecutivos: se recorren por parejas.
  return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, xs: string, ys: string) => {
    const y = Number(ys);
    return `${Math.round(warpPoint(Number(xs), y) * 10) / 10} ${y}`;
  });
}

const FEMALE = {
  silhouette: warp(SILHOUETTE_HALF),
  front: FRONT_MUSCLES.map((m) => ({ ...m, d: warp(m.d) })),
  back: BACK_MUSCLES.map((m) => ({ ...m, d: warp(m.d) })),
};

export function figurePaths(figure: BodyFigure) {
  return figure === 'female' ? FEMALE : { silhouette: SILHOUETTE_HALF, front: FRONT_MUSCLES, back: BACK_MUSCLES };
}
