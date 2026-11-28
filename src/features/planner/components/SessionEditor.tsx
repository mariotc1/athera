import { plannedSummary } from '../planText';
import { useMemo, useState, type ReactNode } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import { defaultPlannedExercise, estimateSessionMinutes, groupsFromExercises, inferSessionKind } from '@/domain/planning';
import { TRAINING_GROUPS, type Exercise, type PlannedExercise, type SessionKind } from '@/domain/types';
import { t } from '@/i18n/es';
import { createId } from '@/lib/id';
import { Button, ChipGroup, Field, IconButton, NumberStepper, SectionTitle, Segmented, Sheet, Switch, TextArea, TextInput } from '@/ui';
import { ExercisePicker } from '@/features/library/components/ExercisePicker';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import type { SessionDraft } from '@/services/scheduleService';

const KIND_OPTIONS = [
  { value: 'strength', label: 'Fuerza' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'core', label: 'Core' },
  { value: 'mobility', label: 'Movilidad' },
  { value: 'custom', label: 'Otra' },
] as const;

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
  const prefs = usePreferences();
  const [draft, setDraft] = useState<SessionDraft>(initial);
  const [autoDuration, setAutoDuration] = useState(initialAutoDuration);
  const [picking, setPicking] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>();

  const estimate = useMemo(() => (exerciseMap ? estimateSessionMinutes(draft.exercises, exerciseMap) : 0), [draft.exercises, exerciseMap]);
  const duration = autoDuration && draft.exercises.length ? estimate : draft.estimatedMin;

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

  const move = (index: number, delta: number) => {
    const next = [...draft.exercises];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    setExercises(next);
  };

  const submit = () => {
    if (draft.name.trim().length < 2) {
      setNameError('Ponle un nombre a la sesión (mínimo 2 caracteres)');
      document.getElementById('session-name')?.focus();
      return;
    }
    if (draft.kind === 'custom' && !draft.customActivity?.trim() && draft.exercises.length === 0) {
      setNameError(undefined);
      return;
    }
    onSave({ ...draft, name: draft.name.trim(), estimatedMin: Math.max(0, Math.round(duration)), notes: draft.notes?.trim() || undefined });
  };

  const editing = draft.exercises.find((e) => e.key === editingKey);
  const editingEx = editing ? exerciseMap?.get(editing.exerciseId) : undefined;

  return (
    <div className="space-y-6 pb-28 lg:pb-6">
      {header}
      <Field label="Nombre" htmlFor="session-name" error={nameError}>
        <TextInput
          id="session-name"
          value={draft.name}
          invalid={!!nameError}
          placeholder="Ej. Empuje, Pierna, Carrera suave"
          onChange={(e) => {
            setNameError(undefined);
            setDraft({ ...draft, name: e.target.value });
          }}
        />
      </Field>

      <Field label="Tipo">
        <Segmented options={KIND_OPTIONS} value={draft.kind === 'mixed' ? 'strength' : draft.kind} onChange={(kind: SessionKind) => setDraft({ ...draft, kind })} size="sm" ariaLabel="Tipo de sesión" />
      </Field>

      {draft.kind === 'custom' ? (
        <Field label="Actividad" htmlFor="session-activity" hint="Por ejemplo: pádel, escalada, clase de yoga." error={!draft.customActivity?.trim() && draft.exercises.length === 0 ? 'Describe la actividad o añade ejercicios' : undefined}>
          <TextInput id="session-activity" value={draft.customActivity ?? ''} onChange={(e) => setDraft({ ...draft, customActivity: e.target.value })} />
        </Field>
      ) : null}

      <Field label="Grupos musculares" hint="Se completan automáticamente al añadir ejercicios.">
        <ChipGroup options={TRAINING_GROUPS.map((g) => ({ value: g, label: t.groups[g] }))} value={draft.groups} onChange={(groups) => setDraft({ ...draft, groups })} />
      </Field>

      <section>
        <SectionTitle
          action={
            draft.exercises.length ? (
              <Button size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={() => setPicking(true)}>
                Añadir
              </Button>
            ) : null
          }
        >
          Ejercicios
        </SectionTitle>
        {draft.exercises.length === 0 ? (
          <button type="button" onClick={() => setPicking(true)} className="flex w-full flex-col items-center gap-2 rounded-[22px] border-2 border-dashed border-border px-4 py-8 text-center active:bg-surface-2">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Plus className="size-5" />
            </span>
            <span className="font-semibold text-text">Añadir ejercicios</span>
            <span className="text-caption text-text-2">Opcional: puedes planificar solo los grupos musculares.</span>
          </button>
        ) : (
          <Reorder.Group axis="y" values={draft.exercises} onReorder={setExercises} className="space-y-2">
            {draft.exercises.map((pe, i) => (
              <ExerciseItem
                key={pe.key}
                item={pe}
                exercise={exerciseMap?.get(pe.exerciseId)}
                index={i}
                count={draft.exercises.length}
                onEdit={() => setEditingKey(pe.key)}
                onMove={(d) => move(i, d)}
                onRemove={() => setExercises(draft.exercises.filter((x) => x.key !== pe.key))}
              />
            ))}
          </Reorder.Group>
        )}
      </section>

      <section className="space-y-3">
        <SectionTitle>Duración</SectionTitle>
        <div className="rounded-[22px] border border-border bg-surface px-4">
          <Switch
            checked={autoDuration && draft.exercises.length > 0}
            onChange={(v) => {
              setAutoDuration(v);
              if (!v) setDraft({ ...draft, estimatedMin: duration || 45 });
            }}
            label="Calcular automáticamente"
            description={draft.exercises.length ? `Estimación según series y descansos: ${estimate} min` : 'Añade ejercicios para estimarla'}
          />
          {!(autoDuration && draft.exercises.length > 0) ? (
            <div className="pb-4">
              <NumberStepper label="duración" suffix="min" value={draft.estimatedMin} step={5} min={0} max={300} onChange={(v) => setDraft({ ...draft, estimatedMin: v })} />
            </div>
          ) : null}
        </div>
      </section>

      <Field label="Notas" htmlFor="session-notes">
        <TextArea id="session-notes" value={draft.notes ?? ''} placeholder="Opcional" onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
      </Field>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-elevated/90 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto max-w-2xl">
          <Button block size="lg" loading={saving} onClick={submit}>
            {submitLabel}
          </Button>
        </div>
      </div>

      <ExercisePicker open={picking} onClose={() => setPicking(false)} onConfirm={addExercises} initialGroup={draft.groups.find((g) => g !== 'full_body') ?? null} />

      <Sheet open={!!editing} onClose={() => setEditingKey(null)} title={editingEx?.nameEs ?? 'Ejercicio'} footer={<Button block onClick={() => setEditingKey(null)}>Listo</Button>}>
        {editing ? (
          <PlannedExerciseForm
            value={editing}
            exercise={editingEx}
            onChange={(next) => setExercises(draft.exercises.map((x) => (x.key === next.key ? next : x)))}
          />
        ) : null}
      </Sheet>
    </div>
  );
}

