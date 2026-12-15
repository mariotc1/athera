import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowUp, CheckCircle2, ChevronDown, Copy, History, Info, MoreHorizontal, Plus, Timer, Trash2 } from 'lucide-react';
import { TARGET_HINT, type NextTarget } from '@/domain/nextTargets';
import { suggestSetValues } from '@/domain/setSuggestion';
import { describeSet } from '@/domain/workoutMetrics';
import type { ExerciseSet, WeightUnit, WorkoutExercise } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDateKey, formatWeight } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { unlockAudio } from '@/lib/sound';
import { restTimerService } from '@/services/restTimerService';
import { workoutService } from '@/services/workoutService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Button, Field, IconButton, ListRow, NumberStepper, Sheet, TextArea } from '@/ui';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { TechniqueSheet } from '@/features/library/components/ExerciseTechnique';
import { useExercise } from '@/features/library/hooks/useExercises';
import { usePreviousPerformance } from '../hooks/useWorkout';
import { SetRow } from './SetRow';
import { SetDetailSheet } from './SetDetailSheet';
import { CardioPanel } from './CardioPanel';

export function ExerciseBlock({
  we,
  sets,
  expanded,
  onToggleExpand,
  unit,
  index,
  count,
  onNext,
  autoRest = true,
  target,
}: {
  we: WorkoutExercise;
  sets: ExerciseSet[];
  expanded: boolean;
  onToggleExpand: () => void;
  unit: WeightUnit;
  index: number;
  count: number;
  onNext: () => void;
  /** Arranca el descanso al completar una serie (no tiene sentido al registrar a posteriori). */
  autoRest?: boolean;
  /** Objetivo de hoy según la doble progresión (el mismo que propone el coach). */
  target?: NextTarget;
}) {
  const prev = usePreviousPerformance(we.exerciseId, we.workoutId);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const libraryExercise = useExercise(we.exerciseId);
  const isCardio = we.snapshot.type === 'cardio';
  const done = isCardio ? (we.cardio?.durationSec ?? 0) > 0 : sets.length > 0 && sets.every((s) => s.completed);
  const completedCount = sets.filter((s) => s.completed).length;
  const fmt = (kg: number) => formatWeight(kg, unit);

  let workingIndex = 0;
  const numbered = sets.map((s) => ({ s, n: s.type === 'warmup' ? 0 : ++workingIndex }));

  const toggle = async (set: ExerciseSet) => {
    unlockAudio();
    const completing = !set.completed;
    await workoutService.setCompleted(set.id, completing);
    if (!completing) return;
    haptic('success');
    const remaining = sets.filter((s) => !s.completed && s.id !== set.id);
    if (autoRest && we.restSec > 0 && (remaining.length > 0 || index < count - 1)) {
      await restTimerService.start(we.workoutId, we.id, we.restSec);
    }
    if (remaining.length === 0) onNext();
  };

  const remove = async () => {
    setMenuOpen(false);
    const ok = await confirmAction({
      title: `¿Quitar ${we.snapshot.nameEs}?`,
      description: completedCount ? `Se eliminarán también ${completedCount} series registradas.` : undefined,
      confirmLabel: 'Quitar',
      destructive: true,
    });
    if (ok) await workoutService.removeExercise(we.id);
  };

  const prevSummary = prev?.sets.length ? prev.sets.map((s) => (s.type === 'warmup' ? `C ${describeSet(s, we.snapshot, fmt)}` : describeSet(s, we.snapshot, fmt))).join(' · ') : null;
  const repsRange = we.plannedRepsMin && we.plannedRepsMax ? (we.plannedRepsMin === we.plannedRepsMax ? String(we.plannedRepsMin) : `${we.plannedRepsMin}–${we.plannedRepsMax}`) : null;
  const plan = we.plannedSets && !isCardio ? `Plan: ${we.plannedSets} × ${repsRange ?? '—'}` : null;
  const todayGoal = target ? (target.next.weightKg !== null ? `${fmt(target.next.weightKg)} × ${target.next.reps}` : `${target.next.reps} reps`) : null;

  return (
    <section
      id={`we-${we.id}`}
      className={cn(
        'scroll-mt-32 rounded-[24px] border transition-[border-color,box-shadow,background-color]',
        expanded ? 'border-accent/35 bg-surface shadow-raised ring-1 ring-accent/10' : 'border-border bg-surface/70',
      )}
    >
      <div className="flex items-center gap-3 p-3.5 pb-3">
        <button type="button" onClick={onToggleExpand} aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <div className="relative">
            <ExerciseVisual exercise={we.snapshot} />
            {done ? <CheckCircle2 className="absolute -right-1.5 -bottom-1.5 size-5 rounded-full bg-surface fill-success text-surface" aria-label="Completado" /> : null}
          </div>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-headline font-semibold text-text">{we.snapshot.nameEs}</span>
            <span className="block truncate text-caption text-text-2">
              {isCardio ? (we.snapshot.cardioActivity ? t.cardio[we.snapshot.cardioActivity] : 'Cardio') : `${completedCount}/${sets.length} series`}
              {we.restSec && !isCardio ? ` · ${we.restSec} s descanso` : ''}
            </span>
          </span>
          <ChevronDown className={cn('size-5 shrink-0 text-text-3 transition-transform', expanded && 'rotate-180')} aria-hidden />
        </button>
        <IconButton label={`Opciones de ${we.snapshot.nameEs}`} size="sm" onClick={() => setMenuOpen(true)}>
          <MoreHorizontal className="size-5" />
        </IconButton>
      </div>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
            <div className="space-y-3 px-2.5 pb-3">
              {prevSummary || plan || todayGoal ? (
                <div className="mx-1 flex items-start gap-2 rounded-2xl bg-surface-2/80 px-3 py-2.5 ring-1 ring-border/50">
                  <History className="mt-0.5 size-4 shrink-0 text-text-3" aria-hidden />
                  <div className="min-w-0 flex-1 text-caption">
                    {prevSummary ? (
                      <p className="text-text-2">
                        <span className="font-semibold text-text">Última vez</span> <span className="text-text-3">({formatDateKey(prev!.date, 'd MMM')})</span> · <span className="tabular">{prevSummary}</span>
                      </p>
                    ) : null}
                    {todayGoal ? (
                      <p className="mt-1 font-semibold text-accent">
                        Hoy: <span className="tabular">{todayGoal}</span>
                        <span className="font-normal text-text-3"> · {TARGET_HINT[target!.reason]}</span>
                      </p>
                    ) : null}
                    {plan ? <p className={cn('text-text-3', (prevSummary || todayGoal) && 'mt-0.5')}>{plan}</p> : null}
                  </div>
                  {prevSummary ? (
                    <button
                      type="button"
                      className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-caption font-semibold text-accent hover:bg-accent-soft active:bg-accent-soft"
                      onClick={async () => {
                        const n = await workoutService.copyPrevious(we.id);
                        if (n) toast.success('Series de la última vez copiadas');
                      }}
                    >
                      <Copy className="size-3.5" /> Copiar
                    </button>
                  ) : null}
                </div>
              ) : null}

              {we.notes ? <p className="mx-1 rounded-xl border border-dashed border-border px-3 py-2 text-caption text-text-2">{we.notes}</p> : null}

              {isCardio ? (
                <div className="px-1">
                  <CardioPanel we={we} onChange={(cardio) => void workoutService.updateExercise(we.id, { cardio })} />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_56px_44px] gap-1.5 px-1.5 text-center text-micro font-semibold tracking-wide text-text-3 uppercase">
                    <span>Serie</span>
                    {we.snapshot.type === 'duration' ? <span className="col-span-2">Segundos</span> : (
                      <>
                        <span>{we.snapshot.type === 'bodyweight_reps' ? `+${unit}` : unit}</span>
                        <span>Reps</span>
                      </>
                    )}
                    <span>RIR</span>
                    <span aria-hidden />
                  </div>
                  <div className="space-y-1">
                    {numbered.map(({ s, n }) => (
                      <SetRow
                        key={s.id}
                        set={s}
                        index={n}
                        type={we.snapshot.type}
                        unit={unit}
                        suggestion={suggestSetValues(s, sets, prev?.sets)}
                        repsHint={repsRange ?? undefined}
                        onChange={(changes) => void workoutService.updateSet(s.id, changes)}
                        onToggle={() => void toggle(s)}
                        onOpenDetail={() => setDetailId(s.id)}
                      />
                    ))}
                  </div>
                  <Button variant="subtle" size="sm" block icon={<Plus className="size-4" />} onClick={() => void workoutService.addSet(we.id)}>
                    Añadir serie
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <SetDetailSheet
        set={sets.find((s) => s.id === detailId) ?? null}
        onClose={() => setDetailId(null)}
        onChange={(changes) => detailId && void workoutService.updateSet(detailId, changes)}
        onDelete={() => {
          if (detailId) void workoutService.deleteSet(detailId);
          setDetailId(null);
        }}
      />

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title={we.snapshot.nameEs}>
        <div className="space-y-5">
          {!isCardio ? (
            <Field label="Descanso entre series (s)">
              <NumberStepper label="descanso" value={we.restSec} step={15} min={0} max={600} onChange={(v) => void workoutService.updateExercise(we.id, { restSec: v })} />
            </Field>
          ) : null}
          <Field label="Notas del ejercicio" htmlFor={`notes-${we.id}`}>
            <TextArea id={`notes-${we.id}`} rows={2} defaultValue={we.notes ?? ''} onBlur={(e) => void workoutService.updateExercise(we.id, { notes: e.target.value.trim() || undefined })} placeholder="Ej. ajuste de máquina en posición 4" />
          </Field>
          <div className="-mx-5 divide-y divide-border border-y border-border">
            <ListRow icon={<ArrowUp className="size-4" />} title="Subir" onClick={() => void workoutService.moveExercise(we.workoutId, we.id, -1)} chevron={false} className={index === 0 ? 'pointer-events-none opacity-40' : ''} />
            <ListRow icon={<ArrowDown className="size-4" />} title="Bajar" onClick={() => void workoutService.moveExercise(we.workoutId, we.id, 1)} chevron={false} className={index === count - 1 ? 'pointer-events-none opacity-40' : ''} />
            {!isCardio && we.restSec > 0 ? (
              <ListRow icon={<Timer className="size-4" />} title={`Iniciar descanso (${we.restSec} s)`} chevron={false} onClick={() => { setMenuOpen(false); void restTimerService.start(we.workoutId, we.id, we.restSec); }} />
            ) : null}
            {/* La técnica se ve aquí mismo: salir del entreno para leerla rompe el ritmo. */}
            <ListRow icon={<Info className="size-4" />} title="Ver técnica" chevron={false} onClick={() => { setMenuOpen(false); setTechOpen(true); }} />
            <ListRow icon={<Trash2 className="size-4 text-danger" />} title={<span className="text-danger">Quitar ejercicio</span>} chevron={false} onClick={() => void remove()} />
          </div>
        </div>
      </Sheet>
      <TechniqueSheet exercise={techOpen ? (libraryExercise ?? null) : null} onClose={() => setTechOpen(false)} />
    </section>
  );
}
