import { useMemo, useState } from 'react';
import { Clock, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { heatLevel, muscleDetail, muscleHeat, type MuscleDetail } from '@/domain/anatomy';
import { addDaysKey, todayKey } from '@/domain/dates';
import { BACK_MUSCLES, FRONT_MUSCLES } from './assets/bodyMap';
import { MUSCLE_IDS, type MuscleId, type WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey, formatDecimal, formatRelativeDays, formatWeight } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Badge, PageSkeleton, Segmented, Sheet } from '@/ui';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useAnalyticsData, useEffortSettings } from '@/features/progress/hooks/useAnalytics';
import { ProgressShell } from '@/features/progress/components/ProgressShell';
import { BodyMap } from './BodyMap';

const BACK_ONLY = new Set<MuscleId>(BACK_MUSCLES.map((m) => m.muscle).filter((m) => !FRONT_MUSCLES.some((f) => f.muscle === m)));

const RECOVERY_LABEL = {
  recent: { label: 'Estímulo reciente', tone: 'warning' as const },
  recovering: { label: 'Intervalo corto', tone: 'neutral' as const },
  likely_ready: { label: 'Intervalo amplio', tone: 'success' as const },
  no_data: { label: 'Sin datos', tone: 'neutral' as const },
};

const SURFACE = 'rounded-[24px] border border-border bg-surface/70';

