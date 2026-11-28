import { useState } from 'react';
import { BookOpen, CalendarRange, ChevronRight, Moon, Plus, WandSparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { todayKey, weekDays, weekStartOf } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Badge, Card, IconButton, PageHeader, SectionTitle, Skeleton } from '@/ui';
import { useActivePlan, useWeekAnalysis, useWeekSessions } from './hooks/usePlanner';
import { WeekNavigator, WeekStrip } from './components/WeekHeader';
import { SessionCard } from './components/SessionCard';
import { WeeklyAnalysisCard } from './components/WeeklyAnalysisCard';
import { NoPlanCard } from './components/NoPlanCard';
import { AddSessionSheet } from './components/AddSessionSheet';

export default function PlannerPage() {
  const [params, setParams] = useSearchParams();
  const weekStart = params.get('semana') ?? weekStartOf(todayKey());
  const setWeek = (w: DateKey) => setParams(w === weekStartOf(todayKey()) ? {} : { semana: w }, { replace: true });
  const sessions = useWeekSessions(weekStart);
  const active = useActivePlan();
  const analysis = useWeekAnalysis(weekStart, sessions);
  const [addFor, setAddFor] = useState<DateKey | null>(null);
  const today = todayKey();

  const scrollToDay = (d: DateKey) => document.getElementById(`day-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div>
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
      <div className="space-y-5 px-4 lg:px-0">
        <WeekNavigator weekStart={weekStart} onChange={setWeek} />
        {sessions ? <WeekStrip weekStart={weekStart} sessions={sessions} onSelect={scrollToDay} /> : <Skeleton className="h-[68px]" />}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="space-y-5">
            {active && !active.plan && sessions && sessions.length === 0 ? <NoPlanCard /> : null}
            {active?.plan ? (
              <Link to="/plan/semanal" className="flex items-center gap-3 rounded-[18px] border border-border bg-surface px-4 py-3 active:bg-surface-2">
                <CalendarRange className="size-5 shrink-0 text-accent" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold text-text">{active.plan.name}</span>
                    {active.plan.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
                  </span>
                  <span className="block text-caption text-text-2">
                    {t.splits[active.plan.splitType]} · {active.templates.length} {active.templates.length === 1 ? 'sesión' : 'sesiones'} por semana
                  </span>
                </span>
                <span className="text-caption font-semibold text-accent">Editar</span>
                <ChevronRight className="size-4 text-text-3" aria-hidden />
              </Link>
            ) : null}

            {!sessions ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-20" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {weekDays(weekStart).map((d) => {
                  const daySessions = sessions.filter((s) => s.date === d);
                  const isToday = d === today;
                  const isPast = d < today;
                  return (
                    <section key={d} id={`day-${d}`} className="scroll-mt-4">
                      <div className="mb-2 flex items-center justify-between px-1">
                        <h3 className={cn('text-caption font-bold', isToday ? 'text-accent' : 'text-text-2')}>
                          {capitalize(formatDateKey(d, "EEEE d"))}
                          {isToday ? ' · Hoy' : ''}
                        </h3>
                        {!isPast ? (
                          <IconButton label={`Añadir sesión el ${formatDateKey(d)}`} size="sm" onClick={() => setAddFor(d)}>
                            <Plus className="size-4.5" />
                          </IconButton>
                        ) : null}
                      </div>
                      {daySessions.length ? (
                        <div className="space-y-2">
                          {daySessions.map((s) => (
                            <SessionCard key={s.id} session={s} />
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5 rounded-[18px] border border-dashed border-border px-4 py-3.5 text-caption text-text-3">
                          <Moon className="size-4" aria-hidden />
                          Descanso
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-8">
            {analysis ? <WeeklyAnalysisCard analysis={analysis} /> : null}
            <div>
              <SectionTitle>Herramientas</SectionTitle>
              <Card className="divide-y divide-border overflow-hidden">
                <Link to="/plan/asistente" className="flex items-center gap-3 px-4 py-3.5 active:bg-surface-2">
                  <WandSparkles className="size-5 text-accent" aria-hidden />
                  <span className="flex-1 font-medium text-text">Asistente de planificación</span>
                  <ChevronRight className="size-4 text-text-3" aria-hidden />
                </Link>
                <Link to="/ejercicios" className="flex items-center gap-3 px-4 py-3.5 active:bg-surface-2">
                  <BookOpen className="size-5 text-accent" aria-hidden />
                  <span className="flex-1 font-medium text-text">Biblioteca de ejercicios</span>
                  <ChevronRight className="size-4 text-text-3" aria-hidden />
                </Link>
              </Card>
            </div>
          </aside>
        </div>
      </div>
      <AddSessionSheet date={addFor} onClose={() => setAddFor(null)} />
    </div>
  );
}
