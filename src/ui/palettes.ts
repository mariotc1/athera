import type { AccentPalette } from '@/domain/types';

/**
 * Paletas de color personalizadas. Cada una está ajustada a mano para el tema claro y el oscuro:
 * el texto de acento contrasta con el fondo, la tinta sobre el relleno se lee siempre y los tres
 * anillos se distinguen entre sí (ver palettes.test.ts). Solo cambian los colores de marca; los
 * que significan algo (cargado / listo, éxito, aviso, peligro), las medallas y el logo no cambian.
 *
 * «Lima» es la paleta original: no sobrescribe nada y la app queda tal cual la define index.css.
 */
export interface PaletteTheme {
  /** Texto e iconos de acento sobre el fondo. */
  accent: string;
  accentHover: string;
  accentSoft: string;
  /** Tinta sobre el relleno de marca. */
  accentText: string;
  /** Relleno de marca: botones, pestañas activas, chips elegidos. */
  accentFill: string;
  accentGlow: string;
  heroGlow: string;
  ringDays: string;
  ringMinutes: string;
  ringSets: string;
  /** Cuerpo de Atlas: brillo, color y sombra. */
  mascot: [light: string, base: string, deep: string];
}

export interface Palette {
  id: AccentPalette;
  label: string;
  light: PaletteTheme;
  dark: PaletteTheme;
}

