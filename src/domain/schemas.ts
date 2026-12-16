import { z } from 'zod';
import { ILLUSTRATION_REF } from './illustration';
import { EQUIPMENT, EXERCISE_CATEGORIES, MOVEMENT_PATTERNS, MUSCLE_IDS } from './types';

const lines = z
  .array(z.string().trim().max(300))
  .max(20)
  .transform((arr) => arr.filter((s) => s.length > 0));

/** Validación de un ejercicio personalizado (formulario y servicio). */
export const customExerciseSchema = z
  .object({
    nameEs: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(80, 'Máximo 80 caracteres'),
    nameEn: z.string().trim().max(80).default(''),
    category: z.enum(EXERCISE_CATEGORIES),
    type: z.enum(['weight_reps', 'bodyweight_reps', 'duration', 'cardio']),
    primaryMuscles: z.array(z.enum(MUSCLE_IDS)),
    secondaryMuscles: z.array(z.enum(MUSCLE_IDS)).default([]),
    equipment: z.array(z.enum(EQUIPMENT)).min(1, 'Selecciona al menos un equipamiento'),
    movementPattern: z.enum(MOVEMENT_PATTERNS),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    defaultRestSec: z.number().int().min(0, 'No puede ser negativo').max(900, 'Máximo 15 minutos'),
    instructions: lines.default([]),
    tips: lines.default([]),
    commonMistakes: lines.default([]),
    /** Ilustración elegida del catálogo (`ek:NNNN`); la foto propia se guarda aparte. */
    imageRef: z.string().regex(ILLUSTRATION_REF).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type !== 'cardio' && v.category !== 'mobility' && v.primaryMuscles.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['primaryMuscles'], message: 'Selecciona al menos un músculo principal' });
    }
    const overlap = v.secondaryMuscles.filter((m) => v.primaryMuscles.includes(m));
    if (overlap.length) {
      ctx.addIssue({ code: 'custom', path: ['secondaryMuscles'], message: 'Un músculo no puede ser principal y secundario a la vez' });
    }
  });

export type CustomExerciseInput = z.input<typeof customExerciseSchema>;
export type CustomExerciseData = z.output<typeof customExerciseSchema>;
