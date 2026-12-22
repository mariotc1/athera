import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpDown, BookOpen, Repeat, CheckCircle2, ChevronDown, Copy, History, MoreHorizontal, Plus, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { APP_STATE_KEYS, appStateRepository } from '@/db/repositories';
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
import { Button, IconButton, InlineStepper, Sheet, TextInput } from '@/ui';
import { MascotBubble } from '@/ui/Mascot';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { TechniqueSheet } from '@/features/library/components/ExerciseTechnique';
import { useExercise } from '@/features/library/hooks/useExercises';
import { usePreviousPerformance } from '../hooks/useWorkout';
import { ReplaceExerciseSheet } from './ReplaceExerciseSheet';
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
  onReorder,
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
  /** Abre «Ordenar ejercicios» (arrastrar con el dedo). */
  onReorder: () => void;
}) {
  const tickHintSeen = useLiveQuery(async () => (await appStateRepository.get<boolean>(APP_STATE_KEYS.tickHintSeen)) ?? false, []);
  const prev = usePreviousPerformance(we.exerciseId, we.workoutId);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const [replaceOpen, setReplaceOpen] = useState(false);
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
    if (!tickHintSeen) void appStateRepository.set(APP_STATE_KEYS.tickHintSeen, true);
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
            <ExerciseVisual exercise={libraryExercise ?? we.snapshot} />
            {done ? <CheckCircle2 className="absolute -right-1.5 -bottom-1.5 size-5 rounded-full bg-surface fill-success text-surface" aria-label="Completado" /> : null}
          </div>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-headline leading-snug font-semibold text-text">{we.snapshot.nameEs}</span>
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
                  {tickHintSeen === false && completedCount === 0 ? (
                    <MascotBubble mood="happy" className="mx-1">
                      Escribe peso y repeticiones y toca <span className="font-bold text-accent">✓</span> para guardar la serie. Desliza a la izquierda para borrarla.
                    </MascotBubble>
                  ) : null}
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
                        onDelete={() => void workoutService.deleteSet(s.id)}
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
        <div className="space-y-4">
          {/* Cuatro acciones a un toque (cambiar, solo mientras no haya series hechas) */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { icon: BookOpen, label: 'Técnica', onClick: () => { setMenuOpen(false); setTechOpen(true); }, tone: 'text-accent' },
              { icon: Repeat, label: 'Cambiar', onClick: () => { setMenuOpen(false); setReplaceOpen(true); }, tone: 'text-text', disabled: isCardio || completedCount > 0 },
              { icon: ArrowUpDown, label: 'Ordenar', onClick: () => { setMenuOpen(false); onReorder(); }, tone: 'text-text', disabled: count < 2 },
              { icon: Trash2, label: 'Quitar', onClick: () => void remove(), tone: 'text-danger' },
            ].map((a) => (
              <button key={a.label} type="button" disabled={a.disabled} onClick={a.onClick} className="flex flex-col items-center gap-1.5 rounded-[18px] border border-border bg-surface-2/60 py-3 text-caption font-semibold text-text active:bg-surface-3 disabled:opacity-40">
                <a.icon className={cn('size-5', a.tone)} aria-hidden />
                {a.label}
              </button>
            ))}
          </div>
          {!isCardio ? (
            <div className="flex items-center justify-between gap-3 rounded-[18px] border border-border bg-surface-2/60 py-2.5 pr-3 pl-4">
              <span className="text-body font-semibold text-text">Descanso</span>
              <InlineStepper label="descanso" unit="s" unitInline value={we.restSec} step={15} min={0} max={600} onChange={(v) => void workoutService.updateExercise(we.id, { restSec: v })} />
            </div>
          ) : null}
          <TextInput
            aria-label="Notas del ejercicio"
            defaultValue={we.notes ?? ''}
            onBlur={(e) => void workoutService.updateExercise(we.id, { notes: e.target.value.trim() || undefined })}
            placeholder="Nota: p. ej. máquina en posición 4"
          />
        </div>
      </Sheet>
      <TechniqueSheet exercise={techOpen ? (libraryExercise ?? null) : null} onClose={() => setTechOpen(false)} />
      <ReplaceExerciseSheet open={replaceOpen} onClose={() => setReplaceOpen(false)} workoutExerciseId={we.id} current={libraryExercise} />
    </section>
  );
}
