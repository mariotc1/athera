import { useState } from 'react';
import { Activity, Bike, Cable, Cog, Dumbbell, Footprints, Infinity as InfinityIcon, PersonStanding, Shapes, StretchHorizontal, Weight } from 'lucide-react';
import type { Exercise, ExerciseSnapshot, MuscleId } from '@/domain/types';
import { cn } from '@/lib/cn';
import { BodyMap } from '@/features/anatomy/BodyMap';
import { BACK_MUSCLES, FRONT_MUSCLES } from '@/features/anatomy/assets/bodyMap';
import { illustrationFrames } from '@/domain/illustration';
import { ExerciseIllustration } from './ExerciseIllustration';
import { LINE_BODY } from '../lineBody';
import { useExercisePhoto } from '../hooks/useExercisePhoto';

const LOWER = new Set<MuscleId>(['quads', 'hamstrings', 'glutes', 'adductors', 'abductors', 'calves']);
const ON_FRONT = new Set<MuscleId>(FRONT_MUSCLES.map((m) => m.muscle));
const ON_BACK = new Set<MuscleId>(BACK_MUSCLES.map((m) => m.muscle));

/** Recortes del lienzo 200 × 430: tren superior, tren inferior o cuerpo entero. */
const CROP = { upper: '30 44 140 176', lower: '40 196 120 210', full: '0 0 200 430' } as const;

/**
 * Miniatura anatómica: la parte del cuerpo que trabaja el ejercicio, con los principales
 * encendidos y los secundarios en tono suave. Se ve de un vistazo qué músculo entrena.
 */
export function MuscleThumb({ primary, secondary }: { primary: readonly MuscleId[]; secondary: readonly MuscleId[] }) {
  const lower = primary.filter((m) => LOWER.has(m)).length;
  const upper = primary.length - lower;
  const crop = lower && upper ? CROP.full : lower ? CROP.lower : CROP.upper;
  const front = primary.filter((m) => ON_FRONT.has(m)).length;
  const back = primary.filter((m) => ON_BACK.has(m) && !ON_FRONT.has(m)).length;
  const fill = (m: MuscleId) => (primary.includes(m) ? 'var(--accent)' : secondary.includes(m) ? 'var(--heat-2)' : 'var(--body-base)');
  return <BodyMap view={back > front ? 'back' : 'front'} fill={fill} interactive={false} viewBox={crop} className="h-[86%] w-[86%]" label="" />;
}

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

type VisualExercise = Pick<Exercise | ExerciseSnapshot, 'equipment' | 'category' | 'type'> & Partial<Pick<Exercise, 'id' | 'source' | 'imageRef' | 'primaryMuscles' | 'secondaryMuscles'>>;
type Size = 'sm' | 'md' | 'lg';


const BOX: Record<Size, string> = { sm: 'size-9 rounded-xl', md: 'size-11 rounded-[14px]', lg: 'size-16 rounded-[20px]' };

/**
 * Miniatura de un ejercicio: su foto (si es tuyo y le pusiste una), su ilustración de técnica o,
 * si no tiene, la silueta con sus músculos (en cardio y movilidad, un icono).
 */
export function ExerciseVisual({ exercise, size = 'md', className }: { exercise: VisualExercise; size?: Size; className?: string }) {
  if (exercise.source === 'custom' && exercise.id) return <CustomVisual exercise={exercise} id={exercise.id} size={size} className={className} />;
  return <PictureOrFallback exercise={exercise} size={size} className={className} />;
}

function CustomVisual({ exercise, id, size, className }: { exercise: VisualExercise; id: string; size: Size; className?: string }) {
  const photo = useExercisePhoto(id);
  return <PictureOrFallback exercise={exercise} photo={photo} size={size} className={className} />;
}

function PictureOrFallback({ exercise, photo, size, className }: { exercise: VisualExercise; photo?: string | null; size: Size; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!failed && (photo || illustrationFrames(exercise.imageRef))) {
    return (
      <span className={cn('flex shrink-0 items-center justify-center overflow-hidden bg-surface-2 text-text ring-1 ring-border/60', BOX[size], !photo && 'p-1', className)} aria-hidden>
        <ExerciseIllustration imageRef={exercise.imageRef} photo={photo} animate={false} onUnavailable={() => setFailed(true)} />
      </span>
    );
  }
  return <Fallback exercise={exercise} size={size} className={className} />;
}

/** La silueta con sus músculos o, en cardio y movilidad, un icono. */
function Fallback({ exercise, size, className }: { exercise: VisualExercise; size: Size; className?: string }) {
  const muscles = exercise.type !== 'cardio' && exercise.category !== 'mobility' && exercise.primaryMuscles?.length ? exercise.primaryMuscles : null;
  if (muscles) {
    return (
      // En trazo, como las ilustraciones: el contorno con el color del texto y los músculos encendidos.
      <span className={cn('flex shrink-0 items-center justify-center overflow-hidden bg-surface-2 text-text ring-1 ring-border/60', BOX[size], className)} style={LINE_BODY} aria-hidden>
        <MuscleThumb primary={muscles} secondary={exercise.secondaryMuscles ?? []} />
      </span>
    );
  }
  const tone = exercise.type === 'cardio' ? 'bg-success-soft text-success' : exercise.category === 'mobility' ? 'bg-warning-soft text-warning' : 'bg-accent-soft text-accent';
  return (
    <span className={cn('flex shrink-0 items-center justify-center', BOX[size], tone, className)} aria-hidden>
      {renderIcon(exercise, size === 'lg' ? 'size-7' : size === 'sm' ? 'size-4' : 'size-5')}
    </span>
  );
}
