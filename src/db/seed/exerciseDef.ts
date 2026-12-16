/** Formato compacto de los ejercicios integrados y su conversión al modelo de dominio. */
import type {
  CardioActivity,
  Difficulty,
  Equipment,
  Exercise,
  ExerciseCategory,
  ExerciseType,
  MovementPattern,
  MuscleId,
} from '@/domain/types';
import { ILLUSTRATIONS } from './illustrations';

export type LibraryExercise = Omit<Exercise, 'source' | 'archived' | 'createdAt' | 'updatedAt'>;

export interface Def {
  id: string;
  es: string;
  en: string;
  aka?: string[];
  cat: ExerciseCategory;
  p: MuscleId[];
  s?: MuscleId[];
  eq: Equipment[];
  mp: MovementPattern;
  d?: Difficulty;
  type?: ExerciseType;
  cardio?: CardioActivity;
  rest?: number;
  how: string[];
  tips?: string[];
  errors?: string[];
}

export function ex(def: Def): LibraryExercise {
  const type = def.type ?? 'weight_reps';
  return {
    id: def.id,
    nameEs: def.es,
    nameEn: def.en,
    aliases: def.aka ?? [],
    primaryMuscles: def.p,
    secondaryMuscles: def.s ?? [],
    category: def.cat,
    equipment: def.eq,
    movementPattern: def.mp,
    difficulty: def.d ?? 'intermediate',
    type,
    cardioActivity: def.cardio,
    instructions: def.how,
    tips: def.tips ?? [],
    commonMistakes: def.errors ?? [],
    defaultRestSec: def.rest ?? (type === 'cardio' ? 0 : type === 'duration' ? 60 : 90),
    imageRef: ILLUSTRATIONS[def.id],
  };
}
