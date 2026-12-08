import { useMemo, useState } from 'react';
import { Activity, CalendarCheck, Scale, ShieldCheck, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { coachHeadline } from '@/domain/atlasBrief';
import { recoveryEstimates } from '@/domain/coach/recoveryEstimates';
import type { InsightCategory } from '@/domain/coach';
import { todayKey } from '@/domain/dates';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Button, HeroGlow, InfoTip, PageHeader, PageSkeleton, SectionTitle } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useCoachInsights, useTrainingData } from './hooks/useCoach';
import { InsightCard } from './InsightCard';

type Filter = 'all' | 'warning' | InsightCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todo' },
  { key: 'warning', label: 'Avisos' },
  { key: 'progression', label: 'Progresión' },
  { key: 'recovery', label: 'Recuperación' },
  { key: 'balance', label: 'Equilibrio' },
  { key: 'frequency', label: 'Frecuencia' },
  { key: 'consistency', label: 'Constancia' },
];

const STATE = {
  recent: { label: 'Reciente', bar: 'bg-warning', text: 'text-warning' },
  recovering: { label: 'Intervalo corto', bar: 'bg-accent', text: 'text-text-2' },
  likely_ready: { label: 'Intervalo amplio', bar: 'bg-success', text: 'text-success' },
  no_data: { label: 'Sin datos', bar: 'bg-surface-3', text: 'text-text-3' },
} as const;

const RECOVERY_PREVIEW = 6;

/** Lo que analizará el coach, para quien aún no tiene datos. */
const TOPICS = [
  { icon: TrendingUp, title: 'Progresión', body: 'Si subes peso o repeticiones en lo comparable.' },
  { icon: Activity, title: 'Recuperación', body: 'Cuánto descansa cada músculo entre sesiones.' },
  { icon: Scale, title: 'Equilibrio', body: 'Grupos olvidados o con exceso de volumen.' },
  { icon: CalendarCheck, title: 'Constancia', body: 'Tu frecuencia frente a tu objetivo semanal.' },
];

