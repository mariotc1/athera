import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, Minus, Share } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { addDaysKey, todayKey } from '@/domain/dates';
import { shouldOfferWeekAsPlan, weekAsPlan } from '@/domain/weekAsPlan';
import { reviewedWeek, weekLabelOf, weeklyReview, type WeeklyReview } from '@/domain/weeklyReview';
import { cn } from '@/lib/cn';
import { formatDateKey, formatDurationShort } from '@/lib/format';
import { Button, HeroGlow, IconButton, PageHeader, PageSkeleton } from '@/ui';
import { ShareSheet } from '@/features/share/ShareSheet';
import { weekCard, weekPhotoGym } from '@/features/share/cards';
import { useShareRings, useShareStats } from '@/features/share/useShareStats';
import { Mascot, type MascotMood } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useActivePlan, useSessionsInRange } from '@/features/planner/hooks/usePlanner';
import { SaveWeekSheet } from '@/features/planner/components/SaveWeekSheet';
import { useTrainingData } from './hooks/useCoach';
import { useWeeklyReviewEntry } from './hooks/useWeeklyReview';
import { weeklyReviewService } from '@/services/weeklyReviewService';

const SURFACE = 'rounded-[24px] border border-border bg-surface/70';
const MOOD: Record<WeeklyReview['tone'], MascotMood> = { great: 'cheer', good: 'happy', short: 'happy', empty: 'idle' };

function Delta({ now, before, unit }: { now: number; before: number | undefined; unit?: string }) {
  if (before === undefined) return null;
  const diff = now - before;
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn('mt-1 flex items-center justify-center gap-0.5 text-micro font-semibold', diff > 0 ? 'text-accent' : 'text-text-3')}>
      <Icon className="size-3" aria-hidden />
      {diff === 0 ? 'igual' : `${diff > 0 ? '+' : ''}${diff}${unit ?? ''}`}
    </span>
  );
}

/**
 * «Tu semana con Atlas»: el veredicto, tus cifras frente a la semana anterior, lo que salió bien,
 * lo que mejorar y un consejo. Si no tienes plan y entrenaste dos días o más, Atlas propone
 * repetir la semana como plan. Se entra desde Inicio (domingo y lunes) o desde Coach.
 */
