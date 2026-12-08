import { useState } from 'react';
import { BookOpen, CalendarRange, ChevronRight, WandSparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { todayKey, weekDays, weekStartOf } from '@/domain/dates';
import { isActiveSession } from '@/domain/scheduling';
import type { DateKey, ScheduledSession } from '@/domain/types';
import { t } from '@/i18n/es';
import { Badge, HeroGlow, PageHeader, Skeleton } from '@/ui';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { useActivePlan, useWeekAnalysis, useWeekFreeWorkouts, useWeekSessions } from './hooks/usePlanner';
import { DayPicker } from './components/DayPicker';
import { DayAgenda } from './components/DayAgenda';
import { WeeklyAnalysisCard } from './components/WeeklyAnalysisCard';
import { NoPlanCard } from './components/NoPlanCard';
import { AddSessionSheet } from './components/AddSessionSheet';

/** Día que se abre al entrar en una semana: hoy si cae dentro; si no, el primero con sesión. */
function defaultDay(weekStart: DateKey, sessions: readonly ScheduledSession[] | undefined): DateKey {
  const today = todayKey();
  const days = weekDays(weekStart);
  if (days.includes(today)) return today;
  return days.find((d) => sessions?.some((s) => s.date === d && isActiveSession(s))) ?? days[0]!;
}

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

  return (
    <div className="relative">
      <HeroGlow height={360} />
      <div className="relative">
        <PageHeader
          title="Plan"
          actions={
            <>
              <Link to="/ejercicios" aria-label="Biblioteca de ejercicios" className="flex size-11 items-center justify-center rounded-[13px] text-text-2 hover:bg-surface-2">
                <BookOpen className="size-5" />
              </Link>
              <Link to="/plan/asistente" aria-label="Asistente de planificación" className="flex size-11 items-center justify-center rounded-[13px] bg-accent-soft text-accent">
                <WandSparkles className="size-5" />
              </Link>
            </>
          }
        />
        <div className="space-y-5 px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6 lg:space-y-0 lg:px-0">
          <div className="space-y-5">
            {sessions && freeWorkouts ? (
              <DayPicker weekStart={weekStart} sessions={sessions} freeWorkouts={freeWorkouts} selected={selected} onSelect={setPicked} onWeekChange={setWeek} />
            ) : (
              <Skeleton className="h-[110px]" />
            )}
            {active && !active.plan && sessions && sessions.length === 0 ? <NoPlanCard /> : null}
            {sessions && freeWorkouts ? (
              <DayAgenda
                date={selected}
                sessions={sessions.filter((s) => s.date === selected)}
                freeWorkouts={freeWorkouts.filter((w) => w.date === selected)}
                exerciseMap={exerciseMap} onAdd={setAddFor} />
            ) : (
              <Skeleton className="h-60 rounded-[28px]" />
            )}
          </div>

          <aside className="space-y-3 lg:sticky lg:top-8">
            {active?.plan ? (
              <Link to="/plan/semanal" className="flex items-center gap-3 rounded-[20px] border border-border bg-surface/70 px-4 py-3.5 active:bg-surface-2">
                <CalendarRange className="size-5 shrink-0 text-accent" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold text-text">{active.plan.name}</span>
                    {active.plan.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
                  </span>
                  <span className="block truncate text-caption text-text-2">
                    {t.splits[active.plan.splitType]} · {active.templates.length} {active.templates.length === 1 ? 'sesión' : 'sesiones'} por semana
                  </span>
                </span>
                <span className="text-caption font-semibold text-accent">Editar</span>
                <ChevronRight className="size-4 text-text-3" aria-hidden />
              </Link>
            ) : null}
            {analysis && analysis.plannedSessions > 0 ? <WeeklyAnalysisCard analysis={analysis} /> : null}
          </aside>
        </div>
      </div>
      <AddSessionSheet date={addFor} onClose={() => setAddFor(null)} />
    </div>
  );
}