export default function CoachPage() {
  const insights = useCoachInsights();
  const data = useTrainingData();
  const prefs = usePreferences();
  const navigate = useNavigate();
  const today = todayKey();
  const [filter, setFilter] = useState<Filter>('all');
  const [allRecovery, setAllRecovery] = useState(false);

  const recovery = useMemo(() => {
    if (!data || !prefs) return undefined;
    const effort = { rirThreshold: prefs.effectiveRirThreshold, countUnknown: prefs.countUnknownEffortAsEffective, secondaryWeight: prefs.secondaryMuscleWeight };
    return recoveryEstimates(data, effort, prefs.recoveryMultiplier, today, new Date());
  }, [data, prefs, today]);

  if (!insights || !recovery || !data) return <PageSkeleton />;
  const hasData = data.workouts.some((w) => w.status === 'completed');
  const headline = coachHeadline(insights, hasData);
  const counts = (f: Filter) => (f === 'all' ? insights.length : f === 'warning' ? insights.filter((i) => i.severity === 'warning').length : insights.filter((i) => i.category === f).length);
  const visible = insights.filter((i) => (filter === 'all' ? true : filter === 'warning' ? i.severity === 'warning' : i.category === filter));
  const shownRecovery = allRecovery ? recovery : recovery.slice(0, RECOVERY_PREVIEW);

  return (
    <div className="relative">
      <HeroGlow height={400} />
      <div className="relative">
        <PageHeader
          title="Coach"
          actions={
            <InfoTip title="Cómo funciona el coach">
              <p>{MASCOT_NAME} aplica reglas explícitas sobre tus entrenamientos guardados: frecuencia, volumen, proximidad al fallo, energía registrada, récords y sesiones saltadas.</p>
              <p>No usa servicios externos ni inteligencia artificial, y cada observación muestra los datos en los que se basa.</p>
              <p>Las estimaciones de recuperación son orientativas: ATHÉRA no puede saber si un músculo está fisiológicamente recuperado.</p>
            </InfoTip>
          }
        />
        <div className="space-y-6 px-5 lg:px-0">
          <section aria-label={`Resumen de ${MASCOT_NAME}`} className="flex items-center gap-4">
            <Mascot mood={headline.mood} className="size-20" />
            <div className="min-w-0">
              <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{MASCOT_NAME} · analizado en tu móvil</p>
              <h2 className="mt-1 text-[1.5rem] leading-[1.1] font-bold tracking-[-0.03em] text-balance text-text">{headline.title}</h2>
              <p className="mt-1 text-caption text-text-2">{headline.body}</p>
            </div>
          </section>

          {!hasData ? (
            <>
              <ul className="grid grid-cols-2 gap-3">
                {TOPICS.map((topic) => (
                  <li key={topic.title} className="rounded-[24px] border border-border bg-surface/70 p-4">
                    <topic.icon className="size-5 text-accent" aria-hidden />
                    <p className="mt-3 font-semibold text-text">{topic.title}</p>
                    <p className="mt-0.5 text-caption text-text-2">{topic.body}</p>
                  </li>
                ))}
              </ul>
              <Button size="lg" block onClick={() => navigate('/plan')}>
                Ir a mi plan
              </Button>
            </>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
              <div className="space-y-4">
                {insights.length ? (
                  <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0" role="tablist" aria-label="Filtrar observaciones">
                    {FILTERS.filter((f) => f.key === 'all' || counts(f.key) > 0).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        role="tab"
                        aria-selected={filter === f.key}
                        onClick={() => setFilter(f.key)}
                        className={cn(
                          'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-caption font-semibold transition-colors',
                          filter === f.key ? 'bg-text text-bg' : 'border border-border bg-surface/70 text-text-2',
                        )}
                      >
                        {f.label}
                        <span className="tabular opacity-60">{counts(f.key)}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="space-y-2.5">
                  {visible.map((i) => (
                    <InsightCard key={i.id} insight={i} />
                  ))}
                </div>
                {insights.length === 0 ? (
                  <p className="flex gap-3 rounded-[24px] border border-border bg-surface/70 p-4 text-caption text-text-2">
                    <ShieldCheck className="size-5 shrink-0 text-success" aria-hidden />
                    Sin observaciones destacadas por ahora. Te avisaré en cuanto vea algo útil en tus datos.
                  </p>
                ) : null}
              </div>

              <aside className="lg:sticky lg:top-8">
                <SectionTitle
                  action={
                    <InfoTip title="Recuperación estimada">
                      <p>Compara el tiempo desde el último estímulo de cada músculo con una ventana orientativa según su tamaño, las series, el RIR y la energía registrada.</p>
                      <p>Es una estimación, no un diagnóstico: ATHÉRA no puede saber si un músculo está recuperado.</p>
                    </InfoTip>
                  }
                >
                  Recuperación estimada
                </SectionTitle>
                {recovery.length ? (
                  <div className="rounded-[24px] border border-border bg-surface/70 p-4">
                    <ul className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                      {shownRecovery.map((r) => {
                        const s = STATE[r.state];
                        const pct = Math.min(1, r.hoursSince / r.windowHours);
                        return (
                          <li key={r.muscle} aria-label={`${t.muscles[r.muscle]}: ${s.label}, ${r.hoursSince} de unas ${r.windowHours} horas`}>
                            <p className="truncate text-caption font-semibold text-text">{t.muscles[r.muscle]}</p>
                            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2">
                              <span className={cn('block h-full rounded-full', s.bar)} style={{ width: `${Math.max(4, pct * 100)}%` }} />
                            </span>
                            <p className="mt-1 flex justify-between text-micro">
                              <span className={s.text}>{s.label}</span>
                              <span className="text-text-3 tabular">
                                {r.hoursSince}/{r.windowHours} h
                              </span>
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                    {recovery.length > RECOVERY_PREVIEW ? (
                      <button type="button" onClick={() => setAllRecovery(!allRecovery)} className="mt-3 min-h-9 text-caption font-semibold text-accent">
                        {allRecovery ? 'Ver menos' : `Ver los ${recovery.length} músculos`}
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <p className="px-1 text-caption text-text-3">Sin estímulos registrados en los últimos 6 días.</p>
                )}
              </aside>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
