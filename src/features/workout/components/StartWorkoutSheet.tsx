import { useState, type ReactNode } from 'react';
import { CalendarCheck, ChevronRight, Dumbbell, Footprints, History } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { scheduleRepository } from '@/db/repositories';
import { todayKey } from '@/domain/dates';
import type { Exercise } from '@/domain/types';
import { workoutService, WorkoutInProgressError } from '@/services/workoutService';
import { toast } from '@/stores/uiStore';
import { Sheet } from '@/ui';
import { useExercises } from '@/features/library/hooks/useExercises';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { sessionMeta } from '@/features/planner/planText';
import { LogPastWorkoutSheet } from './LogPastWorkoutSheet';
import { BodyReadiness } from '@/features/anatomy/components/RecoveryHints';

/** Opciones para empezar a entrenar: sesión de hoy, entrenamiento libre o cardio. */
export function StartWorkoutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const today = todayKey();
  const todaySessions = useLiveQuery(async () => (await scheduleRepository.listByDate(today)).filter((s) => s.status === 'planned'), [today]);
  const exercises = useExercises();
  const [cardioOpen, setCardioOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  const cardio = exercises?.filter((e) => e.type === 'cardio') ?? [];

  const start = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (e) {
      if (!(e instanceof WorkoutInProgressError)) {
        toast.error(e instanceof Error ? e.message : 'No se pudo iniciar');
        return;
      }
      toast.info('Ya tienes un entrenamiento en curso');
    }
    onClose();
    setCardioOpen(false);
    navigate('/entrenamiento');
  };

  const option = (icon: ReactNode, title: string, subtitle: string, onClick: () => void, key?: string) => (
    <button key={key ?? title} type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-[20px] border border-border bg-surface/70 p-3.5 text-left active:bg-surface-2">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-soft text-accent">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text">{title}</span>
        <span className="block truncate text-caption text-text-2">{subtitle}</span>
      </span>
      <ChevronRight className="size-4 text-text-3" aria-hidden />
    </button>
  );

  return (
    <>
      <Sheet open={open && !cardioOpen && !pastOpen} onClose={onClose} title="Empezar a entrenar">
        <div className="space-y-2.5">
          <BodyReadiness />
          {todaySessions?.map((s) =>
            option(<CalendarCheck className="size-5" />, s.name, `Planificada hoy · ${sessionMeta(s)}`, () => void start(() => workoutService.startFromSession(s.id)), s.id),
          )}
          {option(<Dumbbell className="size-5" />, 'Entrenamiento libre', 'Añade ejercicios sobre la marcha', () => void start(() => workoutService.startFree()))}
          {option(<Footprints className="size-5" />, 'Cardio', 'Carrera, bici, natación, comba…', () => setCardioOpen(true))}
          {option(<History className="size-5" />, 'Registrar un entreno pasado', '¿Entrenaste sin el móvil? Apúntalo ahora', () => setPastOpen(true))}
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
