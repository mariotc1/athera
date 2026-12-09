import { useState } from 'react';
import { ChevronRight, Dumbbell, Footprints, History, Play } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { scheduleRepository } from '@/db/repositories';
import { readyWhen } from '@/domain/bodyStatus';
import { todayKey } from '@/domain/dates';
import type { Exercise, TrainingGroup } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { workoutService, WorkoutInProgressError } from '@/services/workoutService';
import { toast } from '@/stores/uiStore';
import { Sheet } from '@/ui';
import { useExercises } from '@/features/library/hooks/useExercises';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { sessionMeta } from '@/features/planner/planText';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { useGroupReadiness } from '@/features/anatomy/hooks/useBodyStatus';
import { LogPastWorkoutSheet } from './LogPastWorkoutSheet';

/**
 * Empezar a entrenar. Lo planificado para hoy va primero; después, cada grupo muscular es un
 * atajo que dice si está listo y abre el buscador ya filtrado. Libre y cardio para lo demás.
 */
export function StartWorkoutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const today = todayKey();
  const todaySessions = useLiveQuery(async () => (await scheduleRepository.listByDate(today)).filter((s) => s.status === 'planned'), [today]);
  const exercises = useExercises();
  const readiness = useGroupReadiness();
  const data = useTrainingData();
  const [cardioOpen, setCardioOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  const cardio = exercises?.filter((e) => e.type === 'cardio') ?? [];
  const hasHistory = !!data?.workouts.some((w) => w.status === 'completed');
  const now = new Date();

  const start = async (fn: () => Promise<unknown>, path = '/entrenamiento') => {
    try {
      await fn();
    } catch (e) {
      if (!(e instanceof WorkoutInProgressError)) {
        toast.error(e instanceof Error ? e.message : 'No se pudo iniciar');
        return;
      }
      toast.info('Ya tienes un entrenamiento en curso');
      path = '/entrenamiento';
    }
    onClose();
    setCardioOpen(false);
    navigate(path);
  };

  const startGroup = (g: TrainingGroup) => void start(() => workoutService.startFree(t.groups[g]), `/entrenamiento?anadir=${g}`);

  return (
    <>
      <Sheet open={open && !cardioOpen && !pastOpen} onClose={onClose} title="¿Qué entrenas hoy?">
        <div className="space-y-5">
          {todaySessions?.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => void start(() => workoutService.startFromSession(s.id))}
              className="flex w-full items-center gap-3 rounded-[22px] border border-accent/30 bg-surface/70 p-4 text-left active:bg-surface-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-micro font-semibold tracking-[0.14em] text-accent uppercase">Tu plan de hoy</span>
                <span className="mt-0.5 block text-headline font-bold text-text">{s.name}</span>
                <span className="block truncate text-caption text-text-2">{sessionMeta(s)}</span>
              </span>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-text">
                <Play className="size-5 fill-current" aria-hidden />
              </span>
            </button>
          ))}

          <section aria-label="Entrenar un grupo">
            <h3 className="mb-2 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{todaySessions?.length ? 'O elige qué trabajar' : 'Elige qué trabajar'}</h3>
            <div className="grid grid-cols-3 gap-2">
              {(readiness ?? []).map(({ group, readyAt }) => {
                const resting = hasHistory && readyAt !== null;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => startGroup(group)}
                    aria-label={`Entrenar ${t.groups[group]}${resting ? `, aún descansa: listo ${readyWhen(readyAt, now)}` : hasHistory ? ', listo' : ''}`}
                    className="flex min-h-[3.75rem] flex-col items-start justify-center rounded-[18px] border border-border bg-surface/70 px-3 py-2 text-left active:bg-surface-2"
                  >
                    <span className="flex w-full items-center gap-1.5">
                      {hasHistory ? <span className={cn('size-1.5 shrink-0 rounded-full', resting ? 'bg-warning' : 'bg-accent')} aria-hidden /> : null}
                      <span className="truncate text-caption font-semibold text-text">{t.groups[group]}</span>
                    </span>
                    {hasHistory ? (
                      <span className={cn('mt-0.5 w-full truncate text-micro tabular', resting ? 'text-warning' : 'text-text-3')}>
                        {resting ? `faltan ${Math.max(1, Math.round((readyAt.getTime() - now.getTime()) / 3_600_000))} h` : 'Listo'}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void start(() => workoutService.startFree())} className="flex items-center gap-3 rounded-[18px] border border-border bg-surface/70 p-3.5 text-left active:bg-surface-2">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-accent-soft text-accent">
                <Dumbbell className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-text">Libre</span>
                <span className="block truncate text-micro text-text-3">Eliges sobre la marcha</span>
              </span>
            </button>
            <button type="button" onClick={() => setCardioOpen(true)} className="flex items-center gap-3 rounded-[18px] border border-border bg-surface/70 p-3.5 text-left active:bg-surface-2">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-accent-soft text-accent">
                <Footprints className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-text">Cardio</span>
                <span className="block truncate text-micro text-text-3">Correr, bici, nadar…</span>
              </span>
            </button>
          </div>

          <button type="button" onClick={() => setPastOpen(true)} className="flex min-h-10 w-full items-center justify-center gap-2 text-caption font-semibold text-text-2 active:text-text">
            <History className="size-4" aria-hidden /> ¿Ya entrenaste? Regístralo
          </button>
        </div>
      </Sheet>
      <LogPastWorkoutSheet
        key={String(pastOpen)}
        open={open && pastOpen}
        onClose={() => {
          setPastOpen(false);
          onClose();
        }}
      />
      <Sheet open={open && cardioOpen} onClose={() => setCardioOpen(false)} title="¿Qué actividad?">
        <div className="space-y-2">
          {cardio.map((ex: Exercise) => (
            <button key={ex.id} type="button" onClick={() => void start(() => workoutService.startFree(ex.nameEs, [ex]))} className="flex w-full items-center gap-3 rounded-[20px] border border-border bg-surface/70 p-3 text-left active:bg-surface-2">
              <ExerciseVisual exercise={ex} size="sm" />
              <span className="flex-1 font-semibold text-text">{ex.nameEs}</span>
              <ChevronRight className="size-4 text-text-3" aria-hidden />
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
