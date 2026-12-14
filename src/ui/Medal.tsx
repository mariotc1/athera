import { useId } from 'react';
import type { AchievementIcon, Tier } from '@/domain/achievements';
import { MEDAL_ICON, TIER_METAL } from './medalStyle';
import { cn } from '@/lib/cn';

/**
 * Medalla de logro: canto acuñado, anillo, cara con relieve, icono grabado y un brillo
 * diagonal. Sin nivel (bloqueada) se ve en grafito; `progress` dibuja un arco alrededor con lo
 * que falta para desbloquearla.
 */
export function Medal({
  icon,
  tier,
  size = 64,
  progress,
  className,
  label,
  relief,
}: {
  icon: AchievementIcon;
  tier: Tier | null;
  size?: number;
  progress?: number;
  className?: string;
  label?: string;
  /** Levanta el icono sobre la cara (para la medalla en 3D, que lo ve con paralaje). */
  relief?: number;
}) {
  const id = useId().replace(/:/g, '');
  const metal = TIER_METAL[tier ?? 'locked'];
  const Icon = MEDAL_ICON[icon];
  const locked = !tier;
  const r = 49;
  const c = 2 * Math.PI * r;
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size, transformStyle: relief ? 'preserve-3d' : undefined }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={`rim${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={metal.light} />
            <stop offset="0.45" stopColor={metal.mid} />
            <stop offset="0.75" stopColor={metal.dark} />
            <stop offset="1" stopColor={metal.mid} />
          </linearGradient>
          <radialGradient id={`face${id}`} cx="0.35" cy="0.3" r="0.85">
            <stop offset="0" stopColor={metal.light} stopOpacity={locked ? 0.25 : 0.9} />
            <stop offset="0.5" stopColor={metal.mid} />
            <stop offset="1" stopColor={metal.dark} />
          </radialGradient>
          <linearGradient id={`shine${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {!locked ? <circle cx="50" cy="50" r="47" fill={metal.glow} opacity="0.28" style={{ filter: 'blur(6px)' }} /> : null}
        {/* Canto acuñado */}
        <circle cx="50" cy="50" r="46" fill={`url(#rim${id})`} />
        <circle cx="50" cy="50" r="43.5" fill="none" stroke={metal.dark} strokeOpacity="0.55" strokeWidth="3" strokeDasharray="1.6 1.4" />
        {/* Anillo y cara */}
        <circle cx="50" cy="50" r="39" fill={metal.dark} />
        <circle cx="50" cy="50" r="37" fill={`url(#face${id})`} />
        <circle cx="50" cy="50" r="31" fill="none" stroke={metal.light} strokeOpacity={locked ? 0.12 : 0.45} strokeWidth="0.8" />
        {/* Brillo */}
        {!locked ? <path d="M14 40 A37 37 0 0 1 60 13 L50 50 Z" fill={`url(#shine${id})`} /> : null}
        {progress !== undefined && locked && progress > 0 ? (
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={`${c * Math.min(1, progress)} ${c}`}
            transform="rotate(-90 50 50)"
          />
        ) : null}
      </svg>
      <Icon
        className="relative"
        style={{
          width: size * 0.36,
          height: size * 0.36,
          color: metal.ink,
          filter: locked ? undefined : `drop-shadow(0 1px 0 ${metal.light}88)`,
          transform: relief ? `translateZ(${relief}px)` : undefined,
        }}
        strokeWidth={2.4}
        aria-hidden
      />
    </span>
  );
}
