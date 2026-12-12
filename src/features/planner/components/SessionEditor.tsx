import { plannedSummary } from '../planText';
import { useMemo, useState, type ReactNode } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import { ArrowDown, ArrowUp, ChevronRight, GripVertical, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { defaultPlannedExercise, estimateSessionMinutes, groupsFromExercises, inferSessionKind } from '@/domain/planning';
import { defaultPlanningProfile } from '@/domain/onboarding';
import { suggestSessionExercises } from '@/domain/planner/engine';
import { defaultSessionName } from '@/domain/sessionPresets';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import { TRAINING_GROUPS, type Exercise, type PlannedExercise, type SessionKind } from '@/domain/types';
import { t } from '@/i18n/es';
import { createId } from '@/lib/id';
import { haptic } from '@/lib/haptics';
import { AtlasTip, AtlasTipAction, Button, ChipGroup, Field, NumberStepper, Segmented, Sheet, TextInput } from '@/ui';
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
 * Editor de una sesión, todo a la vista y compacto: nombre, tipo, grupos, ejercicios, duración y
 * nota. Los grupos se rellenan solos al añadir ejercicios (y se ajustan en una hoja); la duración
 * la calcula Atlas y cabe en una línea, con − / + por si quieres fijarla a mano. Cada ejercicio
 * se ajusta (series, repeticiones, descanso, orden) en su hoja al tocarlo. Si la sesión aún no
 * tiene ejercicios, Atlas puede proponer unos para sus grupos.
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
  const [groupsOpen, setGroupsOpen] = useState(false);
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
      setActivityError(true);
      document.getElementById('session-activity')?.focus();
      return;
    }
    onSave({ ...draft, name: draft.name.trim() || fallbackName, estimatedMin: Math.max(0, Math.round(duration)), notes: draft.notes?.trim() || undefined });
  };

  const editingIndex = draft.exercises.findIndex((e) => e.key === editingKey);
  const editing = draft.exercises[editingIndex];
  const editingEx = editing ? exerciseMap?.get(editing.exerciseId) : undefined;
  const groupsLine = draft.groups.filter((g) => g !== 'full_body').map((g) => t.groups[g]).join(' · ');

  return (
    <div className="space-y-6 pb-28 lg:pb-6">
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
      </div>

      <div className="space-y-3">
        <Segmented options={KIND_OPTIONS} value={draft.kind === 'mixed' ? 'strength' : draft.kind} onChange={(kind: SessionKind) => setDraft({ ...draft, kind })} size="sm" ariaLabel="Tipo de sesión" />
        {draft.kind === 'custom' ? (
          <Field htmlFor="session-activity" error={activityError && !draft.customActivity?.trim() ? 'Describe la actividad o añade ejercicios' : undefined}>
            <TextInput id="session-activity" aria-label="Actividad" placeholder="Actividad: pádel, escalada, yoga…" value={draft.customActivity ?? ''} onChange={(e) => setDraft({ ...draft, customActivity: e.target.value })} />
          </Field>
        ) : null}
        <button
          type="button"
          onClick={() => setGroupsOpen(true)}
          aria-label={`Grupos musculares: ${groupsLine || 'ninguno'}. Cambiar`}
          className="flex min-h-11 w-full items-center gap-2 rounded-[16px] border border-border bg-surface/70 px-3.5 text-left active:bg-surface-2"
        >
          <span className="min-w-0 flex-1 truncate text-caption">
            {groupsLine ? <span className="text-text">{groupsLine}</span> : <span className="text-text-3">Elige qué músculos trabaja</span>}
          </span>
          <Pencil className="size-4 shrink-0 text-text-3" aria-hidden />
        </button>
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
            {!muscular.length && (draft.kind === 'strength' || draft.kind === 'mixed' || draft.kind === 'core') ? (
              <AtlasTip action={<AtlasTipAction onClick={() => setGroupsOpen(true)}>Elegir músculos</AtlasTipAction>}>
                ¿Qué músculos quieres trabajar? Dímelo y te propongo los ejercicios.
              </AtlasTip>
            ) : null}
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

      <div className="space-y-2">
        {/* La duración en una línea: la calcula Atlas; − / + la fijan a mano. */}
        <div className="flex min-h-14 items-center gap-3 rounded-[16px] border border-border bg-surface/70 pr-1.5 pl-3.5">
          <span className="min-w-0 flex-1">
            <span className="block text-caption font-semibold text-text">Duración</span>
            {draft.exercises.length ? (
              auto ? (
                <span className="block text-micro text-text-3">Calculada con series y descansos</span>
              ) : (
                <button type="button" onClick={() => setAutoDuration(true)} className="block text-micro font-semibold text-accent">
                  A mano · volver a calcular ({estimate} min)
                </button>
              )
            ) : (
              <span className="block text-micro text-text-3">Sin ejercicios: indícala tú</span>
            )}
          </span>
          <button
            type="button"
            aria-label="Reducir duración"
            disabled={duration <= 5}
            onClick={() => {
              setAutoDuration(false);
              setDraft({ ...draft, estimatedMin: Math.max(5, Math.round(duration) - 5) });
            }}
            className="flex size-10 items-center justify-center rounded-full text-text-2 active:bg-surface-2 disabled:opacity-30"
          >
            <Minus className="size-4" />
          </button>
          <span className="tabular w-16 text-center font-semibold text-text">
            {auto ? '≈ ' : ''}
            {Math.round(duration)} min
          </span>
          <button
            type="button"
            aria-label="Aumentar duración"
            onClick={() => {
              setAutoDuration(false);
              setDraft({ ...draft, estimatedMin: Math.min(300, Math.round(duration) + 5) });
            }}
            className="flex size-10 items-center justify-center rounded-full text-text-2 active:bg-surface-2"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <TextInput id="session-notes" aria-label="Nota" value={draft.notes ?? ''} placeholder="Nota (opcional)" onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-elevated/90 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto max-w-2xl">
          <Button block size="lg" loading={saving} onClick={submit}>
            {submitLabel}
          </Button>
        </div>
      </div>

      <Sheet
        open={groupsOpen}
        onClose={() => setGroupsOpen(false)}
        title="¿Qué músculos trabaja?"
        description="Se marcan solos al añadir ejercicios. Con ellos, Atlas puede proponerte ejercicios."
        footer={
          <Button block onClick={() => setGroupsOpen(false)}>
            Listo
          </Button>
        }
      >
        <ChipGroup options={TRAINING_GROUPS.map((g) => ({ value: g, label: t.groups[g] }))} value={draft.groups} onChange={(groups) => setDraft({ ...draft, groups })} />
      </Sheet>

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
