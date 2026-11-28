import type { KeyboardEvent } from 'react';
import type { MuscleId } from '@/domain/types';
import { t } from '@/i18n/es';
import { BACK_MUSCLES, FRONT_MUSCLES, SILHOUETTE_HALF, VIEWBOX } from './assets/bodyMap';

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
}: {
  view: 'front' | 'back';
  fill: MuscleFill;
  selected?: MuscleId | null;
  onSelect?: (m: MuscleId) => void;
  label?: string;
  className?: string;
  interactive?: boolean;
}) {
  const muscles = view === 'front' ? FRONT_MUSCLES : BACK_MUSCLES;
  const onKey = (e: KeyboardEvent, m: MuscleId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(m);
    }
  };
  return (
    <svg viewBox={VIEWBOX} className={className} role={interactive ? 'group' : 'img'} aria-label={label ?? (view === 'front' ? 'Vista anterior' : 'Vista posterior')}>
      <g fill="var(--body-base)" stroke="var(--body-stroke)" strokeWidth="1" pointerEvents="none">
        <path d={SILHOUETTE_HALF} />
        <path d={SILHOUETTE_HALF} transform={MIRROR} />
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
            className={interactive ? 'cursor-pointer outline-none [&:focus-visible>path]:stroke-[var(--accent)] [&:hover>path]:brightness-95' : undefined}
          >
            <path {...common} />
            <path {...common} transform={MIRROR} />
          </g>
        );
      })}
    </svg>
  );
}
