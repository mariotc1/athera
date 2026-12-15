import { useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { exerciseProgress } from '@/domain/analytics';
import { daysBetween, todayKey } from '@/domain/dates';
import { loadIncrementKg, nextTargets, TARGET_HINT } from '@/domain/nextTargets';
import { kgToUnit } from '@/domain/units';
import { isWorkingSet } from '@/domain/workoutMetrics';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { capitalize, formatDateKey, formatDecimal, formatRelativeDays, formatWeight } from '@/lib/format';
import { EmptyState, IconButton, PageSkeleton, Segmented } from '@/ui';
import { Mascot } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useExercise } from '@/features/library/hooks/useExercises';
import { useAnalyticsData } from './hooks/useAnalytics';
import { SingleLineChart } from './components/Charts';

type MetricKey = 'load' | 'e1rm' | 'volume' | 'reps';
const SESSIONS_PREVIEW = 4;
const SURFACE = 'rounded-[24px] border border-border bg-surface/70';

/**
 * Un ejercicio de un vistazo: arriba lo que toca superar la próxima vez (y cuándo fue la última);
 * tres cifras (mejor serie real, sesiones y 1RM estimado, siempre marcado como estimado); la
 * gráfica con su métrica; y las sesiones, cada una con sus series en una línea.
 */
