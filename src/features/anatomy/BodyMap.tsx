import { useId, type KeyboardEvent } from 'react';
import type { MuscleId } from '@/domain/types';
import { t } from '@/i18n/es';
import type { BodyFigure } from '@/domain/types';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { figurePaths, VIEWBOX } from './assets/bodyMap';

const MIRROR = 'translate(200 0) scale(-1 1)';

export type MuscleFill = (muscle: MuscleId) => string;

/**
 * Figura anatómica interactiva. Cada músculo es un grupo accesible (tecla Enter/Espacio)
 * con sus dos lados; el área de toque coincide con la forma del músculo.
 */
export function BodyMap({
  view,
  fill,
  selected,
  onSelect,
  label,
  className,
  interactive = true,
  glow,
  viewBox = VIEWBOX,
  figure,
}: {
  view: 'front' | 'back';
  fill: MuscleFill;
  selected?: MuscleId | null;
  onSelect?: (m: MuscleId) => void;
  label?: string;
  className?: string;
  interactive?: boolean;
  /** Músculos que brillan (estado destacado). */
  glow?: (muscle: MuscleId) => boolean;
  /** Recorte del lienzo (p. ej. solo el tren superior en miniaturas). */
  viewBox?: string;
  /** Figura masculina o femenina; por defecto, la de tus preferencias. */
  figure?: BodyFigure;
}) {
  const prefs = usePreferences();
  const paths = figurePaths(figure ?? prefs?.bodyFigure ?? 'male');
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const muscles = view === 'front' ? paths.front : paths.back;
  const onKey = (e: KeyboardEvent, m: MuscleId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(m);
    }
  };
  return (
    <svg viewBox={viewBox} className={className} role={interactive ? 'group' : 'img'} aria-label={label ?? (view === 'front' ? 'Vista anterior' : 'Vista posterior')}>
      <defs>
        <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--body-base)' }} />
          <stop offset="1" style={{ stopColor: 'var(--body-base)', stopOpacity: 0.55 }} />
        </linearGradient>
        {/* Luz desde arriba a la izquierda y sombra en los bordes: da volumen sin texturas. */}
        <radialGradient id={`light-${uid}`} cx="0.38" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.32" />
        </radialGradient>
        <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g fill={`url(#skin-${uid})`} stroke="var(--body-stroke)" strokeWidth="1" pointerEvents="none">
        <path d={paths.silhouette} />
        <path d={paths.silhouette} transform={MIRROR} />
      </g>
      {muscles.map(({ muscle, d }) => {
        const isSel = selected === muscle;
        const common = {
          d,
          fill: fill(muscle),
          stroke: isSel ? 'var(--accent)' : 'var(--body-stroke)',
          strokeWidth: isSel ? 2.2 : 0.8,
          strokeLinejoin: 'round' as const,
        };
        return (
          <g
            key={`${view}-${muscle}-${d.length}`}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? t.muscles[muscle] : undefined}
            aria-pressed={interactive ? isSel : undefined}
            onClick={interactive ? () => onSelect?.(muscle) : undefined}
            onKeyDown={interactive ? (e) => onKey(e, muscle) : undefined}
            className={interactive ? 'cursor-pointer outline-none [&:focus-visible_path]:stroke-[var(--accent)]' : undefined}
          >
            <g filter={glow?.(muscle) ? `url(#glow-${uid})` : undefined}>
              <path {...common} />
              <path {...common} transform={MIRROR} />
            </g>
          </g>
        );
      })}
      <g fill={`url(#light-${uid})`} pointerEvents="none" aria-hidden>
        <path d={paths.silhouette} />
        <path d={paths.silhouette} transform={MIRROR} />
      </g>
    </svg>
  );
}

