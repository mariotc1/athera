import { useMemo, useState } from 'react';
import { ChevronRight, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { muscleDetail } from '@/domain/anatomy';
import { BODY_LOOKBACK_DAYS, readyWhen, recoveringMuscles, statusText, type BodyState, type MuscleStatus } from '@/domain/bodyStatus';
import { todayKey } from '@/domain/dates';
import type { MuscleId, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDateKey, formatWeight } from '@/lib/format';
import { PageSkeleton, Sheet } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useAnalyticsData, useEffortSettings } from '@/features/progress/hooks/useAnalytics';
import { ProgressShell } from '@/features/progress/components/ProgressShell';
import { RotatableBody } from './RotatableBody';
import { useBodyStatus } from './hooks/useBodyStatus';

const SURFACE = 'rounded-[24px] border border-border bg-surface/70';
const RECOVERING_PREVIEW = 4;

/** Color de cada estado: los que aún se recuperan en tonos cálidos, los listos en volt. */
const STATE: Record<BodyState, { label: string; fill: string; dot: string; text: string }> = {
  recent: { label: 'Recién entrenado', fill: 'var(--danger)', dot: 'bg-danger', text: 'text-danger' },
  recovering: { label: 'Recuperando', fill: 'var(--warning)', dot: 'bg-warning', text: 'text-warning' },
  ready: { label: 'Listo', fill: 'var(--accent)', dot: 'bg-accent', text: 'text-accent' },
  rested: { label: 'Sin entrenar esta semana', fill: 'var(--heat-0)', dot: 'bg-[var(--heat-0)] ring-1 ring-border', text: 'text-text-3' },
};

