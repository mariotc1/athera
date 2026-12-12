import { MUSCLE_IDS, type MuscleId, type SessionKind, type TrainingGroup } from './types';
import { MUSCLE_GROUP } from './muscles';
import { t } from '@/i18n/es';

/**
 * Puntos de partida para una sesión creada a mano: «¿Qué entrenas este día?». Cada uno fija el
 * nombre, el tipo y los grupos; los ejercicios se eligen después (o los propone Atlas).
 */
export interface SessionPreset {
  id: string;
  name: string;
  kind: SessionKind;
  groups: TrainingGroup[];
  /** Duración inicial cuando la sesión no lleva ejercicios (cardio, movilidad). */
  minutes?: number;
}

export const SESSION_PRESETS: readonly SessionPreset[] = [
  { id: 'push', name: 'Empuje', kind: 'strength', groups: ['chest', 'shoulders', 'triceps'] },
  { id: 'pull', name: 'Tirón', kind: 'strength', groups: ['back', 'biceps'] },
  { id: 'legs', name: 'Pierna', kind: 'strength', groups: ['quads', 'hamstrings', 'glutes', 'calves'] },
  { id: 'upper', name: 'Torso', kind: 'strength', groups: ['chest', 'back', 'shoulders', 'biceps', 'triceps'] },
  { id: 'full', name: 'Cuerpo completo', kind: 'strength', groups: ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes', 'core'] },
  { id: 'arms', name: 'Hombro y brazo', kind: 'strength', groups: ['shoulders', 'biceps', 'triceps'] },
  { id: 'cardio', name: 'Cardio', kind: 'cardio', groups: ['cardio'], minutes: 30 },
  { id: 'mobility', name: 'Movilidad', kind: 'mobility', groups: ['mobility'], minutes: 20 },
];

export function sessionPreset(id: string | null | undefined): SessionPreset | undefined {
  return SESSION_PRESETS.find((p) => p.id === id);
}

/** Qué trabaja un punto de partida, en pocas palabras (la miniatura del cuerpo hace el resto). */
const PRESET_LINE: Record<string, string> = {
  push: 'Pecho y tríceps',
  pull: 'Espalda y bíceps',
  legs: 'Piernas y glúteo',
  upper: 'Tren superior',
  full: 'Un poco de todo',
  arms: 'Hombro y brazos',
  cardio: 'Correr, bici…',
  mobility: 'Estirar y soltar',
};

export function presetLine(p: SessionPreset): string {
  return PRESET_LINE[p.id] ?? p.groups.map((g) => t.groups[g]).join(' · ');
}

/** Músculos de un punto de partida, para dibujarlo sobre la figura. */
export function presetMuscles(p: SessionPreset): MuscleId[] {
  return MUSCLE_IDS.filter((m) => p.groups.includes(MUSCLE_GROUP[m]));
}

/**
 * Nombre por defecto si el usuario no escribe uno: los dos primeros grupos («Pecho y tríceps»)
 * o el tipo de sesión. Así guardar nunca se bloquea por un nombre vacío.
 */
export function defaultSessionName(groups: readonly TrainingGroup[], kind: SessionKind): string {
  const named = groups.filter((g) => g !== 'full_body').slice(0, 2).map((g) => t.groups[g]);
  if (!named.length) return t.sessionKinds[kind];
  return named.length === 1 ? named[0]! : `${named[0]} y ${named[1]!.toLowerCase()}`;
}
