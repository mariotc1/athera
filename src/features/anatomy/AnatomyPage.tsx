import { useMemo, useState } from 'react';
import { LEVEL_COLOR } from './levelColors';
import { ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { muscleDetail } from '@/domain/anatomy';
import { BODY_LOOKBACK_DAYS, formatAgo, readyWhen, recoveringMuscles, type MuscleStatus } from '@/domain/bodyStatus';
import type { FatigueLevel } from '@/domain/coach/recoveryEstimates';
import { todayKey } from '@/domain/dates';
import type { MuscleId, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDateKey, formatDecimal, formatWeight } from '@/lib/format';
import { InfoTip, PageSkeleton, Sheet } from '@/ui';
import { Mascot } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useAnalyticsData, useEffortSettings } from '@/features/progress/hooks/useAnalytics';
import { ProgressShell } from '@/features/progress/components/ProgressShell';
import { RotatableBody } from './RotatableBody';
import { useBodyStatus } from './hooks/useBodyStatus';

const SURFACE = 'rounded-[24px] border border-border bg-surface/70';
const RECOVERING_PREVIEW = 4;

type Level = FatigueLevel | 'rested';
/**
 * Cuatro niveles de carga, del más cargado al listo. El color sale de la carga real (series,
 * papel del músculo y esfuerzo), no de haberlo tocado: un roce como secundario no se pinta en rojo.
 */
