import { Bike, Dumbbell, Flame, Footprints, HeartPulse, Mountain, Target, Trophy, Waves, Zap, type LucideIcon } from 'lucide-react';
import type { AvatarColor, AvatarIcon } from '@/domain/types';
import { paletteOf } from './palettes';

export const AVATAR_ICONS: Record<AvatarIcon, LucideIcon> = {
  dumbbell: Dumbbell,
  flame: Flame,
  zap: Zap,
  mountain: Mountain,
  bike: Bike,
  footprints: Footprints,
  heart: HeartPulse,
  trophy: Trophy,
  waves: Waves,
  target: Target,
};

/** Colores de avatar anteriores a las paletas, guardados en perfiles y copias de seguridad. */
const LEGACY_COLOR: Record<string, AvatarColor> = { lime: 'lima', blue: 'oceano', violet: 'lavanda', orange: 'coral', rose: 'rosa', cyan: 'menta', graphite: 'acero' };

/** Paleta de un color de avatar guardado, también si es de los nombres antiguos. */
export function avatarPalette(color: string | undefined): AvatarColor {
  return (color && LEGACY_COLOR[color]) || paletteOf(color as AvatarColor | undefined).id;
}

/** Fondo (degradado) y tinta del avatar: los de su paleta, iguales en claro y oscuro. */
export function avatarColors(color: string | undefined): { from: string; to: string; ink: string } {
  const p = paletteOf(avatarPalette(color)).dark;
  return { from: p.accentFill, to: p.mascot[2], ink: p.accentText };
}
