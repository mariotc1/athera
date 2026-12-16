import { useEffect, useState, type CSSProperties } from 'react';
import { ILLUSTRATION_CREDIT, illustrationFrames } from '@/domain/illustration';
import type { Exercise } from '@/domain/types';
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
      {animate ? <span className="ill-frame ill-start" style={style(frames[0])} /> : null}
      <span className={cn('ill-frame', animate && 'ill-end')} style={style(frames[1])} />
    </span>
  );
}

/**
 * La ilustración grande de la ficha y de la hoja de técnica, con su crédito. No aparece si el
 * ejercicio no tiene ilustración ni foto.
 */
export function TechniqueFigure({ exercise }: { exercise: Pick<Exercise, 'id' | 'imageRef' | 'source' | 'nameEs'> }) {
  const photo = useExercisePhoto(exercise.source === 'custom' ? exercise.id : undefined);
  const [missing, setMissing] = useState(false);
  const frames = illustrationFrames(exercise.imageRef);
  if (photo === undefined || missing || (!photo && !frames)) return null;
  return (
    <figure className="m-0">
      <div className={cn('relative overflow-hidden rounded-[22px] border border-border', photo ? 'aspect-[4/3] bg-surface-2' : 'aspect-[16/9] bg-surface-2/60 p-3 text-text')}>
        <ExerciseIllustration imageRef={exercise.imageRef} photo={photo} onUnavailable={() => setMissing(true)} />
      </div>
      <figcaption className="mt-1.5 px-1 text-micro text-text-3">
        {photo ? (
          'Tu foto'
        ) : (
          <>
            Ilustración:{' '}
            <a href={ILLUSTRATION_CREDIT.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
              {ILLUSTRATION_CREDIT.author}
            </a>{' '}
            ·{' '}
            <a href={ILLUSTRATION_CREDIT.licenseUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
              {ILLUSTRATION_CREDIT.license}
            </a>
          </>
        )}
      </figcaption>
    </figure>
  );
}
