import { motion } from 'motion/react';
import { InfoTip } from '@/ui';
import { Link } from 'react-router-dom';
import { ringProgress, type Ring, type RingKey } from '@/domain/weekRings';
import { formatInt } from '@/lib/format';
import { MASCOT_NAME } from '@/ui/Mascot';

const META: Record<RingKey, { label: string; unit: string; color: string; source: Partial<Record<NonNullable<Ring['targetSource']>, string>> }> = {
  days: { label: 'Días', unit: 'días', color: 'var(--ring-days)', source: { goal: 'tu objetivo semanal' } },
  minutes: { label: 'Minutos', unit: 'min', color: 'var(--ring-minutes)', source: { plan: 'tu plan', profile: 'tu perfil' } },
  goals: { label: 'Objetivos', unit: '', color: 'var(--ring-sets)', source: { custom: 'los objetivos que elegiste' } },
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
 * Anillos de la semana: tres metas concéntricas (días, minutos y tus objetivos) y, a su derecha,
 * sus cifras. Al tocarlos se abren tus objetivos, donde se ajustan y se añaden.
 */
/** Solo los tres anillos (sin cifras), al tamaño indicado. */
export function RingsGraphic({ rings, size = SIZE }: { rings: Ring[]; size?: number }) {
  return (
    <svg width={size} height={size} viewBox={`0 0 ${SIZE} ${SIZE}`} className="shrink-0 -rotate-90" aria-hidden>
      {rings.map((ring, i) => (
        <Track key={ring.key} ring={ring} index={i} />
      ))}
    </svg>
  );
}

function Wrapper({ link, summary, children }: { link: boolean; summary: string; children: React.ReactNode }) {
  const cls = 'flex items-center gap-5 rounded-[28px]';
  return link ? (
    <Link to="/objetivos" aria-label={`Anillos de la semana. ${summary}. Ver y ajustar tus objetivos`} className={`${cls} active:opacity-80`}>
      {children}
    </Link>
  ) : (
    <div role="img" aria-label={`Anillos de la semana. ${summary}`} className={cls}>
      {children}
    </div>
  );
}

export function WeekRings({ rings, link = true }: { rings: Ring[]; link?: boolean }) {
  const summary = rings.map((r) => `${META[r.key].label}: ${r.value}${r.target ? ` de ${r.target}` : ''}`).join('. ');
  return (
    <Wrapper link={link} summary={summary}>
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
                {ring.key === 'goals' && !ring.target ? null : <span className="text-[1.5rem] leading-none font-bold tracking-[-0.03em] text-text">{formatInt(ring.value)}</span>}
                {ring.key === 'goals' && !ring.target ? (
                  <span className="text-caption font-semibold text-accent">+ Añadir</span>
                ) : (
                  <span className="text-caption font-semibold text-text-3">{ring.target ? `/ ${formatInt(ring.target)}` : meta.unit}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Wrapper>
  );
}

/** Explica de dónde sale cada objetivo: nada se calcula sin decirlo. */
export function WeekRingsInfo({ rings }: { rings: Ring[] }) {
  return (
    <InfoTip title="Tus objetivos esta semana" label="Cómo se calculan los anillos">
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
              {ring.key === 'goals'
                ? ring.target
                  ? 'lo que llevas de los objetivos que elegiste, cada uno hasta su tope.'
                  : 'añade objetivos propios (por ejemplo, dos días de pierna) tocando los anillos.'
                : ring.target
                  ? `objetivo de ${ring.target} ${meta.unit} según ${source}.`
                  : 'aún sin objetivo; aparecerá cuando tengas plan o indiques tu tiempo por sesión.'}
            </li>
          );
        })}
      </ul>
      <p>Si no cumples algún objetivo, {MASCOT_NAME} te lo dice en tu resumen del domingo.</p>
    </InfoTip>
  );
}