function ExerciseItem({
  item,
  exercise,
  index,
  count,
  onEdit,
  onMove,
  onRemove,
}: {
  item: PlannedExercise;
  exercise: Exercise | undefined;
  index: number;
  count: number;
  onEdit: () => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={item} dragListener={false} dragControls={controls} className="flex items-center gap-1 rounded-[18px] border border-border bg-surface py-2 pr-1.5 pl-1">
      <button
        type="button"
        aria-label="Arrastrar para reordenar"
        className="flex h-11 w-7 shrink-0 cursor-grab touch-none items-center justify-center text-text-3 active:cursor-grabbing"
        onPointerDown={(e) => controls.start(e)}
      >
        <GripVertical className="size-4.5" />
      </button>
      <button type="button" onClick={onEdit} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        {exercise ? <ExerciseVisual exercise={exercise} size="sm" /> : null}
        <span className="min-w-0">
          <span className="block truncate font-semibold text-text">{exercise?.nameEs ?? 'Ejercicio no disponible'}</span>
          <span className="tabular block truncate text-caption text-text-2">{plannedSummary(item, exercise)}</span>
        </span>
      </button>
      <div className="flex shrink-0 items-center">
        <IconButton label="Subir" size="sm" disabled={index === 0} onClick={() => onMove(-1)}>
          <ArrowUp className="size-4" />
        </IconButton>
        <IconButton label="Bajar" size="sm" disabled={index === count - 1} onClick={() => onMove(1)}>
          <ArrowDown className="size-4" />
        </IconButton>
        <IconButton label="Quitar ejercicio" size="sm" variant="danger" onClick={onRemove}>
          <Trash2 className="size-4" />
        </IconButton>
      </div>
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
            <div className="grid grid-cols-2 gap-3">
              <Field label="Reps mín.">
                <NumberStepper label="repeticiones mínimas" value={value.repsMin} min={1} max={100} onChange={(v) => onChange({ ...value, repsMin: v, repsMax: Math.max(v, value.repsMax) })} />
              </Field>
              <Field label="Reps máx.">
                <NumberStepper label="repeticiones máximas" value={value.repsMax} min={1} max={100} onChange={(v) => onChange({ ...value, repsMax: v, repsMin: Math.min(v, value.repsMin) })} />
              </Field>
            </div>
          )}
          <Field label="Descanso (s)">
            <NumberStepper label="descanso" value={value.restSec} step={15} min={0} max={600} onChange={(v) => onChange({ ...value, restSec: v })} />
          </Field>
        </>
      )}
      <Field label="Notas" htmlFor={`pe-notes-${value.key}`}>
        <TextInput id={`pe-notes-${value.key}`} value={value.notes ?? ''} placeholder="Ej. agarre neutro, tempo 3-1-1" onChange={(e) => onChange({ ...value, notes: e.target.value || undefined })} />
      </Field>
    </div>
  );
}