export const PALETTES: readonly Palette[] = [
  {
    id: 'lima',
    label: 'Lima',
    light: {
      accent: '#4a7d0e', accentHover: '#b6e353', accentSoft: '#dcecbd', accentText: '#11140f', accentFill: '#c6f06a',
      accentGlow: 'rgb(140 190 40 / 0.38)', heroGlow: 'rgb(198 240 106 / 0.42)',
      ringDays: '#4a7d0e', ringMinutes: '#6d4fe0', ringSets: '#0b8fb0', mascot: ['#DDF79C', '#C6F06A', '#9FD13E'],
    },
    dark: {
      accent: '#c6f06a', accentHover: '#d6f58a', accentSoft: '#1a2414', accentText: '#12160d', accentFill: '#c6f06a',
      accentGlow: 'rgb(198 240 106 / 0.16)', heroGlow: 'rgb(198 240 106 / 0.34)',
      ringDays: '#c6f06a', ringMinutes: '#a48bff', ringSets: '#4fd8f0', mascot: ['#DDF79C', '#C6F06A', '#9FD13E'],
    },
  },
  {
    id: 'rosa',
    label: 'Rosa palo',
    light: {
      accent: '#a63a62', accentHover: '#eda2b8', accentSoft: '#f5dce4', accentText: '#2a0f18', accentFill: '#f4b6c8',
      accentGlow: 'rgb(214 110 145 / 0.35)', heroGlow: 'rgb(244 182 200 / 0.5)',
      ringDays: '#c2547c', ringMinutes: '#6d4fe0', ringSets: '#0b8fb0', mascot: ['#FCE1E9', '#F4B6C8', '#E58FAA'],
    },
    dark: {
      accent: '#f4b6c8', accentHover: '#f8cad7', accentSoft: '#2a1820', accentText: '#2a0f18', accentFill: '#f4b6c8',
      accentGlow: 'rgb(244 182 200 / 0.16)', heroGlow: 'rgb(244 182 200 / 0.3)',
      ringDays: '#f4b6c8', ringMinutes: '#a48bff', ringSets: '#4fd8f0', mascot: ['#FCE1E9', '#F4B6C8', '#E58FAA'],
    },
  },
  {
    id: 'lavanda',
    label: 'Lavanda',
    light: {
      accent: '#5b3fd0', accentHover: '#b5a3ff', accentSoft: '#e3dcfb', accentText: '#160f33', accentFill: '#c4b5ff',
      accentGlow: 'rgb(130 100 240 / 0.32)', heroGlow: 'rgb(196 181 255 / 0.5)',
      ringDays: '#6a4fe0', ringMinutes: '#c77a0a', ringSets: '#0b8fb0', mascot: ['#E6DEFF', '#C4B5FF', '#9C87F2'],
    },
    dark: {
      accent: '#c4b5ff', accentHover: '#d3c8ff', accentSoft: '#1d1830', accentText: '#160f33', accentFill: '#c4b5ff',
      accentGlow: 'rgb(196 181 255 / 0.16)', heroGlow: 'rgb(196 181 255 / 0.3)',
      ringDays: '#c4b5ff', ringMinutes: '#ffc46b', ringSets: '#4fd8f0', mascot: ['#E6DEFF', '#C4B5FF', '#9C87F2'],
    },
  },
  {
    id: 'oceano',
    label: 'Océano',
    light: {
      accent: '#1764c0', accentHover: '#6ab8fa', accentSoft: '#d6e8fa', accentText: '#04172b', accentFill: '#8ccbff',
      accentGlow: 'rgb(60 140 230 / 0.32)', heroGlow: 'rgb(124 196 255 / 0.5)',
      ringDays: '#1f6fd1', ringMinutes: '#d0457a', ringSets: '#4a7d0e', mascot: ['#C6E5FF', '#7CC4FF', '#4A9FE8'],
    },
    dark: {
      accent: '#7cc4ff', accentHover: '#9ad2ff', accentSoft: '#0f1d2b', accentText: '#04172b', accentFill: '#7cc4ff',
      accentGlow: 'rgb(124 196 255 / 0.16)', heroGlow: 'rgb(124 196 255 / 0.3)',
      ringDays: '#7cc4ff', ringMinutes: '#ff9fbf', ringSets: '#c6f06a', mascot: ['#C6E5FF', '#7CC4FF', '#4A9FE8'],
    },
  },
  {
    id: 'coral',
    label: 'Coral',
    light: {
      accent: '#b24a28', accentHover: '#ff9c7e', accentSoft: '#f8dfd6', accentText: '#2b1008', accentFill: '#ffb59d',
      accentGlow: 'rgb(230 120 90 / 0.32)', heroGlow: 'rgb(255 174 148 / 0.5)',
      ringDays: '#c4562f', ringMinutes: '#6d4fe0', ringSets: '#0b8fb0', mascot: ['#FFD7CA', '#FFAE94', '#F2876A'],
    },
    dark: {
      accent: '#ffae94', accentHover: '#ffc2ae', accentSoft: '#2b1a14', accentText: '#2b1008', accentFill: '#ffae94',
      accentGlow: 'rgb(255 174 148 / 0.16)', heroGlow: 'rgb(255 174 148 / 0.3)',
      ringDays: '#ffae94', ringMinutes: '#a48bff', ringSets: '#4fd8f0', mascot: ['#FFD7CA', '#FFAE94', '#F2876A'],
    },
  },
  {
    id: 'amarillo',
    label: 'Amarillo',
    light: {
      accent: '#7a6300', accentHover: '#f0d672', accentSoft: '#f3ecc9', accentText: '#241d03', accentFill: '#f5e08a',
      accentGlow: 'rgb(220 190 70 / 0.32)', heroGlow: 'rgb(245 224 138 / 0.55)',
      ringDays: '#8f7400', ringMinutes: '#6d4fe0', ringSets: '#0b8fb0', mascot: ['#FCF3C6', '#F5E08A', '#E3C454'],
    },
    dark: {
      accent: '#f5e08a', accentHover: '#f8e9a8', accentSoft: '#24210f', accentText: '#241d03', accentFill: '#f5e08a',
      accentGlow: 'rgb(245 224 138 / 0.16)', heroGlow: 'rgb(245 224 138 / 0.28)',
      ringDays: '#f5e08a', ringMinutes: '#a48bff', ringSets: '#4fd8f0', mascot: ['#FCF3C6', '#F5E08A', '#E3C454'],
    },
  },
  {
    id: 'menta',
    label: 'Menta',
    light: {
      accent: '#127a54', accentHover: '#7ee6ba', accentSoft: '#d3f1e4', accentText: '#052016', accentFill: '#9af0cb',
      accentGlow: 'rgb(60 190 140 / 0.3)', heroGlow: 'rgb(142 239 198 / 0.5)',
      ringDays: '#138a5e', ringMinutes: '#d0457a', ringSets: '#6d4fe0', mascot: ['#C9F8E3', '#8EEFC6', '#5DD3A3'],
    },
    dark: {
      accent: '#8eefc6', accentHover: '#a8f4d4', accentSoft: '#10241c', accentText: '#052016', accentFill: '#8eefc6',
      accentGlow: 'rgb(142 239 198 / 0.16)', heroGlow: 'rgb(142 239 198 / 0.3)',
      ringDays: '#8eefc6', ringMinutes: '#ff9fbf', ringSets: '#a48bff', mascot: ['#C9F8E3', '#8EEFC6', '#5DD3A3'],
    },
  },
  {
    id: 'acero',
    label: 'Acero',
    light: {
      accent: '#3d4b59', accentHover: '#aebccb', accentSoft: '#dfe5eb', accentText: '#0e151c', accentFill: '#bccad8',
      accentGlow: 'rgb(100 120 140 / 0.3)', heroGlow: 'rgb(170 188 206 / 0.5)',
      ringDays: '#4a5a6a', ringMinutes: '#d0457a', ringSets: '#0b8fb0', mascot: ['#E3EAF1', '#B8C6D4', '#8C9BAA'],
    },
    dark: {
      accent: '#b8c6d4', accentHover: '#cdd7e1', accentSoft: '#1a1f25', accentText: '#0e151c', accentFill: '#b8c6d4',
      accentGlow: 'rgb(184 198 212 / 0.14)', heroGlow: 'rgb(184 198 212 / 0.22)',
      ringDays: '#b8c6d4', ringMinutes: '#ff7a9e', ringSets: '#c6f06a', mascot: ['#E3EAF1', '#B8C6D4', '#8C9BAA'],
    },
  },
];

