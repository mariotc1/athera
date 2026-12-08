import { useState } from 'react';
import { Activity, CalendarCheck, ChevronRight, PersonStanding, Scale, ShieldCheck, TrendingUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { coachHeadline } from '@/domain/atlasBrief';
import { readyWhen, recoveringMuscles } from '@/domain/bodyStatus';
import type { InsightCategory } from '@/domain/coach';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Button, HeroGlow, InfoTip, PageHeader, PageSkeleton } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { useBodyStatus } from '@/features/anatomy/hooks/useBodyStatus';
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
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');

  if (!insights || !data) return <PageSkeleton />;
  const hasData = data.workouts.some((w) => w.status === 'completed');
  const headline = coachHeadline(insights, hasData);
  const counts = (f: Filter) => (f === 'all' ? insights.length : f === 'warning' ? insights.filter((i) => i.severity === 'warning').length : insights.filter((i) => i.category === f).length);
  const visible = insights.filter((i) => (filter === 'all' ? true : filter === 'warning' ? i.severity === 'warning' : i.category === filter));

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
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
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

              <aside className="order-first lg:sticky lg:top-8 lg:order-none">
                <BodyTodayCard />
              </aside>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Resumen del cuerpo: quién se recupera y cuándo estará listo; el detalle vive en Progreso. */
function BodyTodayCard() {
  const status = useBodyStatus();
  if (!status) return null;
  const recovering = recoveringMuscles(status);
  const now = new Date();
  return (
    <Link to="/progreso" className="block rounded-[24px] border border-border bg-surface/70 p-4 active:bg-surface-2">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <PersonStanding className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tu cuerpo hoy</span>
          <span className="block font-semibold text-text">{recovering.length ? `${recovering.length} ${recovering.length === 1 ? 'músculo se recupera' : 'músculos se recuperan'}` : 'Todo listo para entrenar'}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
      </div>
      {recovering.length ? (
        <ul className="mt-3 space-y-1.5 text-caption">
          {recovering.slice(0, 3).map((r) => (
            <li key={r.muscle} className="flex justify-between gap-3">
              <span className="truncate text-text">{t.muscles[r.muscle]}</span>
              <span className="shrink-0 text-text-2">listo {readyWhen(r.readyAt!, now)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </Link>
  );
}
