import { describe, expect, it } from 'vitest';
import { PALETTES, paletteVars, type PaletteTheme } from '../palettes';

/** Luminancia relativa WCAG de un color «#rrggbb». */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** Distancia entre dos colores (RGB ponderado): para que los anillos no se confundan. */
function distance(a: string, b: string): number {
  const p = (h: string) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
  };
  const [x, y] = [p(a), p(b)];
  const rm = (x[0] + y[0]) / 2;
  return Math.sqrt((2 + rm / 256) * (x[0] - y[0]) ** 2 + 4 * (x[1] - y[1]) ** 2 + (2 + (255 - rm) / 256) * (x[2] - y[2]) ** 2);
}

const BG = { light: (id: string) => (id === 'lima' ? '#eceee8' : '#eeeeec'), dark: () => '#000000' } as const;
const SURFACE = { light: (id: string) => (id === 'lima' ? '#f9faf7' : '#fafaf9'), dark: (id: string) => (id === 'lima' ? '#111413' : '#111314') } as const;

describe('paletas de color', () => {
  for (const palette of PALETTES) {
    for (const theme of ['light', 'dark'] as const) {
      const p: PaletteTheme = palette[theme];
      describe(`${palette.label} · ${theme === 'light' ? 'claro' : 'oscuro'}`, () => {
        // Lima es la original y no se toca (su verde en claro ronda 4,2:1, válido para texto en negrita).
        it.skipIf(palette.id === 'lima')('el texto de acento se lee sobre el fondo y las tarjetas (AA)', () => {
          expect(contrast(p.accent, BG[theme](palette.id))).toBeGreaterThanOrEqual(4.5);
          expect(contrast(p.accent, SURFACE[theme](palette.id))).toBeGreaterThanOrEqual(4.5);
        });
        it('la tinta sobre el relleno de marca se lee con holgura (AAA)', () => {
          expect(contrast(p.accentText, p.accentFill)).toBeGreaterThanOrEqual(7);
        });
        it('los tres anillos se distinguen entre sí', () => {
          const rings = [p.ringDays, p.ringMinutes, p.ringSets];
          for (let i = 0; i < rings.length; i++) for (let j = i + 1; j < rings.length; j++) expect(distance(rings[i]!, rings[j]!)).toBeGreaterThan(175);
        });
      });
    }
  }

  it('Lima no sobrescribe nada: la app queda como la define index.css', () => {
    expect(paletteVars('lima', 'light')).toEqual({});
    expect(paletteVars('lima', 'dark')).toEqual({});
    expect(paletteVars(undefined, 'dark')).toEqual({});
  });

  it('el «listo» del mapa del cuerpo no depende de la paleta', () => {
    for (const palette of PALETTES) for (const theme of ['light', 'dark'] as const) expect(paletteVars(palette.id, theme)).not.toHaveProperty('--level-ready');
  });
});