export default function AnatomyPage() {
  const data = useAnalyticsData();
  const effort = useEffortSettings();
  const prefs = usePreferences();
  const isDesktop = useIsDesktop();
  const today = todayKey();
  const [view, setView] = useState<'front' | 'back'>('front');
  const [days, setDays] = useState<'7' | '30'>('7');
  const [selected, setSelected] = useState<MuscleId | null>(null);

  const heat = useMemo(() => (data && effort ? muscleHeat(data, effort, addDaysKey(today, -(Number(days) - 1)), today) : undefined), [data, effort, days, today]);
  const detail = useMemo(
    () => (selected && data && effort && prefs ? muscleDetail(selected, data, effort, today, new Date(), prefs.recoveryMultiplier) : null),
    [selected, data, effort, prefs, today],
  );

  if (!heat || !prefs) return <PageSkeleton />;
  const max = Math.max(0, ...heat.values());
  const fill = (m: MuscleId) => `var(--heat-${heatLevel(heat.get(m) ?? 0, max)})`;
  const select = (m: MuscleId) => {
    setSelected(m);
    if (!isDesktop && BACK_ONLY.has(m) && view === 'front') setView('back');
  };
  const worked = MUSCLE_IDS.filter((m) => (heat.get(m) ?? 0) > 0).sort((a, b) => heat.get(b)! - heat.get(a)!);
  const idle = MUSCLE_IDS.filter((m) => !(heat.get(m) ?? 0));

  return (
    <ProgressShell view="body">
      <div className="grid gap-5 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:px-0">
        <div className="space-y-5">
          <section aria-label="Mapa muscular" className={cn(SURFACE, 'p-4')}>
            <div className="flex gap-2">
              {!isDesktop ? (
                <Segmented options={[{ value: 'front', label: 'Delante' }, { value: 'back', label: 'Detrás' }]} value={view} onChange={setView} size="sm" ariaLabel="Vista" />
              ) : null}
              <Segmented options={[{ value: '7', label: '7 días' }, { value: '30', label: '30 días' }]} value={days} onChange={setDays} size="sm" ariaLabel="Periodo" className={isDesktop ? '' : 'max-w-[11rem]'} />
            </div>
            <div className={cn('mx-auto mt-4 grid gap-4', isDesktop ? 'max-w-md grid-cols-2' : 'max-w-[11.5rem]')}>
              {(isDesktop ? (['front', 'back'] as const) : [view]).map((v) => (
                <div key={v}>
                  <BodyMap view={v} fill={fill} selected={selected} onSelect={select} className="h-auto w-full" />
                  {isDesktop ? <p className="mt-2 text-center text-caption font-semibold text-text-3">{v === 'front' ? 'Delante' : 'Detrás'}</p> : null}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-center gap-1.5 text-micro text-text-3">
              Sin trabajo
              {[0, 1, 2, 3, 4].map((l) => (
                <span key={l} className="size-3 rounded-[4px]" style={{ background: `var(--heat-${l})` }} />
              ))}
              Más series efectivas
            </div>
            <p className="mt-2 text-center text-caption text-text-2">Toca un músculo para ver su historial real.</p>
          </section>

          <section aria-label="Músculos trabajados">
            <h2 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Series efectivas · {days} días</h2>
            {worked.length ? (
              <ul className={cn(SURFACE, 'divide-y divide-border/70 overflow-hidden')}>
                {worked.map((m) => {
                  const v = heat.get(m)!;
                  return (
                    <li key={m}>
                      <button
                        type="button"
                        onClick={() => select(m)}
                        aria-pressed={selected === m}
                        className={cn('grid w-full grid-cols-[7.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 px-4 py-3 text-left text-caption', selected === m ? 'bg-surface-2' : 'active:bg-surface-2')}
                      >
                        <span className="truncate font-semibold text-text">{t.muscles[m]}</span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                          <span className="block h-full rounded-full bg-accent" style={{ width: `${(v / max) * 100}%` }} />
                        </span>
                        <span className="text-right font-semibold text-text-2 tabular">{formatDecimal(v)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={cn(SURFACE, 'px-4 py-3.5 text-caption text-text-3')}>Sin series registradas en estos días.</p>
            )}
            {idle.length && worked.length ? (
              <p className="mt-3 px-1 text-caption text-text-3">
                Sin trabajo:{' '}
                {idle.map((m, i) => (
                  <span key={m}>
                    <button type="button" onClick={() => select(m)} className="font-medium text-text-2 underline-offset-2 active:underline">
                      {t.muscles[m]}
                    </button>
                    {i < idle.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </p>
            ) : null}
          </section>
        </div>

        {isDesktop ? (
          <aside className="lg:sticky lg:top-8" aria-live="polite">
            {detail ? (
              <MuscleDetailView detail={detail} unit={prefs.weightUnit} />
            ) : (
              <p className={cn(SURFACE, 'p-5 text-center text-caption text-text-2')}>Selecciona un músculo en la figura o en la lista para ver cuándo lo entrenaste, su volumen, sus ejercicios y su tendencia.</p>
            )}
          </aside>
        ) : (
          <Sheet open={!!detail} onClose={() => setSelected(null)} title={detail ? t.muscles[detail.muscle] : undefined}>
            {detail ? <MuscleDetailView detail={detail} unit={prefs.weightUnit} inSheet /> : null}
          </Sheet>
        )}
      </div>
    </ProgressShell>
  );
}

function MuscleDetailView({ detail, unit, inSheet }: { detail: MuscleDetail; unit: WeightUnit; inSheet?: boolean }) {
  const stats = [
    { label: 'Sesiones esta semana', value: detail.sessionsThisWeek },
    { label: 'Sesiones 30 días', value: detail.sessionsThisMonth },
    { label: 'Series 30 días', value: formatDecimal(detail.workingSets30d) },
    { label: 'Efectivas 30 días', value: formatDecimal(detail.effectiveSets30d) },
  ];
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {inSheet ? null : <h2 className="text-title font-bold text-text">{t.muscles[detail.muscle]}</h2>}
          <p className="text-caption text-text-2">
            {detail.lastTrained ? `Último entreno: ${formatDateKey(detail.lastTrained, "d 'de' MMMM")} (${formatRelativeDays(detail.daysSince ?? 0)})` : 'Sin entrenamientos registrados'}
          </p>
        </div>
        <Badge tone={RECOVERY_LABEL[detail.recovery].tone}>{RECOVERY_LABEL[detail.recovery].label}</Badge>
      </div>

      <dl className={cn(SURFACE, 'grid grid-cols-2 gap-x-4 gap-y-3 p-4')}>
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-micro font-semibold tracking-[0.06em] text-text-3 uppercase">{s.label}</dt>
            <dd className="mt-0.5 text-headline font-bold text-text tabular">{s.value}</dd>
          </div>
        ))}
      </dl>

      {detail.hoursSince !== null && detail.windowHours !== null ? (
        <p className="flex gap-2 px-1 text-caption text-text-2">
          <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
          Han pasado {detail.hoursSince} h desde el último estímulo; la ventana orientativa es de unas {detail.windowHours} h. No indica si el músculo está recuperado.
        </p>
      ) : null}

      {detail.trend ? (
        <Link to={`/progreso/ejercicio/${detail.trend.exerciseId}`} className={cn(SURFACE, 'flex items-center gap-3 p-4 active:bg-surface-2')}>
          {detail.trend.last >= detail.trend.first ? <TrendingUp className="size-6 shrink-0 text-success" aria-hidden /> : <TrendingDown className="size-6 shrink-0 text-warning" aria-hidden />}
          <span className="min-w-0 flex-1 text-caption">
            <span className="block font-semibold text-text">Tendencia · {detail.trend.exerciseName}</span>
            <span className="block text-text-2 tabular">
              1RM estimado {formatWeight(detail.trend.first, unit)} → {formatWeight(detail.trend.last, unit)} en {detail.trend.sessions} sesiones
            </span>
          </span>
          <span className="text-caption font-semibold text-accent">Ver</span>
        </Link>
      ) : null}

      {detail.recommendations.length ? (
        <div className="space-y-2 px-1">
          {detail.recommendations.map((r) => (
            <p key={r} className="flex gap-2 text-caption text-text">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              {r}
            </p>
          ))}
        </div>
      ) : null}

      {detail.history.length ? (
        <section>
          <h3 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Ejercicios recientes</h3>
          <ul className={cn(SURFACE, 'divide-y divide-border/70 overflow-hidden')}>
            {detail.history.map((h) => (
              <li key={`${h.workoutId}-${h.exerciseId}`}>
                <Link to={`/historial/${h.workoutId}`} className="flex items-center gap-3 px-4 py-3 text-caption active:bg-surface-2">
                  <span className="w-12 shrink-0 text-text-2">{formatDateKey(h.date, 'd MMM')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-text">{h.exerciseName}</span>
                    <span className="block text-text-3 tabular">
                      {h.workingSets} series
                      {h.topSet?.weightKg ? ` · mejor ${formatWeight(h.topSet.weightKg, unit)} × ${h.topSet.reps}` : h.topSet?.reps ? ` · mejor ${h.topSet.reps} reps` : ''}
                    </span>
                  </span>
                  <Badge tone={h.role === 'primary' ? 'accent' : 'neutral'}>{h.role === 'primary' ? 'Principal' : 'Secundario'}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
