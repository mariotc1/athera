import { motion } from 'motion/react';
import { InfoTip } from '@/ui';
import { Link } from 'react-router-dom';
import { ringProgress, type Ring, type RingKey } from '@/domain/weekRings';
import { formatInt } from '@/lib/format';

const META: Record<RingKey, { label: string; unit: string; color: string; source: Partial<Record<NonNullable<Ring['targetSource']>, string>> }> = {
  days: { label: 'Días', unit: 'días', color: 'var(--ring-days)', source: { goal: 'tu objetivo semanal' } },
  sets: { label: 'Series', unit: 'series', color: 'var(--ring-sets)', source: { plan: 'tu plan', average: 'tu media' } },
  minutes: { label: 'Minutos', unit: 'min', color: 'var(--ring-minutes)', source: { plan: 'tu plan', profile: 'tu perfil' } },
};

const SIZE = 128;
const STROKE = 12;
const GAP = 4;

function Track({ ring, index }: { ring: Ring; index: number }) {
  const r = SIZE / 2 - STROKE / 2 - index * (STROKE + GAP);
  const c = 2 * Math.PI * r;
  const color = META[ring.key].color;
  const pct = ringProgress(ring);
  return (
    <g>
      <circle cx={SIZE / 2} cy={SIZE / 2} r={r} fill="none" stroke={color} strokeOpacity={0.24} strokeWidth={STROKE} />
      <motion.circle
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - pct) }}
        transition={{ type: 'spring', stiffness: 60, damping: 18, delay: 0.1 + index * 0.08 }}
        style={{ opacity: pct > 0 ? 1 : 0 }}
      />
    </g>
  );
}

/**
 * Anillos de la semana: tres metas concéntricas y, a su derecha, sus cifras en filas que llegan
 * hasta el borde, para que el bloque ocupe todo el ancho sin perder la alineación izquierda.
 */
export function WeekRings({ rings }: { rings: Ring[] }) {
  const summary = rings.map((r) => `${META[r.key].label}: ${r.value}${r.target ? ` de ${r.target}` : ''}`).join('. ');
  return (
    <Link to="/progreso" aria-label={`Anillos de la semana. ${summary}. Ver progreso`} className="flex items-center gap-5 rounded-[28px] active:opacity-80">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="shrink-0 -rotate-90" aria-hidden>
        {rings.map((ring, i) => (
          <Track key={ring.key} ring={ring} index={i} />
        ))}
      </svg>
      <ul className="min-w-0 flex-1 divide-y divide-border/70">
        {rings.map((ring) => {
          const meta = META[ring.key];
          return (
            <li key={ring.key} className="flex items-baseline justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
              <span className="text-micro font-semibold tracking-[0.14em] uppercase" style={{ color: meta.color }}>
                {meta.label}
              </span>
              <span className="flex items-baseline gap-1 tabular">
                <span className="text-[1.5rem] leading-none font-bold tracking-[-0.03em] text-text">{formatInt(ring.value)}</span>
                <span className="text-caption font-semibold text-text-3">{ring.target ? `/ ${formatInt(ring.target)}` : meta.unit}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Link>
  );
}

/** Explica de dónde sale cada objetivo: nada se calcula sin decirlo. */
export function WeekRingsInfo({ rings }: { rings: Ring[] }) {
  return (
    <InfoTip title="Anillos de la semana" label="Cómo se calculan los anillos">
      <p>Se reinician cada lunes y solo cuentan entrenos completados.</p>
      <ul className="space-y-2">
        {rings.map((ring) => {
          const meta = META[ring.key];
          const source = ring.targetSource ? meta.source[ring.targetSource] : undefined;
          return (
            <li key={ring.key}>
              <span className="font-semibold" style={{ color: meta.color }}>
                {meta.label}
              </span>
              {': '}
              {ring.target ? `objetivo de ${ring.target} ${meta.unit} según ${source}.` : 'aún sin objetivo; aparecerá cuando tengas plan o historial.'}
            </li>
          );
        })}
      </ul>
      <p>Las series son de trabajo (sin calentamientos). La media usa las 4 semanas anteriores con actividad.</p>
    </InfoTip>
  );
}
