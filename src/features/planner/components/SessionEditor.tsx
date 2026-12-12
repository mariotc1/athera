import { plannedSummary } from '../planText';
import { useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, GripVertical, Plus, Trash2 } from 'lucide-react';
import { defaultPlannedExercise, estimateSessionMinutes, groupsFromExercises, inferSessionKind } from '@/domain/planning';
import { defaultPlanningProfile } from '@/domain/onboarding';
import { suggestSessionExercises } from '@/domain/planner/engine';
import { defaultSessionName } from '@/domain/sessionPresets';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import { TRAINING_GROUPS, type Exercise, type PlannedExercise, type SessionKind } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { createId } from '@/lib/id';
import { haptic } from '@/lib/haptics';
import { AtlasTip, AtlasTipAction, Button, ChipGroup, Field, NumberStepper, Segmented, Sheet, Switch, TextArea, TextInput } from '@/ui';
import { ExercisePicker } from '@/features/library/components/ExercisePicker';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { useExerciseMap, useExercises } from '@/features/library/hooks/useExercises';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import type { SessionDraft } from '@/services/scheduleService';

const KIND_OPTIONS = [
  { value: 'strength', label: 'Fuerza' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'core', label: 'Core' },
  { value: 'mobility', label: 'Movilidad' },
  { value: 'custom', label: 'Otra' },
] as const;

