import { Bike, Dumbbell, Flame, Footprints, HeartPulse, Mountain, Target, Trophy, Waves, Zap, type LucideIcon } from 'lucide-react';
import type { AvatarColor, AvatarIcon } from '@/domain/types';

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

/** Fondo (degradado) y tinta de cada color de avatar. */
export const AVATAR_COLORS: Record<AvatarColor, { from: string; to: string; ink: string }> = {
  lime: { from: '#d8f57a', to: '#a8dc3c', ink: '#132006' },
  blue: { from: '#7fb0ff', to: '#3a6ff0', ink: '#ffffff' },
  violet: { from: '#c2a8ff', to: '#7b55f0', ink: '#ffffff' },
  orange: { from: '#ffc07a', to: '#ff7a2e', ink: '#2a1302' },
  rose: { from: '#ff9db8', to: '#f0436e', ink: '#ffffff' },
  cyan: { from: '#8ff0e6', to: '#1fbfb2', ink: '#05221f' },
  graphite: { from: '#5b625e', to: '#272b29', ink: '#e8ece9' },
};
