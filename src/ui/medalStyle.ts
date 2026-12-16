import { Clock, Dumbbell, Flame, Route, Target, TrendingUp, Trophy, Weight, type LucideIcon } from 'lucide-react';
import type { AchievementIcon, Tier } from '@/domain/achievements';

export const MEDAL_ICON: Record<AchievementIcon, LucideIcon> = {
  flame: Flame,
  target: Target,
  dumbbell: Dumbbell,
  trophy: Trophy,
  weight: Weight,
  trending: TrendingUp,
  route: Route,
  clock: Clock,
};

/** Acabado metálico de cada nivel: luz, medio, sombra, grabado y halo. */
export const TIER_METAL: Record<Tier | 'locked', { light: string; mid: string; dark: string; ink: string; glow: string }> = {
  bronze: { light: '#ffd9b0', mid: '#cd8445', dark: '#6b3612', ink: '#4a2408', glow: '#e0954f' },
  silver: { light: '#ffffff', mid: '#c9d1db', dark: '#6c7684', ink: '#3b434e', glow: '#dfe6ee' },
  gold: { light: '#fff6c2', mid: '#f2c230', dark: '#9a6400', ink: '#5b3a00', glow: '#ffd23f' },
  platinum: { light: '#ffffff', mid: '#bfe3f0', dark: '#4f8197', ink: '#1f4656', glow: '#a8e6ff' },
  titanium: { light: '#e7ffb8', mid: '#5f6672', dark: '#15181d', ink: '#c6f06a', glow: '#c6f06a' },
  // Bloqueada: grafito en oscuro y gris perla en claro (variables del tema, ver index.css).
  locked: { light: 'var(--medal-locked-light)', mid: 'var(--medal-locked-mid)', dark: 'var(--medal-locked-dark)', ink: 'var(--medal-locked-ink)', glow: 'transparent' },
};
