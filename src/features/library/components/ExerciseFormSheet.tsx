import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { customExerciseSchema, type CustomExerciseInput } from '@/domain/schemas';
import {
  EQUIPMENT,
  EXERCISE_CATEGORIES,
  MOVEMENT_PATTERNS,
  MUSCLE_IDS,
  type Difficulty,
  type Equipment,
  type Exercise,
  type ExerciseCategory,
  type ExerciseType,
  type MovementPattern,
  type MuscleId,
} from '@/domain/types';
import { t } from '@/i18n/es';
import { exerciseService } from '@/services/exerciseService';
import { toast } from '@/stores/uiStore';
import { Button, ChipGroup, Field, NumberStepper, Segmented, Select, Sheet, TextArea, TextInput } from '@/ui';

interface FormValues {
  nameEs: string;
  nameEn: string;
  category: ExerciseCategory;
  type: ExerciseType;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  equipment: Equipment[];
  movementPattern: MovementPattern;
  difficulty: Difficulty;
  defaultRestSec: number;
  instructionsText: string;
  tipsText: string;
  mistakesText: string;
}

const EMPTY: FormValues = {
  nameEs: '',
  nameEn: '',
  category: 'chest',
  type: 'weight_reps',
  primaryMuscles: [],
  secondaryMuscles: [],
  equipment: [],
  movementPattern: 'isolation',
  difficulty: 'intermediate',
  defaultRestSec: 90,
  instructionsText: '',
  tipsText: '',
  mistakesText: '',
};

function toForm(e: Exercise): FormValues {
  return {
    nameEs: e.nameEs,
    nameEn: e.nameEn,
    category: e.category,
    type: e.type,
    primaryMuscles: e.primaryMuscles,
    secondaryMuscles: e.secondaryMuscles,
    equipment: e.equipment,
    movementPattern: e.movementPattern,
    difficulty: e.difficulty,
    defaultRestSec: e.defaultRestSec,
    instructionsText: e.instructions.join('\n'),
    tipsText: e.tips.join('\n'),
    mistakesText: e.commonMistakes.join('\n'),
  };
}

const splitLines = (s: string) => s.split('\n').map((l) => l.trim());

const TYPE_OPTIONS = [
  { value: 'weight_reps', label: 'Peso' },
  { value: 'bodyweight_reps', label: 'Corporal' },
  { value: 'duration', label: 'Tiempo' },
  { value: 'cardio', label: 'Cardio' },
] as const;

const muscleOptions = MUSCLE_IDS.map((m) => ({ value: m, label: t.muscles[m] }));

export function ExerciseFormSheet({
  open,
  onClose,
  exercise,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** Si se indica, edita ese ejercicio personalizado. */
  exercise?: Exercise;
  onSaved?: (exercise: Exercise) => void;
}) {
  const { control, register, handleSubmit, reset, setError, formState } = useForm<FormValues>({ defaultValues: EMPTY });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) reset(exercise ? toForm(exercise) : EMPTY);
  }, [open, exercise, reset]);

  const onSubmit = handleSubmit(async (v) => {
    const input: CustomExerciseInput = {
      nameEs: v.nameEs,
      nameEn: v.nameEn,
      category: v.category,
      type: v.type,
      primaryMuscles: v.primaryMuscles,
      secondaryMuscles: v.secondaryMuscles,
      equipment: v.equipment,
      movementPattern: v.movementPattern,
      difficulty: v.difficulty,
      defaultRestSec: v.defaultRestSec,
      instructions: splitLines(v.instructionsText),
      tips: splitLines(v.tipsText),
      commonMistakes: splitLines(v.mistakesText),
    };
    const parsed = customExerciseSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === 'string' && key in EMPTY) setError(key as keyof FormValues, { message: issue.message });
      }
      return;
    }
    setSaving(true);
    try {
      const saved = exercise ? await exerciseService.updateCustom(exercise.id, input) : await exerciseService.createCustom(input);
      toast.success(exercise ? 'Ejercicio actualizado' : 'Ejercicio creado');
      onSaved?.(saved);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar el ejercicio');
    } finally {
      setSaving(false);
    }
  });

  const errors = formState.errors;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={exercise ? 'Editar ejercicio' : 'Nuevo ejercicio'}
      description={exercise ? 'Los entrenamientos anteriores conservan el nombre y los músculos con los que se registraron.' : undefined}
      full
      footer={
        <Button block size="lg" loading={saving} onClick={() => void onSubmit()}>
          {exercise ? 'Guardar cambios' : 'Crear ejercicio'}
        </Button>
      }
    >
      <form className="space-y-5" onSubmit={(e) => void onSubmit(e)} noValidate>
        <Field label="Nombre" htmlFor="ex-name" error={errors.nameEs?.message}>
          <TextInput id="ex-name" placeholder="Ej. Remo en T" autoComplete="off" invalid={!!errors.nameEs} {...register('nameEs')} />
        </Field>
        <Field label="Nombre en inglés (opcional)" htmlFor="ex-name-en">
          <TextInput id="ex-name-en" placeholder="Ej. T-bar Row" autoComplete="off" {...register('nameEn')} />
        </Field>
        <Field label="Cómo se registra">
          <Controller control={control} name="type" render={({ field }) => <Segmented options={TYPE_OPTIONS} value={field.value} onChange={field.onChange} ariaLabel="Tipo de registro" />} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Categoría" htmlFor="ex-cat">
            <Select id="ex-cat" {...register('category')}>
              {EXERCISE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t.categories[c]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Patrón" htmlFor="ex-pattern">
            <Select id="ex-pattern" {...register('movementPattern')}>
              {MOVEMENT_PATTERNS.map((p) => (
                <option key={p} value={p}>
                  {t.patterns[p]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Músculos principales" error={errors.primaryMuscles?.message}>
          <Controller control={control} name="primaryMuscles" render={({ field }) => <ChipGroup options={muscleOptions} value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Músculos secundarios" error={errors.secondaryMuscles?.message} hint="Cuentan de forma parcial en el análisis de volumen.">
          <Controller control={control} name="secondaryMuscles" render={({ field }) => <ChipGroup options={muscleOptions} value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Equipamiento" error={errors.equipment?.message}>
          <Controller
            control={control}
            name="equipment"
            render={({ field }) => <ChipGroup options={EQUIPMENT.map((v) => ({ value: v, label: t.equipment[v] }))} value={field.value} onChange={field.onChange} />}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Dificultad" htmlFor="ex-diff">
            <Select id="ex-diff" {...register('difficulty')}>
              {(['beginner', 'intermediate', 'advanced'] as const).map((d) => (
                <option key={d} value={d}>
                  {t.difficulty[d]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Descanso (s)" error={errors.defaultRestSec?.message}>
            <Controller control={control} name="defaultRestSec" render={({ field }) => <NumberStepper label="descanso" value={field.value} onChange={field.onChange} step={15} max={900} />} />
          </Field>
        </div>
        <Field label="Instrucciones" htmlFor="ex-how" hint="Un paso por línea.">
          <TextArea id="ex-how" rows={4} {...register('instructionsText')} />
        </Field>
        <Field label="Consejos técnicos" htmlFor="ex-tips" hint="Uno por línea.">
          <TextArea id="ex-tips" rows={2} {...register('tipsText')} />
        </Field>
        <Field label="Errores comunes" htmlFor="ex-err" hint="Uno por línea.">
          <TextArea id="ex-err" rows={2} {...register('mistakesText')} />
        </Field>
      </form>
    </Sheet>
  );
}
