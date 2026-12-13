import { useState } from 'react';
import { doneExercises, hasChanges, sessionChanges } from '@/domain/weekAsPlan';
import type { ExerciseSet, Workout, WorkoutExercise } from '@/domain/types';
import { t } from '@/i18n/es';
import { haptic } from '@/lib/haptics';
import { weekPlanService } from '@/services/weekPlanService';
import { toast } from '@/stores/uiStore';
import { AtlasTip, AtlasTipAction } from '@/ui';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { useActivePlan, useScheduledSession, useTemplate } from '@/features/planner/hooks/usePlanner';

function listEs(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}` : (items[0] ?? '');
}

/**
 * Al terminar una sesión de tu plan en la que cambiaste ejercicios u orden, Atlas pregunta una
 * sola vez si la guarda así para las próximas semanas. Nunca durante el entreno: ahí interrumpe.
 */
export function PlanChangesPrompt({ workout, exercises, sets }: { workout: Workout; exercises: WorkoutExercise[]; sets: ExerciseSet[] }) {
  const session = useScheduledSession(workout.scheduledSessionId);
  const template = useTemplate(session?.templateId);
  const active = useActivePlan();
  const exerciseMap = useExerciseMap();
  const [answered, setAnswered] = useState(false);

  if (answered || !session || !template || !active?.plan || template.planId !== active.plan.id || active.plan.isDemo) return null;
  const done = doneExercises(exercises, sets);
  if (!done.length) return null;
  const changes = sessionChanges(template.exercises, done);
  if (!hasChanges(changes)) return null;

  const nameOf = (id: string) => exercises.find((e) => e.exerciseId === id)?.snapshot.nameEs ?? exerciseMap?.get(id)?.nameEs ?? 'un ejercicio';
  const parts = [
    changes.added.length ? `añadiste ${listEs(changes.added.map(nameOf))}` : null,
    changes.removed.length ? `quitaste ${listEs(changes.removed.map(nameOf))}` : null,
    changes.reordered ? 'cambiaste el orden' : null,
  ].filter((x): x is string => !!x);
  const day = t.weekdays[template.weekday]?.toLowerCase() ?? '';
  const plural = day.endsWith('s') ? day : `${day}s`;

  const save = async () => {
    setAnswered(true);
    try {
      await weekPlanService.saveWorkoutToTemplate(template.id, workout.id);
      haptic('success');
      toast.success(`«${template.name}» actualizada para los próximos ${plural}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo actualizar el plan');
    }
  };

  return (
    <AtlasTip
      mood="thinking"
      action={
        <>
          <AtlasTipAction onClick={() => void save()}>Guardar en mi plan</AtlasTipAction>
          <AtlasTipAction onClick={() => setAnswered(true)}>Solo hoy</AtlasTipAction>
        </>
      }
    >
      Hoy {listEs(parts)}. ¿Guardo «{template.name}» así para los próximos {plural}?
    </AtlasTip>
  );
}
