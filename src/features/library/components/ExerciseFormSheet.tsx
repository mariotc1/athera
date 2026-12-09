import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { customExerciseSchema, type CustomExerciseInput } from '@/domain/schemas';
import { GROUP_MUSCLES, MUSCLE_GROUP, MUSCULAR_GROUPS } from '@/domain/muscles';
import { EQUIPMENT, MUSCLE_IDS, type Equipment, type Exercise, type ExerciseCategory, type ExerciseType, type MuscleId, type TrainingGroup } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { exerciseService } from '@/services/exerciseService';
import { toast } from '@/stores/uiStore';
import { Button, Chip, NumberStepper, Segmented, Sheet, TextInput } from '@/ui';

const GROUPS: TrainingGroup[] = [...MUSCULAR_GROUPS, 'cardio', 'mobility'];

/** Categoría de la biblioteca que corresponde a cada grupo que elige el usuario. */
const CATEGORY_OF: Record<TrainingGroup, ExerciseCategory> = {
  chest: 'chest',
  back: 'back',
  shoulders: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'biceps',
  quads: 'legs',
  hamstrings: 'legs',
  glutes: 'glutes',
  calves: 'calves',
  core: 'core',
  cardio: 'cardio',
  mobility: 'mobility',
  full_body: 'legs',
};

const TYPE_OPTIONS = [
  { value: 'weight_reps', label: 'Peso' },
  { value: 'bodyweight_reps', label: 'Corporal' },
  { value: 'duration', label: 'Tiempo' },
  { value: 'cardio', label: 'Cardio' },
] as const;

interface Draft {
  name: string;
  group: TrainingGroup | null;
  primary: MuscleId[];
  secondary: MuscleId[];
  equipment: Equipment | null;
  type: ExerciseType;
  rest: number;
}

function fromExercise(e?: Exercise): Draft {
  if (!e) return { name: '', group: null, primary: [], secondary: [], equipment: null, type: 'weight_reps', rest: 90 };
  const group: TrainingGroup = e.category === 'cardio' ? 'cardio' : e.category === 'mobility' ? 'mobility' : e.primaryMuscles[0] ? MUSCLE_GROUP[e.primaryMuscles[0]] : 'chest';
  return { name: e.nameEs, group, primary: e.primaryMuscles, secondary: e.secondaryMuscles, equipment: e.equipment[0] ?? null, type: e.type, rest: e.defaultRestSec };
}

function Label({ children }: { children: string }) {
  return <h3 className="mb-2 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{children}</h3>;
}

/**
 * Crear o editar un ejercicio propio en cuatro decisiones: nombre, músculo, equipo y cómo se
 * registra. Secundarios y descanso quedan en «Más detalles». Al editar se conservan los campos que
 * ya no se piden (técnica, patrón, dificultad…).
 */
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
  // Se monta de nuevo en cada apertura (key) para partir siempre del estado correcto.
  return (
    <Sheet open={open} onClose={onClose} title={exercise ? 'Editar ejercicio' : 'Nuevo ejercicio'} full>
      {open ? <ExerciseForm key={exercise?.id ?? 'new'} exercise={exercise} onClose={onClose} onSaved={onSaved} /> : null}
    </Sheet>
  );
}

