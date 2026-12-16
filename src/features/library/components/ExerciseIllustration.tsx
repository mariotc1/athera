import { useEffect, useState, type CSSProperties } from 'react';
import { illustrationFrames } from '@/domain/illustration';
import type { Exercise, MuscleId } from '@/domain/types';
import { BodyMap } from '@/features/anatomy/BodyMap';
import { LINE_BODY } from '../lineBody';
import { cn } from '@/lib/cn';
import { useExercisePhoto } from '../hooks/useExercisePhoto';

/** ¿Carga la ilustración? Si el archivo falla (sin conexión y sin caché), se usa otra miniatura. */
function useLoads(src: string | null): boolean | undefined {
  const [state, setState] = useState<{ src: string | null; ok: boolean | undefined }>({ src, ok: undefined });
  useEffect(() => {
    if (!src) return;
    let alive = true;
    const img = new Image();
    img.onload = () => alive && setState({ src, ok: true });
    img.onerror = () => alive && setState({ src, ok: false });
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);
  return state.src === src ? state.ok : undefined;
}

/**
 * Ilustración de técnica: las dos posturas del movimiento alternándose (o solo la final, en
 * miniatura o con movimiento reducido), pintadas con el color del texto para encajar en ambos
 * temas. Con una foto propia, la foto.
 */
export function ExerciseIllustration({
  imageRef,
  photo,
  animate = true,
  className,
  onUnavailable,
}: {
  imageRef?: string;
  photo?: string | null;
  animate?: boolean;
  className?: string;
  /** Se llama si no hay nada que enseñar o la ilustración no carga. */
  onUnavailable?: () => void;
}) {
  const frames = photo ? null : illustrationFrames(imageRef);
  const ok = useLoads(frames?.[1] ?? null);
  useEffect(() => {
    if ((!photo && !frames) || ok === false) onUnavailable?.();
  }, [photo, frames, ok, onUnavailable]);
  if (photo) return <img src={photo} alt="" className={cn('size-full object-cover', className)} draggable={false} />;
  if (!frames || ok === false) return null;
  const style = (src: string) => ({ '--ill': `url("${src}")` }) as CSSProperties;
  return (
    <span className={cn('relative block size-full', className)} aria-hidden>
      {/* Con una sola postura no hay nada que alternar. */}
      {animate && frames[0] !== frames[1] ? <span className="ill-frame ill-start" style={style(frames[0])} /> : null}
      <span className={cn('ill-frame', animate && frames[0] !== frames[1] && 'ill-end')} style={style(frames[1])} />
    </span>
  );
}

/**
 * El protagonista de la ficha y de la hoja de técnica: la ilustración del movimiento en bucle
 * (o tu foto) sobre un halo de luz, sin marco. Si el ejercicio no tiene ilustración, su figura
 * anatómica con los músculos encendidos, en el mismo formato: nunca queda un hueco.
 */
export function ExerciseHero({ exercise, compact }: { exercise: Pick<Exercise, 'id' | 'imageRef' | 'source' | 'primaryMuscles' | 'secondaryMuscles'>; compact?: boolean }) {
  const photo = useExercisePhoto(exercise.source === 'custom' ? exercise.id : undefined);
  const [failed, setFailed] = useState(false);
  const frames = illustrationFrames(exercise.imageRef);
  if (photo === undefined) return <div className={compact ? 'h-44' : 'h-56'} />;
  const fill = (m: MuscleId) => (exercise.primaryMuscles.includes(m) ? 'var(--accent)' : exercise.secondaryMuscles.includes(m) ? 'var(--heat-2)' : 'var(--body-base)');
  return (
    <div className={cn('relative flex items-center justify-center', compact ? 'h-44' : 'h-56')}>
      <span aria-hidden className="absolute inset-x-6 inset-y-2 rounded-full bg-[radial-gradient(closest-side,var(--accent-glow),transparent)] opacity-70 blur-2xl" />
      {photo ? (
        <img src={photo} alt="" className="relative h-full max-w-full rounded-[24px] object-cover shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)]" draggable={false} />
      ) : frames && !failed ? (
        <span className="relative h-full w-full max-w-[22rem] text-text">
          <ExerciseIllustration imageRef={exercise.imageRef} onUnavailable={() => setFailed(true)} />
        </span>
      ) : (
        <span className="relative flex h-full items-center gap-2 py-2 text-text" style={LINE_BODY} aria-hidden>
          {(['front', 'back'] as const).map((v) => (
            <BodyMap key={v} view={v} fill={fill} interactive={false} viewBox="10 0 180 425" className="h-full w-auto" label="" />
          ))}
        </span>
      )}
    </div>
  );
}
