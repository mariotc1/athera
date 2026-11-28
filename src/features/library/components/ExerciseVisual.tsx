import { Activity, Bike, Cable, Cog, Dumbbell, Footprints, Infinity as InfinityIcon, PersonStanding, Shapes, StretchHorizontal, Weight } from 'lucide-react';
import type { Exercise, ExerciseSnapshot } from '@/domain/types';
import { cn } from '@/lib/cn';

function renderIcon(e: Pick<Exercise, 'equipment' | 'category' | 'type'>, className: string) {
  const props = { className, strokeWidth: 2 };
  if (e.category === 'mobility') return <StretchHorizontal {...props} />;
  if (e.type === 'cardio') return e.equipment.includes('cardio_machine') ? <Bike {...props} /> : <Footprints {...props} />;
  switch (e.equipment[0] ?? 'other') {
    case 'machine':
      return <Cog {...props} />;
    case 'dumbbell':
      return <Dumbbell {...props} />;
    case 'barbell':
      return <Weight {...props} />;
    case 'cable':
      return <Cable {...props} />;
    case 'bodyweight':
      return <PersonStanding {...props} />;
    case 'band':
      return <InfinityIcon {...props} />;
    case 'kettlebell':
      return <Shapes {...props} />;
    case 'cardio_machine':
      return <Bike {...props} />;
    default:
      return <Activity {...props} />;
  }
}

/**
 * Miniatura de un ejercicio: icono de equipamiento sobre un fondo tonal.
 * No se usan fotos externas (licencias, disponibilidad offline).
 */
export function ExerciseVisual({
  exercise,
  size = 'md',
  className,
}: {
  exercise: Pick<Exercise | ExerciseSnapshot, 'equipment' | 'category' | 'type'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const tone = exercise.type === 'cardio' ? 'bg-success-soft text-success' : exercise.category === 'mobility' ? 'bg-warning-soft text-warning' : 'bg-accent-soft text-accent';
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center',
        size === 'sm' ? 'size-9 rounded-xl' : size === 'lg' ? 'size-16 rounded-[20px]' : 'size-11 rounded-[14px]',
        tone,
        className,
      )}
      aria-hidden
    >
      {renderIcon(exercise, size === 'lg' ? 'size-7' : size === 'sm' ? 'size-4' : 'size-5')}
    </span>
  );
}