const LEVEL: Record<Level, { label: string; short: string; color: string }> = {
  high: { label: 'Muy cargado', short: 'Muy cargado', color: LEVEL_COLOR.high },
  moderate: { label: 'Cargado', short: 'Cargado', color: LEVEL_COLOR.moderate },
  light: { label: 'Casi listo', short: 'Casi listo', color: LEVEL_COLOR.light },
  ready: { label: 'Listo', short: 'Listo', color: LEVEL_COLOR.ready },
  rested: { label: 'Descansado', short: 'Descansado', color: 'var(--body-base)' },
};
const LEGEND: FatigueLevel[] = ['high', 'moderate', 'light', 'ready'];
const levelOf = (s: MuscleStatus): Level => s.level ?? 'rested';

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
  const hasHistory = data.workouts.some((w) => w.status === 'completed');
  const current = selected ? status.get(selected)! : null;
  const counts = new Map<Level, number>();
  for (const s of status.values()) counts.set(levelOf(s), (counts.get(levelOf(s)) ?? 0) + 1);
  const fill = (m: MuscleId) => LEVEL[levelOf(status.get(m)!)].color;
  const glow = (m: MuscleId) => {
    const l = levelOf(status.get(m)!);
    return l === 'high' || l === 'moderate';
  };
  const lastReady = recovering[0]?.readyAt;

  return (
    <ProgressShell view="body">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:items-start lg:px-0">
        <section aria-label="Tu cuerpo hoy" className="-mt-3 overflow-x-clip" data-tour="body">
          {/* Leyenda que cuenta: cuántos músculos hay en cada nivel ahora mismo. */}
          <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-micro text-text-2">
            {LEGEND.map((l) => (
              <li key={l} className={cn('flex items-center gap-1.5', !counts.get(l) && 'opacity-45')}>
                <span className="size-2.5 rounded-full" style={{ background: LEVEL[l].color, boxShadow: counts.get(l) ? `0 0 8px ${LEVEL[l].color}` : undefined }} aria-hidden />
                {LEVEL[l].short}
                <span className="font-semibold text-text tabular">{counts.get(l) ?? 0}</span>
              </li>
            ))}
          </ul>
          <RotatableBody className="mx-auto mt-3 max-w-[11.5rem]" fill={fill} glow={glow} selected={selected} onSelect={setSelected} />
        </section>

        <div className="space-y-4">
          {!hasHistory ? (
            <section className={cn(SURFACE, 'flex items-center gap-4 p-4')}>
              <Mascot mood="thinking" className="size-14" float={false} />
              <p className="text-caption text-text-2">Cuando registres un entreno verás aquí cuánto ha cargado cada músculo y cuándo estará listo. Toca cualquier músculo para ver su detalle.</p>
            </section>
          ) : recovering.length ? (
            <section aria-label="En recuperación">
              <div className="mb-2 flex items-baseline justify-between px-1">
                <h2 className="flex items-center gap-1.5 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">
                  En recuperación
                  <InfoTip title="Cómo lo calcula Atlas">
                    <p>Cada serie suma carga al músculo: entera si es el principal, la mitad si es secundario, y más cuanto más dura fue. Si no apuntas el RIR, Atlas compara la serie con tu mejor marca en ese ejercicio: cerca de tu máximo cuenta como casi al fallo.</p>
                    <p>Una sesión dura deja el músculo muy cargado el primer día, cargado el segundo y casi listo después: más tiempo en músculos grandes y con más series. Una serie suelta no lo carga.</p>
                    <p>Es una estimación con tus datos de los últimos {BODY_LOOKBACK_DAYS} días: si notas molestias, descansa más.</p>
                  </InfoTip>
                </h2>
                {lastReady ? <span className="text-micro text-text-3">Todo listo {readyWhen(lastReady, now)}</span> : null}
              </div>
              <ul className={cn(SURFACE, 'divide-y divide-border/70 overflow-hidden')}>
                {(showAll ? recovering : recovering.slice(0, RECOVERING_PREVIEW)).map((s) => (
                  <li key={s.muscle}>
                    <RecoveringRow s={s} onOpen={() => setSelected(s.muscle)} />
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
              <Mascot mood="happy" className="size-12" float={false} />
              <div>
                <p className="font-semibold text-text">Todo listo para entrenar</p>
                <p className="text-caption text-text-2">Ningún músculo arrastra carga de tus últimos entrenos.</p>
              </div>
            </section>
          )}

        </div>
      </div>

      <Sheet open={!!current} onClose={() => setSelected(null)} title={current ? t.muscles[current.muscle] : undefined}>
        {current && detail ? <MuscleSheet status={current} detail={detail} unit={prefs.weightUnit} now={now} /> : null}
      </Sheet>
    </ProgressShell>
  );
}

/** Una fila por músculo en recuperación: su nivel, la barra de lo recorrido y cuánto le falta. */
function RecoveringRow({ s, onOpen }: { s: MuscleStatus; onOpen: () => void }) {
  const lv = LEVEL[levelOf(s)];
  const pct = s.windowHours ? Math.min(1, (s.hoursSince ?? 0) / s.windowHours) : 1;
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-surface-2">
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="truncate font-semibold text-text">{t.muscles[s.muscle]}</span>
          <span className="shrink-0 text-micro font-semibold" style={{ color: lv.color }}>
            {lv.short}
          </span>
        </span>
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2">
          <span className="block h-full rounded-full" style={{ width: `${Math.max(4, pct * 100)}%`, background: lv.color }} />
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[1.0625rem] leading-none font-bold text-text tabular">{Math.max(1, Math.round(s.hoursLeft))} h</span>
        <span className="mt-1 block text-micro text-text-3">faltan</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
    </button>
  );
}

/** Ficha de un músculo: cuánto lleva recuperándose y cuánto le falta, qué lo cargó y su semana. */
function MuscleSheet({ status, detail, unit, now }: { status: MuscleStatus; detail: ReturnType<typeof muscleDetail>; unit: WeightUnit; now: Date }) {
  const level = levelOf(status);
  const lv = LEVEL[level];
  const trained = status.hoursSince !== null && status.windowHours !== null;
  const pct = trained ? Math.min(1, status.hoursSince! / status.windowHours!) : 1;
  const last = status.last;
  const [lo, hi] = detail.weekRange;
  const weekPct = Math.min(1, detail.weekSets / (hi * 1.15));

  const headline = !trained ? 'Descansado' : level === 'ready' ? 'Listo para entrenar' : `Listo ${readyWhen(status.readyAt!, now)}`;
  const sub = !trained
    ? `Sin carga en los últimos ${BODY_LOOKBACK_DAYS} días. Puedes trabajarlo cuando quieras.`
    : level === 'ready'
      ? `Lo cargaste hace ${formatAgo(status.hoursSince!)} y esa carga ya se ha disipado.`
      : `Le faltan unas ${Math.max(1, Math.round(status.hoursLeft))} h de las ${status.windowHours} h que pide esa carga.`;

  return (
    <div className="space-y-4">
      {/* Recuperación: anillo de lo recorrido y cuándo estará listo */}
      <div className="flex items-center gap-4">
        <RecoveryGauge pct={pct} color={lv.color} />
        <div className="min-w-0">
          <p className="text-micro font-bold tracking-[0.14em] uppercase" style={{ color: level === 'rested' ? 'var(--text-3)' : lv.color }}>
            {lv.label}
          </p>
          <p className="mt-0.5 text-[1.375rem] leading-tight font-bold tracking-[-0.02em] text-text first-letter:uppercase">{headline}</p>
          <p className="mt-1 text-caption text-text-2">{sub}</p>
        </div>
      </div>

      {trained && level !== 'ready' ? (
        <div>
          <div className="relative h-2 overflow-hidden rounded-full bg-surface-2">
            <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct * 100}%`, background: `linear-gradient(90deg, ${lv.color}, color-mix(in oklab, ${lv.color} 60%, var(--level-ready)))` }} />
          </div>
          <div className="mt-1.5 flex justify-between text-micro text-text-3 tabular">
            <span>Cargado hace {formatAgo(status.hoursSince!)}</span>
            <span>Listo en {Math.max(1, Math.round(status.hoursLeft))} h</span>
          </div>
        </div>
      ) : null}

      {last ? (
        <section className={cn(SURFACE, 'p-4')}>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Qué lo cargó</h3>
            <Link to={`/historial/${last.lastSession.workoutId}`} className="text-micro font-semibold text-accent">
              {formatDateKey(last.lastSession.date, "EEEE d 'de' MMM")}
            </Link>
          </div>
          <ul className="mt-2.5 space-y-2">
            {last.lastSession.exercises.slice(0, 4).map((e) => (
              <li key={e.exerciseId} className="flex items-center gap-2.5 text-caption">
                <span className="min-w-0 flex-1 truncate font-medium text-text">{e.name}</span>
                <span className="shrink-0 text-text-2 tabular">
                  {e.sets} {e.sets === 1 ? 'serie' : 'series'}
                </span>
                <span className={cn('w-[5.25rem] shrink-0 rounded-full py-0.5 text-center text-micro font-semibold', e.primary ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-text-3')}>
                  {e.primary ? 'Principal' : 'Secundario'}
                </span>
              </li>
            ))}
          </ul>
          {last.lastSession.exercises.length > 4 ? <p className="mt-2 text-micro text-text-3">y {last.lastSession.exercises.length - 4} más</p> : null}
          <p className="mt-3 border-t border-border/70 pt-2.5 text-caption text-text-2">
            Carga de la sesión: <span className="font-semibold text-text tabular">{formatDecimal(last.lastSessionSets)}</span> series duras
            {last.primary ? '' : ' (solo como secundario)'}
            {last.lastSessionSets < 3 ? '. Poca carga: apenas pide descanso.' : '.'}
          </p>
        </section>
      ) : null}

      <section className={cn(SURFACE, 'p-4')}>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Últimos 7 días</h3>
          <span className="text-caption text-text-2 tabular">
            <span className="text-[1.125rem] font-bold text-text">{formatDecimal(Math.round(detail.weekSets * 10) / 10)}</span> series · {detail.weekSessions} {detail.weekSessions === 1 ? 'sesión' : 'sesiones'}
          </span>
        </div>
        {/* Barra con la franja habitual para progresar marcada */}
        <div className="relative mt-3 h-2 rounded-full bg-surface-2">
          <span className="absolute inset-y-0 rounded-full bg-accent/15" style={{ left: `${(lo / (hi * 1.15)) * 100}%`, width: `${((hi - lo) / (hi * 1.15)) * 100}%` }} />
          <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${Math.max(2, weekPct * 100)}%` }} />
        </div>
        <p className="mt-1.5 text-micro text-text-3">
          Para progresar suelen bastar {lo}–{hi} series a la semana
          {detail.weekSets >= lo ? (detail.weekSets > hi ? ': vas por encima, vigila la fatiga.' : ': estás dentro.') : '.'}
        </p>
      </section>

      {detail.trend ? (
        <Link to={`/progreso/ejercicio/${detail.trend.exerciseId}`} className={cn(SURFACE, 'flex items-center gap-3 p-4 active:bg-surface-2')}>
          {detail.trend.last >= detail.trend.first ? <TrendingUp className="size-5 shrink-0 text-success" aria-hidden /> : <TrendingDown className="size-5 shrink-0 text-warning" aria-hidden />}
          <span className="min-w-0 flex-1 text-caption">
            <span className="block truncate font-semibold text-text">{detail.trend.exerciseName}</span>
            <span className="block text-text-2 tabular">
              Fuerza estimada {formatWeight(detail.trend.first, unit)} → {formatWeight(detail.trend.last, unit)}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
        </Link>
      ) : null}

    </div>
  );
}

/** Anillo de recuperación con el porcentaje recorrido en el centro. */
function RecoveryGauge({ pct, color }: { pct: number; color: string }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 96 96" className="size-full -rotate-90 overflow-visible" aria-hidden>
        <circle cx="48" cy="48" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="7" />
        <circle cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[1.25rem] leading-none font-bold text-text tabular">{Math.round(pct * 100)}%</span>
        <span className="mt-1 text-[0.5625rem] tracking-[0.02em] text-text-3">recuperado</span>
      </span>
    </div>
  );
}
