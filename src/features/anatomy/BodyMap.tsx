import { useId, type KeyboardEvent } from "react";
import type { MuscleId } from "@/domain/types";
import { t } from "@/i18n/es";
import type { BodyFigure } from "@/domain/types";
import { usePreferences } from "@/features/profile/hooks/usePreferences";
import { figurePaths, VIEWBOX } from "./assets/bodyMap";

const MIRROR = "translate(200 0) scale(-1 1)";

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
  view: "front" | "back";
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
  const paths = figurePaths(figure ?? prefs?.bodyFigure ?? "male");
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const muscles = view === "front" ? paths.front : paths.back;
  const outline = paths.silhouette.replace(/\s*Z\s*$/i, "");
  const onKey = (e: KeyboardEvent, m: MuscleId) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.(m);
    }
  };
  return (
    <svg
      viewBox={viewBox}
      className={className}
      role={interactive ? "group" : "img"}
      aria-label={
        label ?? (view === "front" ? "Vista anterior" : "Vista posterior")
      }
    >
      <defs>
        <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* Los músculos no asoman nunca fuera del cuerpo. */}
        <clipPath id={`body-${uid}`}>
          <path d={paths.silhouette} />
          <path d={paths.silhouette} transform={MIRROR} />
        </clipPath>
      </defs>
      <g fill="var(--body-base)" pointerEvents="none">
        <path d={paths.silhouette} />
        <path d={paths.silhouette} transform={MIRROR} />
      </g>
      <g clipPath={`url(#body-${uid})`}>
        {muscles.map(({ muscle, d }) => {
          const isSel = selected === muscle;
          const common = {
            d,
            fill: fill(muscle),
            // Entre músculo y músculo, un hueco del color del fondo: cada uno se lee (y se toca) solo.
            stroke: isSel ? "var(--accent)" : "var(--body-gap)",
            strokeWidth: isSel ? 2.2 : 1.3,
            strokeLinejoin: "round" as const,
          };
          return (
            <g
              key={`${view}-${muscle}-${d.length}`}
              role={interactive ? "button" : undefined}
              tabIndex={interactive ? 0 : undefined}
              aria-label={interactive ? t.muscles[muscle] : undefined}
              aria-pressed={interactive ? isSel : undefined}
              onClick={interactive ? () => onSelect?.(muscle) : undefined}
              onKeyDown={interactive ? (e) => onKey(e, muscle) : undefined}
              className={
                interactive
                  ? "cursor-pointer outline-none [&:focus-visible_path]:stroke-[var(--accent)]"
                  : undefined
              }
            >
              <g filter={glow?.(muscle) ? `url(#glow-${uid})` : undefined}>
                <path {...common} />
                <path {...common} transform={MIRROR} />
              </g>
            </g>
          );
        })}
      </g>
      {/* El contorno, abierto por el eje: sin la raya que dejaría cerrar cada mitad. */}
      <g
        fill="none"
        stroke="var(--body-stroke)"
        strokeWidth="1.1"
        strokeLinejoin="round"
        pointerEvents="none"
      >
        <path d={outline} />
        <path d={outline} transform={MIRROR} />
      </g>
    </svg>
  );
}
