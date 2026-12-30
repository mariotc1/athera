import { useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { todayKey, weekDays, weekStartOf } from '@/domain/dates';
import { isActiveSession } from '@/domain/scheduling';
import type { DateKey, ScheduledSession } from '@/domain/types';
import { HeroGlow, PageHeader, Skeleton } from '@/ui';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { useActivePlan, useWeekAnalysis, useWeekFreeWorkouts, useWeekSessions } from './hooks/usePlanner';
import { DayPicker } from './components/DayPicker';
import { DayAgenda } from './components/DayAgenda';
import { WeeklyAnalysisCard } from './components/WeeklyAnalysisCard';
import { AddSessionSheet } from './components/AddSessionSheet';
import { PlanStart } from './components/PlanStart';
import { WeekTemplateCard } from './components/WeekTemplateCard';
import { DemoPlanBanner } from './components/DemoPlanBanner';
import { DeloadBanner } from '@/features/deload/DeloadBanner';

/** Día que se abre al entrar en una semana: hoy si cae dentro; si no, el primero con sesión. */
function defaultDay(weekStart: DateKey, sessions: readonly ScheduledSession[] | undefined): DateKey {
  const today = todayKey();
  const days = weekDays(weekStart);
  if (days.includes(today)) return today;
  return days.find((d) => sessions?.some((s) => s.date === d && isActiveSession(s))) ?? days[0]!;
}

/** Acceso a la biblioteca: una mancuerna se entiende mejor que un libro. Solo con semana montada. */
function LibraryLink() {
  return (
    <Link to="/ejercicios" aria-label="Biblioteca de ejercicios" className="flex size-11 items-center justify-center rounded-full border border-border bg-surface/70 text-text-2 active:bg-surface-2">
      <Dumbbell className="size-5" aria-hidden />
    </Link>
  );
}

/**
 * Plan semanal, según la situación. Sin plan: solo las tres opciones para crearlo (con Atlas, a
 * mi manera o ver un ejemplo), sin calendario vacío ni scroll. Con plan: la semana y el día
 * elegido primero; debajo, tu semana tipo (para editarla) y el análisis.
 */
export default function PlannerPage() {
  const [params, setParams] = useSearchParams();
  const weekStart = params.get('semana') ?? weekStartOf(todayKey());
  const sessions = useWeekSessions(weekStart);
  const freeWorkouts = useWeekFreeWorkouts(weekStart);
  const active = useActivePlan();
  const analysis = useWeekAnalysis(weekStart, sessions);
  const exerciseMap = useExerciseMap();
  const [picked, setPicked] = useState<DateKey | null>(null);
  const [addFor, setAddFor] = useState<DateKey | null>(null);

  const selected = picked && weekDays(weekStart).includes(picked) ? picked : defaultDay(weekStart, sessions);
  const setWeek = (w: DateKey) => {
    setPicked(null);
    setParams(w === weekStartOf(todayKey()) ? {} : { semana: w }, { replace: true });
  };

  const loading = !active || !sessions || !freeWorkouts;
  const plan = active?.plan ?? null;
  const hasWeek = !!plan && (active?.templates.length ?? 0) > 0;

  const week =
    sessions && freeWorkouts ? (
      <div className="space-y-5">
        <DayPicker weekStart={weekStart} sessions={sessions} freeWorkouts={freeWorkouts} selected={selected} onSelect={setPicked} onWeekChange={setWeek} />
        <DayAgenda
          date={selected}
          sessions={sessions.filter((s) => s.date === selected)}
          freeWorkouts={freeWorkouts.filter((w) => w.date === selected)}
          exerciseMap={exerciseMap}
          onAdd={setAddFor}
        />
      </div>
    ) : null;

  return (
    <div className="relative">
      <HeroGlow height={360} />
      <div className="relative">
        <PageHeader title="Plan semanal" actions={hasWeek ? <LibraryLink /> : undefined} />
        {loading ? (
          <div className="space-y-5 px-5 lg:px-0">
            <Skeleton className="h-[110px]" />
            <Skeleton className="h-60 rounded-[28px]" />
          </div>
        ) : hasWeek && plan ? (
          <div className="space-y-5 px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6 lg:space-y-0 lg:px-0">
            <div className="space-y-5">
              {plan.isDemo ? <DemoPlanBanner plan={plan} /> : null}
              <DeloadBanner />
              {week}
            </div>
            <aside className="space-y-3 lg:sticky lg:top-8">
              <WeekTemplateCard plan={plan} templates={active.templates} />
              {analysis && analysis.plannedSessions > 0 ? <WeeklyAnalysisCard analysis={analysis} /> : null}
            </aside>
          </div>
        ) : (
          <div className="px-5 lg:mx-auto lg:max-w-xl lg:px-0">
            <PlanStart resume={!!plan} />
          </div>
        )}
      </div>
      <AddSessionSheet date={addFor} onClose={() => setAddFor(null)} />
    </div>
  );
}