export default function ExerciseProgressPage() {
  const { id = '' } = useParams();
  const data = useAnalyticsData();
  const prefs = usePreferences();
  const exercise = useExercise(id);
  const navigate = useNavigate();
  const [metric, setMetric] = useState<MetricKey>('load');
  const [allSessions, setAllSessions] = useState(false);
  const points = useMemo(() => (data ? exerciseProgress(id, data) : undefined), [data, id]);
  const target = useMemo(() => {
    if (!data || !prefs) return null;
    return nextTargets(data, { today: todayKey(), priority: [id], limit: 200, increment: (we, w) => loadIncrementKg(we.snapshot, w, prefs.weightUnit) }).find((x) => x.exerciseId === id) ?? null;
  }, [data, prefs, id]);
  // Series de trabajo de cada sesión, para enseñarlas en una línea.
  const setsBySession = useMemo(() => {
    const map = new Map<string, { weightKg: number | null; reps: number | null }[]>();
    if (!data) return map;
    const weIds = new Map(data.exercises.filter((e) => e.exerciseId === id).map((e) => [e.id, e.workoutId]));
    for (const s of data.sets) {
      const wid = weIds.get(s.workoutExerciseId);
      if (wid && isWorkingSet(s)) map.set(wid, [...(map.get(wid) ?? []), { weightKg: s.weightKg, reps: s.reps }]);
    }
    return map;
  }, [data, id]);

  if (!points || !prefs || exercise === undefined || !data) return <PageSkeleton />;
  const unit = prefs.weightUnit;
  const snapshot = data.exercises.find((e) => e.exerciseId === id)?.snapshot;
  const name = exercise?.nameEs ?? snapshot?.nameEs ?? 'Ejercicio';
  const muscle = (exercise?.primaryMuscles ?? snapshot?.primaryMuscles ?? [])[0];
  const weighted = points.some((p) => p.topWeightKg !== null);
  const last = points[points.length - 1];
  const bestSet = points.reduce<{ w: number; r: number } | null>((b, p) => (p.topWeightKg !== null && (!b || p.topWeightKg > b.w || (p.topWeightKg === b.w && (p.topWeightReps ?? 0) > b.r)) ? { w: p.topWeightKg, r: p.topWeightReps ?? 0 } : b), null);
  const bestReps = Math.max(0, ...points.map((p) => p.maxReps));
  const bestE1rm = points.reduce<number | null>((m, p) => (p.bestE1rm !== null && (m === null || p.bestE1rm > m) ? p.bestE1rm : m), null);
  const options = weighted
    ? ([
        { value: 'load', label: 'Carga' },
        { value: 'e1rm', label: '1RM est.' },
        { value: 'volume', label: 'Volumen' },
      ] as const)
    : null;
  const active: MetricKey = weighted ? metric : 'reps';
  const chartData = points.map((p) => ({
    date: p.date,
    load: p.topWeightKg !== null ? kgToUnit(p.topWeightKg, unit) : null,
    e1rm: p.bestE1rm !== null ? kgToUnit(p.bestE1rm, unit) : null,
    volume: kgToUnit(p.volumeKg, unit),
    reps: p.maxReps,
  }));
  const sessions = [...points].reverse();
  const showTarget = (w: number | null, r: number) => (w !== null ? `${formatWeight(w, unit)} × ${r}` : `${r} reps`);

  return (
    <div>
      {/* Cabecera compacta: volver, nombre a lo ancho (los nombres son largos) y, debajo, la técnica a un toque */}
      <header className="px-2 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3 lg:px-0 lg:pt-8">
        <IconButton label="Volver" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/progreso/ejercicios'))}>
          <ChevronLeft className="size-6" />
        </IconButton>
        <div className="px-3">
          <h1 className="mt-1 text-[1.5rem] leading-[1.15] font-bold tracking-[-0.03em] text-balance text-text">{name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            {exercise ? (
              <Link to={`/ejercicios/${id}`} className="flex h-8 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-caption font-semibold text-accent active:opacity-80">
                <BookOpen className="size-3.5" aria-hidden />
                Ver técnica
              </Link>
            ) : null}
            <p className="text-caption text-text-3">
              {muscle ? t.muscles[muscle] : 'Ejercicio'} · {points.length} {points.length === 1 ? 'sesión' : 'sesiones'}
            </p>
          </div>
        </div>
      </header>

      <div className="space-y-4 px-4 pb-6 lg:max-w-2xl lg:px-0">
        {points.length === 0 ? (
          <EmptyState title="Sin registros todavía" description="Cuando completes series de este ejercicio verás aquí su evolución." />
        ) : (
          <>
            {/* Lo que toca superar */}
            <section className={cn(SURFACE, 'p-4')}>
              <p className="text-micro font-semibold tracking-[0.14em] text-accent uppercase">{target ? 'La próxima vez' : 'Tu última vez'}</p>
              <p className="mt-1 text-[2rem] leading-none font-bold tracking-[-0.04em] text-text tabular">
                {target ? showTarget(target.next.weightKg, target.next.reps) : last ? showTarget(last.topWeightKg, last.topWeightKg !== null ? (last.topWeightReps ?? 0) : last.maxReps) : '—'}
              </p>
              {last ? (
                <p className="mt-2 flex items-center gap-2 text-caption text-text-2">
                  <Mascot mood="happy" className="size-6 shrink-0" float={false} />
                  <span className="min-w-0">
                    {target ? `${capitalize(TARGET_HINT[target.reason])}. ` : ''}Última: {showTarget(last.topWeightKg, last.topWeightKg !== null ? (last.topWeightReps ?? 0) : last.maxReps)} · {formatRelativeDays(daysBetween(last.date, todayKey()))}
                    {target && target.flatSessions >= 3 ? ` · ${target.flatSessions} sesiones sin subir` : ''}
                  </span>
                </p>
              ) : null}
            </section>

            {/* Tres cifras: lo real delante, lo estimado en segundo plano */}
            <dl className={cn(SURFACE, 'grid grid-cols-3 divide-x divide-border py-3 text-center')}>
              <div className="px-2">
                <dd className="text-[1.125rem] leading-tight font-bold text-text tabular">{bestSet ? showTarget(bestSet.w, bestSet.r) : bestReps}</dd>
                <dt className="mt-1 text-micro text-text-3">{bestSet ? 'mejor serie' : 'máx. reps'}</dt>
              </div>
              <div className="px-2">
                <dd className="text-[1.125rem] leading-tight font-bold text-text tabular">{points.length}</dd>
                <dt className="mt-1 text-micro text-text-3">sesiones</dt>
              </div>
              <div className="px-2">
                <dd className="text-[1.125rem] leading-tight font-semibold text-text-2 tabular">{bestE1rm !== null ? formatWeight(Math.round(bestE1rm), unit) : '—'}</dd>
                <dt className="mt-1 text-micro text-text-3">1RM estimado</dt>
              </div>
            </dl>

            {/* Evolución */}
            <section className={cn(SURFACE, 'p-4')}>
              {options ? <Segmented options={options} value={active} onChange={setMetric} size="sm" ariaLabel="Métrica" /> : <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Repeticiones</p>}
              {points.length < 3 ? (
                <p className="py-10 text-center text-caption text-text-3">Con 3 sesiones verás aquí tu tendencia. Llevas {points.length}.</p>
              ) : (
                <div className="mt-3">
                  <SingleLineChart
                    ariaLabel={`Evolución de ${name}`}
                    height={170}
                    data={chartData}
                    xKey="date"
                    dataKey={active}
                    dashed={active === 'e1rm'}
                    format={(v) => (active === 'reps' ? `${v} reps` : active === 'volume' ? `${Math.round(v)} ${unit}` : `${formatDecimal(v)} ${unit}`)}
                    xFormat={(d) => formatDateKey(d, 'd MMM')}
                    labelFormat={(d) => capitalize(formatDateKey(d, "EEEE d 'de' MMMM"))}
                  />
                </div>
              )}
              {active === 'e1rm' ? (
                <p className="mt-2 flex gap-1.5 text-micro text-text-3">
                  <Info className="mt-px size-3 shrink-0" aria-hidden />
                  Estimado con tus series (fórmula de Epley): no es un máximo probado.
                </p>
              ) : null}
            </section>

            {/* Sesiones, cada una en una línea */}
            <section>
              <h2 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Sesiones</h2>
              <ul className={cn(SURFACE, 'divide-y divide-border/70 overflow-hidden')}>
                {(allSessions ? sessions : sessions.slice(0, SESSIONS_PREVIEW)).map((p) => (
                  <li key={p.workoutId}>
                    <Link to={`/historial/${p.workoutId}`} className="flex items-center gap-3 px-4 py-3 active:bg-surface-2">
                      <span className="w-12 shrink-0 text-caption font-semibold text-text-2 tabular">{formatDateKey(p.date, 'd MMM')}</span>
                      <span className="min-w-0 flex-1 truncate text-caption text-text tabular">
                        {(setsBySession.get(p.workoutId) ?? []).map((s) => (s.weightKg ? `${formatDecimal(kgToUnit(s.weightKg, unit))}×${s.reps ?? 0}` : `${s.reps ?? 0}`)).join('  ·  ')}
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
                    </Link>
                  </li>
                ))}
                {sessions.length > SESSIONS_PREVIEW ? (
                  <li>
                    <button type="button" onClick={() => setAllSessions(!allSessions)} className="min-h-11 w-full px-4 text-left text-caption font-semibold text-accent">
                      {allSessions ? 'Ver menos' : `Ver las ${sessions.length} sesiones`}
                    </button>
                  </li>
                ) : null}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