export default function WeeklyReviewPage() {
  const [params] = useSearchParams();
  const today = todayKey();
  const weekStart = reviewedWeek(params.get('semana'), today);
  const data = useTrainingData();
  const prefs = usePreferences();
  const active = useActivePlan();
  const sessions = useSessionsInRange(weekStart, addDaysKey(weekStart, 6));
  const reduce = useReducedMotion();
  const [saveOpen, setSaveOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const shareData = useShareStats({ from: weekStart, to: addDaysKey(weekStart, 6) });
  const shareRings = useShareRings(weekStart);
  const entry = useWeeklyReviewEntry();

  // Abrir el resumen anunciado lo da por visto: deja de anunciarse hasta que haya un entreno nuevo.
  useEffect(() => {
    if (entry && entry.state !== 'hidden' && entry.weekStart === weekStart) void weeklyReviewService.markSeen(weekStart, entry.workouts);
  }, [entry, weekStart]);

  const review = data && prefs && sessions ? weeklyReview({ data, weekStart, sessions, weeklyActiveTarget: prefs.weeklyActiveTarget }) : undefined;
  const weekSessions = data ? weekAsPlan(data, weekStart) : [];
  if (!review || !active) return <PageSkeleton />;

  const offer = shouldOfferWeekAsPlan({ hasPlan: !!active.plan && active.templates.length > 0, sessions: weekSessions.length });
  const stats = [
    { label: 'Días', value: `${review.days}/${review.target}`, delta: <Delta now={review.days} before={review.previous?.days} /> },
    { label: 'Series', value: String(review.sets), delta: <Delta now={review.sets} before={review.previous?.sets} /> },
    { label: 'Tiempo', value: review.minutes ? formatDurationShort(review.minutes * 60) : '—', delta: <Delta now={review.minutes} before={review.previous?.minutes} unit=" min" /> },
  ];

  return (
    <div className="relative">
      <HeroGlow height={340} />
      <div className="relative pb-6">
        <PageHeader back eyebrow={`${formatDateKey(weekStart, "d 'de' MMM")} – ${formatDateKey(addDaysKey(weekStart, 6), "d 'de' MMM")}`} title={weekLabelOf(weekStart, today)}
          actions={
            review.days ? (
              <IconButton label="Compartir mi semana" onClick={() => setShareOpen(true)}>
                <Share className="size-5" />
              </IconButton>
            ) : null
          }
        />
        <div className="space-y-5 px-5 lg:px-0">
          <section aria-label="Veredicto de Atlas" className="flex items-end gap-3">
            <motion.div initial={reduce ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 360, damping: 18 }}>
              <Mascot mood={MOOD[review.tone]} className="size-16" />
            </motion.div>
            <div className="min-w-0 rounded-[22px] rounded-bl-[6px] bg-surface-2 px-4 py-3">
              <h2 className="text-[1.375rem] leading-[1.15] font-bold tracking-[-0.03em] text-text">{review.headline}</h2>
              <p className="mt-0.5 text-caption text-text-2">{review.next}</p>
            </div>
          </section>

          <dl className={cn(SURFACE, 'grid grid-cols-3 divide-x divide-border py-4')}>
            {stats.map((s) => (
              <div key={s.label} className="min-w-0 px-2 text-center">
                <dt className="text-micro font-semibold tracking-[0.08em] text-text-3 uppercase">{s.label}</dt>
                <dd className="mt-1 text-[1.25rem] leading-none font-bold tracking-[-0.02em] text-text tabular">{s.value}</dd>
                {s.delta}
              </div>
            ))}
          </dl>

          {review.wins.length ? (
            <section aria-label="Lo que salió bien" className={cn(SURFACE, 'p-4')}>
              <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Lo que salió bien</h2>
              <ul className="mt-3 space-y-2.5">
                {review.wins.map((w) => (
                  <li key={w} className="flex gap-2.5 text-body text-text">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-text">
                      <Check className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                    {w}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {review.improve.length ? (
            <section aria-label="Para la próxima" className={cn(SURFACE, 'p-4')}>
              <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Para la próxima</h2>
              <ul className="mt-3 space-y-2.5">
                {review.improve.map((w) => (
                  <li key={w} className="flex gap-2.5 text-body text-text">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning">
                      <ArrowRight className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                    {w}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {offer ? (
            <section aria-label="Repetir esta semana" className="rounded-[24px] border border-accent/30 bg-accent-soft p-4">
              <div className="flex items-start gap-3">
                <Mascot mood="cheer" className="size-10 shrink-0" float={false} />
                <p className="text-body text-text-2">
                  <span className="font-semibold text-text">¿Repetimos esta semana?</span> La guardo como tu plan: cada sesión, el mismo día, todas las semanas.
                </p>
              </div>
              <Button block className="mt-3" onClick={() => setSaveOpen(true)}>
                Guardar como mi plan
              </Button>
            </section>
          ) : null}

        </div>
      </div>
      <SaveWeekSheet open={saveOpen} onClose={() => setSaveOpen(false)} sessions={weekSessions} />
      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Compartir tu semana"
        fileName={`athera-semana-${weekStart}.png`}
        text="Mi semana de entreno con ATHÉRA. Pruébala:"
        build={() => (shareData && prefs ? weekCard(weekStart, shareData, prefs.weeklyActiveTarget, { figure: prefs.bodyFigure ?? 'male' }) : null)}
        photo={() => (shareData && prefs ? weekPhotoGym(weekStart, shareData, prefs.weeklyActiveTarget, shareRings ?? [], prefs.bodyFigure ?? 'male') : null)}
      />
    </div>
  );
}
