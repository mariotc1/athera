import { useMemo } from 'react';
import { BrainCircuit, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { groupStats, inRange, muscleStats } from '@/domain/analytics';
import { recoveryEstimates } from '@/domain/coach/recoveryEstimates';
import type { InsightCategory } from '@/domain/coach';
import { todayKey, weekStartOf } from '@/domain/dates';
import { t } from '@/i18n/es';
import { formatDecimal } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Badge, Button, Card, CardHeader, EmptyState, InfoTip, PageHeader, PageSkeleton, ProgressRing, SectionTitle } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { HorizontalBars } from '@/features/progress/components/Charts';
import { useCoachInsights, useStreak, useTrainingData } from './hooks/useCoach';
import { InsightCard } from './InsightCard';

const SECTIONS: { key: InsightCategory; title: string }[] = [
  { key: 'recovery', title: 'Recuperación' },
  { key: 'progression', title: 'Progresión' },
  { key: 'balance', title: 'Equilibrio' },
  { key: 'frequency', title: 'Frecuencia' },
  { key: 'consistency', title: 'Constancia' },
];

const STATE_LABEL = {
  recent: { label: 'Estímulo reciente', tone: 'warning' as const },
  recovering: { label: 'Intervalo corto', tone: 'neutral' as const },
  likely_ready: { label: 'Intervalo amplio', tone: 'success' as const },
  no_data: { label: 'Sin datos', tone: 'neutral' as const },
};

export default function CoachPage() {
  const insights = useCoachInsights();
  const data = useTrainingData();
  const prefs = usePreferences();
  const streak = useStreak();
  const navigate = useNavigate();
  const today = todayKey();

  const week = useMemo(() => {
    if (!data || !prefs) return undefined;
    const effort = { rirThreshold: prefs.effectiveRirThreshold, countUnknown: prefs.countUnknownEffortAsEffective, secondaryWeight: prefs.secondaryMuscleWeight };
    const scoped = inRange(data, { from: weekStartOf(today), to: today });
    return {
      groups: groupStats(muscleStats(scoped, effort)).filter((g) => g.workingSets > 0).sort((a, b) => b.effectiveSets - a.effectiveSets),
      sessions: scoped.workouts.length,
      planned: data.sessions.filter((s) => s.weekStart === weekStartOf(today) && ['planned', 'in_progress', 'completed'].includes(s.status)).length,
      recovery: recoveryEstimates(data, effort, prefs.recoveryMultiplier, today, new Date()),
    };
  }, [data, prefs, today]);

  if (!insights || !week || !prefs || !streak) return <PageSkeleton />;
  const hasData = data!.workouts.some((w) => w.status === 'completed');
  const warnings = insights.filter((i) => i.severity === 'warning');

  return (
    <div>
      <PageHeader
        title="Coach"
        subtitle="Análisis de tus datos, calculado en tu dispositivo."
        actions={
          <InfoTip title="Cómo funciona el coach">
            <p>El coach aplica reglas explícitas sobre tus entrenamientos guardados: frecuencia, volumen, proximidad al fallo, energía registrada, récords y sesiones saltadas.</p>
            <p>No usa servicios externos ni inteligencia artificial, y cada observación muestra los datos en los que se basa.</p>
            <p>Las estimaciones de recuperación son orientativas: ATHÉRA no puede saber si un músculo está fisiológicamente recuperado.</p>
          </InfoTip>
        }
      />
      <div className="space-y-6 px-4 lg:px-0">
        {!hasData ? (
          <Card>
            <EmptyState
              icon={<BrainCircuit className="size-6" />}
              title="El coach necesita tus entrenamientos"
              description="Cuando registres algunas sesiones verás aquí observaciones sobre frecuencia, recuperación, progresión y equilibrio, siempre con la evidencia que las respalda."
              actions={<Button onClick={() => navigate('/plan')}>Ir a mi plan</Button>}
            />
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
            <div className="space-y-6">
              {warnings.length ? (
                <section>
                  <SectionTitle>Avisos importantes</SectionTitle>
                  <div className="space-y-2.5">
                    {warnings.map((i) => (
                      <InsightCard key={i.id} insight={i} />
                    ))}
                  </div>
                </section>
              ) : null}
              {SECTIONS.map(({ key, title }) => {
                const list = insights.filter((i) => i.category === key && i.severity !== 'warning');
                if (!list.length) return null;
                return (
                  <section key={key}>
                    <SectionTitle>{title}</SectionTitle>
                    <div className="space-y-2.5">
                      {list.map((i) => (
                        <InsightCard key={i.id} insight={i} />
                      ))}
                    </div>
                  </section>
                );
              })}
              {insights.length === 0 ? (
                <Card className="flex gap-3 p-4">
                  <ShieldCheck className="size-5 shrink-0 text-success" aria-hidden />
                  <p className="text-caption text-text-2">Sin observaciones destacadas: tu frecuencia, volumen y progresión no muestran señales que requieran ajustes ahora mismo.</p>
                </Card>
              ) : null}
            </div>

            <aside className="space-y-6 lg:sticky lg:top-8">
              <Card className="p-4">
                <CardHeader title="Esta semana" />
                <div className="mt-4 flex items-center gap-4">
                  <ProgressRing value={streak.thisWeekActiveDays} max={prefs.weeklyActiveTarget} size={72} tone={streak.thisWeekActiveDays >= prefs.weeklyActiveTarget ? 'success' : 'accent'} label="Días activos esta semana">
                    <span className="tabular text-headline font-bold text-text">{streak.thisWeekActiveDays}/{prefs.weeklyActiveTarget}</span>
                  </ProgressRing>
                  <div className="text-caption text-text-2">
                    <p><span className="font-semibold text-text">{week.sessions}</span> sesiones completadas</p>
                    <p><span className="font-semibold text-text">{week.planned}</span> en el plan de la semana</p>
                    <p>Racha: <span className="font-semibold text-text">{streak.current}</span> {streak.current === 1 ? 'semana' : 'semanas'}</p>
                  </div>
                </div>
                <p className="mt-4 mb-2 text-micro font-semibold tracking-wide text-text-3 uppercase">Series efectivas esta semana</p>
                <HorizontalBars rows={week.groups.map((g) => ({ key: g.group, label: t.groups[g.group], value: g.effectiveSets }))} format={formatDecimal} emptyLabel="Aún no has registrado series esta semana." />
              </Card>

              <Card className="p-4">
                <CardHeader title="Recuperación estimada" subtitle="Tiempo desde el último estímulo frente a una ventana orientativa." />
                {week.recovery.length ? (
                  <ul className="mt-3 space-y-2.5">
                    {week.recovery.slice(0, 10).map((r) => {
                      const s = STATE_LABEL[r.state];
                      const pct = Math.min(1, r.hoursSince / r.windowHours);
                      return (
                        <li key={r.muscle}>
                          <div className="flex items-center justify-between gap-2 text-caption">
                            <span className="font-medium text-text">{t.muscles[r.muscle]}</span>
                            <Badge tone={s.tone}>{s.label}</Badge>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                              <span className={cn('block h-full rounded-full', pct >= 1 ? 'bg-success' : 'bg-accent')} style={{ width: `${pct * 100}%` }} />
                            </span>
                            <span className="tabular w-20 text-right text-micro text-text-3">{r.hoursSince} h / ~{r.windowHours} h</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 text-caption text-text-3">Sin estímulos registrados en los últimos 6 días.</p>
                )}
                <p className="mt-3 text-micro text-text-3">Estimación según tamaño del músculo, series, RIR y energía registrada. No es un diagnóstico.</p>
              </Card>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