export default function AnatomyPage() {
  const status = useBodyStatus();
  const data = useAnalyticsData();
  const effort = useEffortSettings();
  const prefs = usePreferences();
  const today = todayKey();
  const [selected, setSelected] = useState<MuscleId | null>(null);
  const [showAll, setShowAll] = useState(false);
  const now = new Date();

  const detail = useMemo(
    () => (selected && data && effort && prefs ? muscleDetail(selected, data, effort, today, new Date(), prefs.recoveryMultiplier) : null),
    [selected, data, effort, prefs, today],
  );

  if (!status || !prefs || !data) return <PageSkeleton />;
  const recovering = recoveringMuscles(status);
  const ready = [...status.values()].filter((s) => s.state === 'ready');
  const hasHistory = data.workouts.some((w) => w.status === 'completed');
  const current = selected ? status.get(selected)! : null;

  return (
    <ProgressShell view="body">
      <div className="grid gap-6 px-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:items-start lg:px-0">
        <section aria-label="Tu cuerpo hoy">
          <RotatableBody
            className="mx-auto max-w-[11.5rem]"
            fill={(m) => STATE[status.get(m)!.state].fill}
            glow={(m) => status.get(m)!.state !== 'rested'}
            selected={selected}
            onSelect={setSelected}
          />
          <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-micro text-text-2">
            {(['recent', 'recovering', 'ready'] as const).map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <span className={cn('size-2 rounded-full', STATE[s].dot)} aria-hidden />
                {STATE[s].label}
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-5">
          {!hasHistory ? (
            <section className={cn(SURFACE, 'flex items-center gap-4 p-4')}>
              <Mascot mood="thinking" className="size-14" float={false} />
              <p className="text-caption text-text-2">
                Cuando registres un entreno verás aquí qué músculos se están recuperando y cuándo estarán listos. Toca cualquier músculo para ver su historial.
              </p>
            </section>
          ) : recovering.length ? (
            <section aria-label="Recuperándose">
              <h2 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Recuperándose</h2>
              <ul className={cn(SURFACE, 'divide-y divide-border/70 overflow-hidden')}>
                {(showAll ? recovering : recovering.slice(0, RECOVERING_PREVIEW)).map((s) => (
                  <li key={s.muscle}>
                    <button type="button" onClick={() => setSelected(s.muscle)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-surface-2">
                      <span className={cn('size-2 shrink-0 rounded-full', STATE[s.state].dot)} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-text">{t.muscles[s.muscle]}</span>
                        <span className="block truncate text-caption text-text-2">Listo {readyWhen(s.readyAt!, now)}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-headline leading-none font-bold text-text tabular">{Math.max(1, Math.round(s.hoursLeft))} h</span>
                        <span className="text-micro text-text-3">faltan</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
                    </button>
                  </li>
                ))}
                {recovering.length > RECOVERING_PREVIEW ? (
                  <li>
                    <button type="button" onClick={() => setShowAll(!showAll)} className="min-h-11 w-full px-4 text-left text-caption font-semibold text-accent">
                      {showAll ? 'Ver menos' : `Ver los ${recovering.length}`}
                    </button>
                  </li>
                ) : null}
              </ul>
            </section>
          ) : (
            <section className={cn(SURFACE, 'flex items-center gap-4 p-4')}>
              <Mascot mood="happy" className="size-14" float={false} />
              <div>
                <p className="font-semibold text-text">Todo listo para entrenar</p>
                <p className="text-caption text-text-2">Ningún músculo está dentro de su descanso habitual.</p>
              </div>
            </section>
          )}

          {ready.length ? (
            <section aria-label="Listos">
              <h2 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Entrenados y listos</h2>
              <div className="flex flex-wrap gap-2">
                {ready.map((s) => (
                  <button key={s.muscle} type="button" onClick={() => setSelected(s.muscle)} className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 text-caption font-semibold text-text active:bg-surface-2">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                    {t.muscles[s.muscle]}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {hasHistory ? (
            <p className="px-1 text-micro text-text-3">
              Estimación de {MASCOT_NAME} con tus series, tu esfuerzo y la energía que apuntas en los últimos {BODY_LOOKBACK_DAYS} días. Si notas molestias, descansa más.
            </p>
          ) : null}
        </div>
      </div>

      <Sheet open={!!current} onClose={() => setSelected(null)} title={current ? t.muscles[current.muscle] : undefined}>
        {current && detail ? <MuscleSheet status={current} detail={detail} unit={prefs.weightUnit} now={now} /> : null}
      </Sheet>
    </ProgressShell>
  );
}

function MuscleSheet({ status, detail, unit, now }: { status: MuscleStatus; detail: ReturnType<typeof muscleDetail>; unit: WeightUnit; now: Date }) {
  const text = statusText(status, now);
  const pct = status.hoursSince !== null && status.windowHours ? Math.min(1, status.hoursSince / status.windowHours) : 1;
  const tips = detail.recommendations.slice(0, 2);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <RecoveryRing pct={pct} color={STATE[status.state].fill} />
        <div className="min-w-0">
          <p className={cn('text-micro font-semibold tracking-[0.12em] uppercase', STATE[status.state].text)}>{STATE[status.state].label}</p>
          <p className="mt-0.5 text-title font-bold text-text">{text.title}</p>
        </div>
      </div>
      <p className="text-body text-text-2">{text.body}</p>

      <dl className={cn(SURFACE, 'grid grid-cols-3 divide-x divide-border py-3 text-center')}>
        {[
          { label: 'Esta semana', value: `${detail.sessionsThisWeek} ${detail.sessionsThisWeek === 1 ? 'sesión' : 'sesiones'}` },
          { label: 'Último mes', value: `${detail.sessionsThisMonth} ${detail.sessionsThisMonth === 1 ? 'sesión' : 'sesiones'}` },
          { label: 'Series mes', value: Math.round(detail.workingSets30d) },
        ].map((m) => (
          <div key={m.label} className="px-2">
            <dt className="text-micro font-semibold text-text-3">{m.label}</dt>
            <dd className="mt-0.5 font-bold text-text tabular">{m.value}</dd>
          </div>
        ))}
      </dl>

      {detail.trend ? (
        <Link to={`/progreso/ejercicio/${detail.trend.exerciseId}`} className={cn(SURFACE, 'flex items-center gap-3 p-4 active:bg-surface-2')}>
          {detail.trend.last >= detail.trend.first ? <TrendingUp className="size-6 shrink-0 text-success" aria-hidden /> : <TrendingDown className="size-6 shrink-0 text-warning" aria-hidden />}
          <span className="min-w-0 flex-1 text-caption">
            <span className="block font-semibold text-text">{detail.trend.exerciseName}</span>
            <span className="block text-text-2 tabular">
              Fuerza estimada {formatWeight(detail.trend.first, unit)} → {formatWeight(detail.trend.last, unit)}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
        </Link>
      ) : null}

      {tips.length ? (
        <div className="space-y-2">
          {tips.map((r) => (
            <p key={r} className="flex gap-2 text-caption text-text">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              {r}
            </p>
          ))}
        </div>
      ) : null}

      {detail.history.length ? (
        <section>
          <h3 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Últimas veces</h3>
          <ul className={cn(SURFACE, 'divide-y divide-border/70 overflow-hidden')}>
            {detail.history.slice(0, 4).map((h) => (
              <li key={`${h.workoutId}-${h.exerciseId}`}>
                <Link to={`/historial/${h.workoutId}`} className="flex items-center gap-3 px-4 py-3 text-caption active:bg-surface-2">
                  <span className="w-12 shrink-0 text-text-3">{formatDateKey(h.date, 'd MMM')}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold text-text">{h.exerciseName}</span>
                  <span className="shrink-0 text-text-2 tabular">
                    {h.topSet?.weightKg ? `${formatWeight(h.topSet.weightKg, unit)} × ${h.topSet.reps}` : `${h.workingSets} series`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function RecoveryRing({ pct, color }: { pct: number; color: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" aria-hidden>
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="7" />
      <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
    </svg>
  );
}