function ExerciseForm({ exercise, onClose, onSaved }: { exercise?: Exercise; onClose: () => void; onSaved?: (exercise: Exercise) => void }) {
  const [d, setD] = useState<Draft>(() => fromExercise(exercise));
  const [more, setMore] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const muscular = d.group !== null && d.group !== 'cardio' && d.group !== 'mobility';
  const groupMuscles = d.group && muscular ? GROUP_MUSCLES[d.group] : [];

  const chooseGroup = (g: TrainingGroup) => {
    const type: ExerciseType = g === 'cardio' ? 'cardio' : d.type === 'cardio' ? 'weight_reps' : d.type;
    setD({ ...d, group: g, primary: g === 'cardio' || g === 'mobility' ? [] : GROUP_MUSCLES[g].slice(0, 1), secondary: d.secondary.filter((m) => !GROUP_MUSCLES[g].includes(m)), type });
  };
  const chooseEquipment = (eq: Equipment) => {
    const type: ExerciseType = d.type === 'cardio' ? 'cardio' : eq === 'bodyweight' ? 'bodyweight_reps' : d.type === 'bodyweight_reps' ? 'weight_reps' : d.type;
    setD({ ...d, equipment: d.equipment === eq ? null : eq, type });
  };
  const toggle = (list: MuscleId[], m: MuscleId) => (list.includes(m) ? list.filter((x) => x !== m) : [...list, m]);

  const save = async () => {
    const input: CustomExerciseInput = {
      nameEs: d.name,
      nameEn: exercise?.nameEn ?? '',
      category: d.group ? CATEGORY_OF[d.group] : 'chest',
      type: d.type,
      primaryMuscles: d.primary,
      secondaryMuscles: d.secondary.filter((m) => !d.primary.includes(m)),
      equipment: d.equipment ? [d.equipment] : [],
      movementPattern: exercise?.movementPattern ?? (d.group === 'cardio' ? 'locomotion' : d.group === 'mobility' ? 'mobility' : d.group === 'core' ? 'core_stability' : 'isolation'),
      difficulty: exercise?.difficulty ?? 'intermediate',
      defaultRestSec: d.rest,
      instructions: exercise?.instructions ?? [],
      tips: exercise?.tips ?? [],
      commonMistakes: exercise?.commonMistakes ?? [],
    };
    const next: Record<string, string> = {};
    if (!d.group) next.group = 'Elige qué músculo trabaja';
    const parsed = customExerciseSchema.safeParse(input);
    if (!parsed.success) for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
    setErrors(next);
    if (Object.keys(next).length) return;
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
  };

  return (
    <div className="space-y-6 pb-2">
      <section>
        <Label>Nombre</Label>
        <TextInput aria-label="Nombre" placeholder="Ej. Remo en T" autoComplete="off" value={d.name} invalid={!!errors.nameEs} onChange={(e) => setD({ ...d, name: e.target.value })} maxLength={80} />
        {errors.nameEs ? <p className="mt-1.5 text-caption text-danger">{errors.nameEs}</p> : null}
      </section>

      <section>
        <Label>¿Qué trabaja?</Label>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Grupo muscular">
          {GROUPS.map((g) => (
            <Chip key={g} selected={d.group === g} onClick={() => chooseGroup(g)}>
              {t.groups[g]}
            </Chip>
          ))}
        </div>
        {errors.group || errors.primaryMuscles ? <p className="mt-1.5 text-caption text-danger">{errors.group ?? errors.primaryMuscles}</p> : null}
        {groupMuscles.length > 1 ? (
          <div className="mt-3 rounded-[18px] bg-surface-2/70 p-3">
            <p className="mb-2 text-caption text-text-2">Músculo principal</p>
            <div className="flex flex-wrap gap-2">
              {groupMuscles.map((m) => (
                <Chip key={m} selected={d.primary.includes(m)} onClick={() => setD({ ...d, primary: toggle(d.primary, m) })} showCheck>
                  {t.muscles[m]}
                </Chip>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section>
        <Label>Equipo</Label>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Equipamiento">
          {EQUIPMENT.map((eq) => (
            <Chip key={eq} selected={d.equipment === eq} onClick={() => chooseEquipment(eq)}>
              {t.equipment[eq]}
            </Chip>
          ))}
        </div>
        {errors.equipment ? <p className="mt-1.5 text-caption text-danger">{errors.equipment}</p> : null}
      </section>

      <section>
        <Label>Cómo lo apuntas</Label>
        <Segmented options={TYPE_OPTIONS} value={d.type} onChange={(type) => setD({ ...d, type })} ariaLabel="Tipo de registro" />
      </section>

      <section>
        <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="flex min-h-10 items-center gap-1 text-caption font-semibold text-text-2">
          Más detalles <ChevronDown className={cn('size-3.5 transition-transform', more && 'rotate-180')} aria-hidden />
        </button>
        {more ? (
          <div className="mt-3 space-y-5">
            <div>
              <Label>Músculos secundarios</Label>
              <p className="-mt-1 mb-2 text-caption text-text-3">Cuentan una parte en tu volumen y tu recuperación.</p>
              <div className="flex flex-wrap gap-2">
                {MUSCLE_IDS.filter((m) => !d.primary.includes(m)).map((m) => (
                  <Chip key={m} selected={d.secondary.includes(m)} onClick={() => setD({ ...d, secondary: toggle(d.secondary, m) })}>
                    {t.muscles[m]}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <Label>Descanso entre series</Label>
              <NumberStepper label="descanso" value={d.rest} onChange={(rest) => setD({ ...d, rest })} step={15} max={900} suffix="s" />
            </div>
          </div>
        ) : null}
      </section>

      <Button block size="lg" loading={saving} onClick={() => void save()}>
        {exercise ? 'Guardar cambios' : 'Crear ejercicio'}
      </Button>
    </div>
  );
}
