import { useMemo, useState } from 'react';
import { Clock, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { heatLevel, muscleDetail, muscleHeat } from '@/domain/anatomy';
import { addDaysKey, todayKey } from '@/domain/dates';
import { BACK_MUSCLES, FRONT_MUSCLES } from './assets/bodyMap';
import { MUSCLE_IDS, type MuscleId } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey, formatDecimal, formatRelativeDays, formatWeight } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Badge, Card, Chip, Metric, PageHeader, PageSkeleton, SectionTitle, Segmented } from '@/ui';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useAnalyticsData, useEffortSettings } from '@/features/progress/hooks/useAnalytics';
import { BodyMap } from './BodyMap';

const BACK_ONLY = new Set<MuscleId>(BACK_MUSCLES.map((m) => m.muscle).filter((m) => !FRONT_MUSCLES.some((f) => f.muscle === m)));

const RECOVERY_LABEL = {
  recent: { label: 'Estímulo reciente', tone: 'warning' as const },
  recovering: { label: 'Intervalo corto', tone: 'neutral' as const },
  likely_ready: { label: 'Intervalo amplio', tone: 'success' as const },
  no_data: { label: 'Sin datos', tone: 'neutral' as const },
};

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
    if (!isDesktop) window.setTimeout(() => document.getElementById('muscle-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };
  const unit = prefs.weightUnit;

  return (
    <div>
      <PageHeader back="/progreso" title="Anatomía" subtitle="Toca un músculo para ver su historial real." />
      <div className="grid gap-5 px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:px-0">
        <div className="space-y-4">
          <div className="flex gap-2">
            {!isDesktop ? (
              <Segmented options={[{ value: 'front', label: 'Anterior' }, { value: 'back', label: 'Posterior' }]} value={view} onChange={setView} size="sm" ariaLabel="Vista" />
            ) : null}
            <Segmented options={[{ value: '7', label: '7 días' }, { value: '30', label: '30 días' }]} value={days} onChange={setDays} size="sm" ariaLabel="Periodo" className={isDesktop ? '' : 'max-w-[11rem]'} />
          </div>
          <Card className="p-4">
            <div className={cn('mx-auto grid gap-4', isDesktop ? 'max-w-md grid-cols-2' : 'max-w-[15rem]')}>
              {(isDesktop ? (['front', 'back'] as const) : [view]).map((v) => (
                <div key={v}>
                  <BodyMap view={v} fill={fill} selected={selected} onSelect={select} className="h-auto w-full" />
                  {isDesktop ? <p className="mt-2 text-center text-caption font-semibold text-text-3">{v === 'front' ? 'Anterior' : 'Posterior'}</p> : null}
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
          </Card>
          <div>
            <SectionTitle>Músculos</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {MUSCLE_IDS.map((m) => (
                <Chip key={m} selected={selected === m} onClick={() => select(m)}>
                  {t.muscles[m]}
                  {(heat.get(m) ?? 0) > 0 ? <span className="tabular ml-0.5 opacity-70">{formatDecimal(heat.get(m)!)}</span> : null}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <aside id="muscle-detail" className="scroll-mt-4 lg:sticky lg:top-8" aria-live="polite">
          {!detail ? (
            <Card className="p-5 text-center text-caption text-text-2">Selecciona un músculo en la figura o en la lista para ver cuándo lo entrenaste, su volumen, sus ejercicios y su tendencia.</Card>
          ) : (
            <div className="space-y-4">
              <Card className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-title font-bold text-text">{t.muscles[detail.muscle]}</h2>
                    <p className="text-caption text-text-2">
                      {detail.lastTrained ? `Último entreno: ${formatDateKey(detail.lastTrained, "d 'de' MMMM")} (${formatRelativeDays(detail.daysSince ?? 0)})` : 'Sin entrenamientos registrados'}
                    </p>
                  </div>
                  <Badge tone={RECOVERY_LABEL[detail.recovery].tone}>{RECOVERY_LABEL[detail.recovery].label}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <Metric size="sm" label="Sesiones semana" value={detail.sessionsThisWeek} />
                  <Metric size="sm" label="Sesiones 30 días" value={detail.sessionsThisMonth} />
                  <Metric size="sm" label="Series 30 días" value={formatDecimal(detail.workingSets30d)} />
                  <Metric size="sm" label="Efectivas 30 d" value={formatDecimal(detail.effectiveSets30d)} />
                </div>
                {detail.hoursSince !== null && detail.windowHours !== null ? (
                  <p className="mt-4 flex gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-caption text-text-2">
                    <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                    Han pasado {detail.hoursSince} h desde el último estímulo. Ventana orientativa estimada: ~{detail.windowHours} h. No indica si el músculo está recuperado.
                  </p>
                ) : null}
              </Card>

              {detail.trend ? (
                <Card className="flex items-center gap-3 p-4">
                  {detail.trend.last >= detail.trend.first ? <TrendingUp className="size-6 text-success" aria-hidden /> : <TrendingDown className="size-6 text-warning" aria-hidden />}
                  <div className="min-w-0 flex-1 text-caption">
                    <p className="font-semibold text-text">Tendencia de fuerza · {detail.trend.exerciseName}</p>
                    <p className="tabular text-text-2">
                      1RM estimado {formatWeight(detail.trend.first, unit)} → {formatWeight(detail.trend.last, unit)} en {detail.trend.sessions} sesiones (8 semanas)
                    </p>
                  </div>
                  <Link to={`/progreso/ejercicio/${detail.trend.exerciseId}`} className="text-caption font-semibold text-accent">Ver</Link>
                </Card>
              ) : null}

              {detail.recommendations.length ? (
                <Card className="space-y-2 p-4">
                  {detail.recommendations.map((r) => (
                    <p key={r} className="flex gap-2 text-caption text-text">
                      <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                      {r}
                    </p>
                  ))}
                </Card>
              ) : null}

              {detail.history.length ? (
                <section>
                  <SectionTitle>Ejercicios recientes</SectionTitle>
                  <Card className="divide-y divide-border overflow-hidden">
                    {detail.history.map((h) => (
                      <Link key={`${h.workoutId}-${h.exerciseId}`} to={`/historial/${h.workoutId}`} className="flex items-center gap-3 px-4 py-3 text-caption active:bg-surface-2">
                        <span className="w-14 shrink-0 text-text-2">{formatDateKey(h.date, 'd MMM')}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-text">{h.exerciseName}</span>
                          <span className="tabular block text-text-3">
                            {h.workingSets} series
                            {h.topSet?.weightKg ? ` · mejor ${formatWeight(h.topSet.weightKg, unit)} × ${h.topSet.reps}` : h.topSet?.reps ? ` · mejor ${h.topSet.reps} reps` : ''}
                          </span>
                        </span>
                        <Badge tone={h.role === 'primary' ? 'accent' : 'neutral'}>{h.role === 'primary' ? 'Principal' : 'Secundario'}</Badge>
                      </Link>
                    ))}
                  </Card>
                </section>
              ) : null}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