export const DEFAULT_PALETTE: AccentPalette = 'lima';

export function paletteOf(id: AccentPalette | undefined): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0]!;
}

/** Neutros sin el matiz verde de Lima, para que los fondos no tiñan el resto de paletas. */
const NEUTRALS: Record<'light' | 'dark', Record<string, string>> = {
  light: {
    '--bg': '#eeeeec', '--bg-elevated': '#f5f5f3', '--surface': '#fafaf9', '--surface-2': '#e5e5e2', '--surface-3': '#dadad6',
    '--text': '#121416', '--text-2': '#4a4e52', '--text-3': '#63676b', '--border': '#d9d9d5', '--border-strong': '#c4c4bf',
  },
  dark: {
    '--bg-elevated': '#0c0d0e', '--surface': '#111314', '--surface-2': '#191b1c', '--surface-3': '#232628',
    '--text': '#f4f5f6', '--text-2': '#a5a9ac', '--text-3': '#82878b', '--border': '#1e2021', '--border-strong': '#33373a',
  },
};

/**
 * Variables CSS que una paleta sobrescribe en un tema. Vacío para Lima: manda index.css.
 * Las escalas derivadas (mapa de calor, avisos informativos) salen del propio acento.
 */
export function paletteVars(id: AccentPalette | undefined, theme: 'light' | 'dark'): Record<string, string> {
  const palette = paletteOf(id);
  if (palette.id === DEFAULT_PALETTE) return {};
  const p = palette[theme];
  const heat =
    theme === 'dark'
      ? { '--heat-1': mix(p.accentFill, 22, 'var(--heat-0)'), '--heat-2': mix(p.accentFill, 50, 'var(--heat-0)'), '--heat-3': mix(p.accentFill, 78, 'var(--heat-0)'), '--heat-4': p.accentFill }
      : { '--heat-1': mix(p.accentFill, 45, 'var(--heat-0)'), '--heat-2': mix(p.accentFill, 70, p.accent), '--heat-3': mix(p.accentFill, 30, p.accent), '--heat-4': p.accent };
  return {
    ...NEUTRALS[theme],
    '--accent': p.accent,
    '--accent-hover': p.accentHover,
    '--accent-soft': p.accentSoft,
    '--accent-text': p.accentText,
    '--accent-fill': p.accentFill,
    '--accent-glow': p.accentGlow,
    '--hero-glow': p.heroGlow,
    '--ring-days': p.ringDays,
    '--ring-minutes': p.ringMinutes,
    '--ring-sets': p.ringSets,
    '--mascot-light': p.mascot[0],
    '--mascot': p.mascot[1],
    '--mascot-deep': p.mascot[2],
    '--info-soft': mix(p.accentFill, theme === 'dark' ? 10 : 22, 'var(--surface)'),
    // Serie hecha: el color de la paleta, más claro en oscuro, con la tinta oscura de la marca.
    '--done': theme === 'dark' ? mix(p.accentFill, 70, '#ffffff') : p.accentFill,
    '--done-text': p.accentText,
    '--done-soft': mix(p.accentFill, theme === 'dark' ? 14 : 30, 'var(--surface)'),
    '--done-glow': p.accentGlow,
    // Serie escrita sin marcar: contorno y fondo suave, así nunca se parece al relleno de «hecho».
    '--nudge-bg': p.accentSoft,
    '--nudge-text': p.accent,
    '--nudge-border': p.accent,
    ...heat,
  };
}

/** Todas las variables que alguna paleta puede tocar: para limpiarlas al volver a Lima. */
export const PALETTE_VAR_NAMES: readonly string[] = [...new Set([...Object.keys(paletteVars('rosa', 'light')), ...Object.keys(paletteVars('rosa', 'dark'))])];

function mix(color: string, pct: number, other: string): string {
  return `color-mix(in oklab, ${color} ${pct}%, ${other})`;
}

/** Paleta activa en el documento (la aplica ThemeController): para lo que se dibuja en canvas. */
export function activePalette(): Palette {
  const id = typeof document === 'undefined' ? undefined : (document.documentElement.dataset.palette as AccentPalette | undefined);
  return paletteOf(id);
}

/** «#c6f06a» → «rgba(198,240,106,0.4)». */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