/** «pecho, hombros y tríceps». */
function listing(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}` : (items[0] ?? '');
}

/**
 * Editor de una sesión, ordenado por lo que importa: el nombre, los ejercicios y cuánto dura.
 * Tipo, grupos y notas se deducen o son opcionales y van en «Más detalles». Cada ejercicio se
 * ajusta (series, repeticiones, descanso, orden) en su propia hoja al tocarlo. Si la sesión aún
 * no tiene ejercicios, Atlas puede proponer unos para sus grupos.
 */
export function SessionEditor({
  initial,
  onSave,
  saving,
  submitLabel = 'Guardar sesión',
  header,
  initialAutoDuration = true,
}: {
  initial: SessionDraft;
  onSave: (draft: SessionDraft) => void;
  saving?: boolean;
  submitLabel?: string;
  header?: ReactNode;
  initialAutoDuration?: boolean;
}) {
  const exerciseMap = useExerciseMap();
  const library = useExercises();
  const prefs = usePreferences();
  const [draft, setDraft] = useState<SessionDraft>(initial);
  const [autoDuration, setAutoDuration] = useState(initialAutoDuration);
  const [picking, setPicking] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [details, setDetails] = useState(false);
  const [activityError, setActivityError] = useState(false);

  const estimate = useMemo(() => (exerciseMap ? estimateSessionMinutes(draft.exercises, exerciseMap) : 0), [draft.exercises, exerciseMap]);
  const auto = autoDuration && draft.exercises.length > 0;
  const duration = auto ? estimate : draft.estimatedMin;
  const fallbackName = defaultSessionName(draft.groups, draft.kind);
  const muscular = draft.groups.filter((g) => MUSCULAR_GROUPS.includes(g) || g === 'core');
  const canSuggest = !draft.exercises.length && muscular.length > 0 && !!library?.length;

  const setExercises = (exercises: PlannedExercise[]) => {
    setDraft((d) => {
      if (!exerciseMap) return { ...d, exercises };
      const inferred = groupsFromExercises(exercises, exerciseMap);
      const groups = [...new Set([...d.groups, ...inferred])];
      return { ...d, exercises, groups, kind: d.kind === 'custom' ? d.kind : inferSessionKind(groups) };
    });
  };

  const addExercises = (list: Exercise[]) => {
    setExercises([...draft.exercises, ...list.map((e) => defaultPlannedExercise(e, createId(), prefs?.experience))]);
    setPicking(false);
  };

  const suggest = () => {
    if (!library || !prefs) return;
    const profile = prefs.planningProfile ?? defaultPlanningProfile({ experience: prefs.experience, objectives: prefs.objectives });
    const usual = Object.values(profile.minutesPerDay);
    const minutes = usual.length ? Math.round(usual.reduce((a, b) => a + b, 0) / usual.length) : 45;
    const list = suggestSessionExercises(muscular, minutes, library, profile).map((pe) => ({ ...pe, key: createId() }));
    if (!list.length) return;
    haptic('success');
    setAutoDuration(true);
    setExercises(list);
  };

  const move = (index: number, delta: number) => {
    const next = [...draft.exercises];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    setExercises(next);
  };

  const submit = () => {
    if (draft.kind === 'custom' && !draft.customActivity?.trim() && draft.exercises.length === 0) {
      setDetails(true);
      setActivityError(true);
      return;
    }
    onSave({ ...draft, name: draft.name.trim() || fallbackName, estimatedMin: Math.max(0, Math.round(duration)), notes: draft.notes?.trim() || undefined });
  };

  const editingIndex = draft.exercises.findIndex((e) => e.key === editingKey);
  const editing = draft.exercises[editingIndex];
  const editingEx = editing ? exerciseMap?.get(editing.exerciseId) : undefined;
  const groupsLine = draft.groups.filter((g) => g !== 'full_body').map((g) => t.groups[g]).join(' · ');

  return (
    <div className="space-y-7 pb-28 lg:pb-6">
      {header}

      <div>
        <input
          id="session-name"
          aria-label="Nombre"
          value={draft.name}
          placeholder={fallbackName}
          maxLength={60}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          className="w-full border-b border-border bg-transparent pb-2 text-[1.75rem] leading-tight font-bold tracking-[-0.03em] text-text outline-none placeholder:text-text-3 focus:border-accent"
        />
        <p className="mt-2 text-caption text-text-2">
          {groupsLine || 'Los grupos se rellenan al añadir ejercicios'}
          {duration ? <span className="text-text-3"> · ≈ {Math.round(duration)} min</span> : null}
        </p>
      </div>

      <section aria-labelledby="exercises-title">
        <h2 id="exercises-title" className="mb-3 flex items-baseline gap-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">
          Ejercicios
          {draft.exercises.length ? <span className="tabular text-text-2">{draft.exercises.length}</span> : null}
        </h2>
        {draft.exercises.length === 0 ? (
          <div className="space-y-3">
            <button type="button" onClick={() => setPicking(true)} className="flex w-full items-center gap-3 rounded-[22px] border-2 border-dashed border-border px-4 py-5 text-left active:bg-surface-2">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Plus className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-text">Añadir ejercicios</span>
                <span className="block text-caption text-text-2">{draft.kind === 'cardio' || draft.kind === 'mobility' ? 'Opcional: basta con la duración.' : 'Búscalos por nombre o por músculo.'}</span>
              </span>
            </button>
            {canSuggest ? (
              <AtlasTip action={<AtlasTipAction onClick={suggest}>Proponer ejercicios</AtlasTipAction>}>
                ¿No sabes cuáles? Te propongo unos para {listing(muscular.map((g) => t.groups[g].toLowerCase()))}, con tu material y tu nivel.
              </AtlasTip>
            ) : null}
          </div>
        ) : (
          <>
            <Reorder.Group axis="y" values={draft.exercises} onReorder={setExercises} className="space-y-2">
              {draft.exercises.map((pe, i) => (
                <ExerciseItem key={pe.key} item={pe} index={i} exercise={exerciseMap?.get(pe.exerciseId)} onEdit={() => setEditingKey(pe.key)} />
              ))}
            </Reorder.Group>
            <button type="button" onClick={() => setPicking(true)} className="mt-2 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-[18px] border border-dashed border-border text-caption font-semibold text-text-2 active:bg-surface-2">
              <Plus className="size-4" aria-hidden /> Añadir ejercicio
            </button>
          </>
        )}
      </section>

      <section aria-label="Duración" className="rounded-[22px] border border-border bg-surface/70 px-4">
        {draft.exercises.length ? (
          <Switch
            checked={auto}
            onChange={(v) => {
              setAutoDuration(v);
              if (!v) setDraft({ ...draft, estimatedMin: duration || 45 });
            }}
            label="Duración automática"
            description={`Según series y descansos: ${estimate} min`}
          />
        ) : (
          <p className="pt-3.5 font-medium text-text">Duración</p>
        )}
        {!auto ? (
          <div className="pt-1 pb-4">
            <NumberStepper label="duración" suffix="min" value={draft.estimatedMin} step={5} min={0} max={300} onChange={(v) => setDraft({ ...draft, estimatedMin: v })} />
          </div>
        ) : null}
      </section>

      <section>
        <button type="button" onClick={() => setDetails(!details)} aria-expanded={details} className="flex min-h-11 w-full items-center gap-1.5 px-1 text-caption font-semibold text-text-2">
          Más detalles
          <span className="font-normal text-text-3">· tipo, grupos y notas</span>
          <ChevronDown className={cn('ml-auto size-4 transition-transform', details && 'rotate-180')} aria-hidden />
        </button>
        <AnimatePresence initial={false}>
          {details ? (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="space-y-5 pt-3">
                <Field label="Tipo">
                  <Segmented options={KIND_OPTIONS} value={draft.kind === 'mixed' ? 'strength' : draft.kind} onChange={(kind: SessionKind) => setDraft({ ...draft, kind })} size="sm" ariaLabel="Tipo de sesión" />
                </Field>
                {draft.kind === 'custom' ? (
                  <Field label="Actividad" htmlFor="session-activity" hint="Por ejemplo: pádel, escalada, clase de yoga." error={activityError && !draft.customActivity?.trim() ? 'Describe la actividad o añade ejercicios' : undefined}>
                    <TextInput id="session-activity" value={draft.customActivity ?? ''} onChange={(e) => setDraft({ ...draft, customActivity: e.target.value })} />
                  </Field>
                ) : null}
                <Field label="Grupos musculares" hint="Se completan solos al añadir ejercicios.">
                  <ChipGroup options={TRAINING_GROUPS.map((g) => ({ value: g, label: t.groups[g] }))} value={draft.groups} onChange={(groups) => setDraft({ ...draft, groups })} />
                </Field>
                <Field label="Notas" htmlFor="session-notes">
                  <TextArea id="session-notes" value={draft.notes ?? ''} placeholder="Opcional" onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
                </Field>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-elevated/90 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto max-w-2xl">
          <Button block size="lg" loading={saving} onClick={submit}>
            {submitLabel}
          </Button>
        </div>
      </div>

      <ExercisePicker open={picking} onClose={() => setPicking(false)} onConfirm={addExercises} initialGroup={draft.groups.find((g) => g !== 'full_body') ?? null} />

      <Sheet
        open={!!editing}
        onClose={() => setEditingKey(null)}
        title={editingEx?.nameEs ?? 'Ejercicio'}
        description={editing ? `${editingIndex + 1}.º de ${draft.exercises.length}` : undefined}
        footer={
          <Button block onClick={() => setEditingKey(null)}>
            Listo
          </Button>
        }
      >
        {editing ? (
          <div className="space-y-5">
            <PlannedExerciseForm value={editing} exercise={editingEx} onChange={(next) => setExercises(draft.exercises.map((x) => (x.key === next.key ? next : x)))} />
            <div className="grid grid-cols-3 gap-2">
              <Button variant="secondary" size="sm" icon={<ArrowUp className="size-4" />} disabled={editingIndex === 0} onClick={() => move(editingIndex, -1)}>
                Subir
              </Button>
              <Button variant="secondary" size="sm" icon={<ArrowDown className="size-4" />} disabled={editingIndex === draft.exercises.length - 1} onClick={() => move(editingIndex, 1)}>
                Bajar
              </Button>
              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 className="size-4" />}
                onClick={() => {
                  setEditingKey(null);
                  setExercises(draft.exercises.filter((x) => x.key !== editing.key));
                }}
              >
                Quitar
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}

/** Fila de un ejercicio: se arrastra por el asa y se ajusta tocándola (orden incluido, sin arrastrar). */
function ExerciseItem({ item, index, exercise, onEdit }: { item: PlannedExercise; index: number; exercise: Exercise | undefined; onEdit: () => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={item} dragListener={false} dragControls={controls} className="flex items-center gap-1 rounded-[18px] border border-border bg-surface py-1.5 pr-3 pl-1">
      <button
        type="button"
        aria-label="Arrastrar para reordenar"
        className="flex h-11 w-7 shrink-0 cursor-grab touch-none items-center justify-center text-text-3 active:cursor-grabbing"
        onPointerDown={(e) => controls.start(e)}
      >
        <GripVertical className="size-4.5" />
      </button>
      <button type="button" onClick={onEdit} aria-label={`Ajustar ${exercise?.nameEs ?? 'ejercicio'}`} className="flex min-w-0 flex-1 items-center gap-3 py-1 text-left">
        <span className="tabular w-4 shrink-0 text-center text-caption font-semibold text-text-3">{index + 1}</span>
        {exercise ? <ExerciseVisual exercise={exercise} size="sm" /> : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-text">{exercise?.nameEs ?? 'Ejercicio no disponible'}</span>
          <span className="tabular block truncate text-caption text-text-2">{plannedSummary(item, exercise)}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
      </button>
    </Reorder.Item>
  );
}

function PlannedExerciseForm({ value, exercise, onChange }: { value: PlannedExercise; exercise: Exercise | undefined; onChange: (v: PlannedExercise) => void }) {
  const isCardio = exercise?.type === 'cardio';
  const isDuration = exercise?.type === 'duration';
  return (
    <div className="space-y-4">
      {isCardio ? (
        <Field label="Duración (min)">
          <NumberStepper label="duración" value={value.durationMin ?? 20} step={5} min={5} max={300} onChange={(v) => onChange({ ...value, durationMin: v })} />
        </Field>
      ) : (
        <>
          <Field label="Series">
            <NumberStepper label="series" value={value.sets} min={1} max={12} onChange={(v) => onChange({ ...value, sets: v })} />
          </Field>
          {isDuration ? (
            <Field label="Segundos por serie">
              <NumberStepper label="segundos" value={Math.round((value.durationMin ?? 1) * 60)} step={5} min={5} max={600} onChange={(v) => onChange({ ...value, durationMin: v / 60 })} />
            </Field>
          ) : (
            <Field label="Repeticiones" hint="Un rango: cuando llegues arriba en todas las series, toca subir peso.">
              <div className="grid grid-cols-2 gap-3">
                <NumberStepper label="repeticiones mínimas" value={value.repsMin} min={1} max={100} onChange={(v) => onChange({ ...value, repsMin: v, repsMax: Math.max(v, value.repsMax) })} />
                <NumberStepper label="repeticiones máximas" value={value.repsMax} min={1} max={100} onChange={(v) => onChange({ ...value, repsMax: v, repsMin: Math.min(v, value.repsMin) })} />
              </div>
            </Field>
          )}
          <Field label="Descanso entre series (s)">
            <NumberStepper label="descanso" value={value.restSec} step={15} min={0} max={600} onChange={(v) => onChange({ ...value, restSec: v })} />
          </Field>
        </>
      )}
      <Field label="Nota" htmlFor={`pe-notes-${value.key}`}>
        <TextInput id={`pe-notes-${value.key}`} value={value.notes ?? ''} placeholder="Opcional. Ej.: agarre neutro" onChange={(e) => onChange({ ...value, notes: e.target.value || undefined })} />
      </Field>
    </div>
  );
}
