import type { MuscleId } from '@/domain/types';
import { BodyMap } from './BodyMap';

/** Músculos implicados en un ejercicio: principales en acento, secundarios en tono suave. */
export function ExerciseMuscleMap({ primary, secondary }: { primary: MuscleId[]; secondary: MuscleId[] }) {
  const fill = (m: MuscleId) => (primary.includes(m) ? 'var(--accent)' : secondary.includes(m) ? 'var(--heat-2)' : 'var(--body-base)');
  return (
    <div>
      <div className="mx-auto grid max-w-[15rem] grid-cols-2 gap-4">
        <BodyMap view="front" fill={fill} interactive={false} className="h-auto w-full" label="Músculos implicados, vista anterior" />
        <BodyMap view="back" fill={fill} interactive={false} className="h-auto w-full" label="Músculos implicados, vista posterior" />
      </div>
      <div className="mt-3 flex justify-center gap-4 text-micro text-text-3">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-accent" /> Principales</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: 'var(--heat-2)' }} /> Secundarios</span>
      </div>
    </div>
  );
}
