import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, History, Moon, Share } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { buildDailyActivity } from '@/domain/activity';
import { todayKey } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { capitalize, formatDateKey } from '@/lib/format';
import { historyService } from '@/services/historyService';
import { Button, EmptyState, IconButton, PageSkeleton } from '@/ui';
import { StartWorkoutSheet } from '@/features/workout/components/StartWorkoutSheet';
import { ShareSheet } from '@/features/share/ShareSheet';
import { monthCard } from '@/features/share/cards';
import { useShareStats } from '@/features/share/useShareStats';
import { useStreak } from '@/features/coach/hooks/useCoach';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { SessionStatusBadge } from '@/features/planner/components/SessionStatusBadge';
import { MonthCalendar } from './components/MonthCalendar';
import { WorkoutCard } from './components/WorkoutCard';
import { ProgressShell } from '@/features/progress/components/ProgressShell';

const ymOf = (d: DateKey) => ({ y: Number(d.slice(0, 4)), m: Number(d.slice(5, 7)) });

/**
 * Historial sin ruido: el mes arriba con dos cifras (entrenos del mes y del año), el calendario con los días entrenados encendidos y, al tocar un día, sus entrenos. Abre en
 * el último día entrenado para que siempre haya algo que ver.
 */
export default function HistoryPage() {
  const data = useLiveQuery(() => historyService.loadAll(), []);
  const prefs = usePreferences();
  const today = todayKey();
  const [params] = useSearchParams();
  const [startOpen, setStartOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const linked = /^\d{4}-\d{2}-\d{2}$/.test(params.get('fecha') ?? '') ? params.get('fecha')! : null;
  const summaries = useMemo(() => (data ? historyService.summarize(data) : []), [data]);
  const activity = useMemo(() => (data ? buildDailyActivity(data.workouts, data.exercises, data.sets, data.sessions, today) : new Map()), [data, today]);
  const done = summaries.filter((x) => x.workout.status === 'completed');
  const lastDay = done.reduce<DateKey | null>((max, x) => (!max || x.workout.date > max ? x.workout.date : max), null);
  const start = linked ?? lastDay ?? today;
  const [ym, setYm] = useState<{ y: number; m: number } | null>(null);
  const [picked, setPicked] = useState<DateKey | null | undefined>(undefined);
  const view = ym ?? ymOf(start);
  const monthPrefix = `${view.y}-${String(view.m).padStart(2, '0')}`;
  const shareData = useShareStats({ from: `${monthPrefix}-01`, to: `${monthPrefix}-31` });
  const streak = useStreak();

  if (!data) return <PageSkeleton />;
  // Hasta que se toque algo, el día abierto es el último entrenado (o el de la URL).
  const selected = picked === undefined ? (linked ?? lastDay) : picked;
  const unit = prefs?.weightUnit ?? 'kg';
  const monthDone = done.filter((x) => x.workout.date.startsWith(monthPrefix));
  const stats = [
    { value: monthDone.length, label: 'entrenos del mes' },
    { value: done.filter((x) => x.workout.date.startsWith(String(view.y))).length, label: `entrenos en ${view.y}` },
  ];
  const daySummaries = selected ? summaries.filter((s) => s.workout.date === selected) : [];
  const daySessions = selected ? data.sessions.filter((s) => s.date === selected && s.status !== 'completed' && s.status !== 'in_progress') : [];
  const shift = (delta: number) => {
    const d = new Date(view.y, view.m - 1 + delta, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() + 1 });
    setPicked(null);
  };

  return (
    <ProgressShell view="history">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:px-0">
        <div className="space-y-4 lg:sticky lg:top-8">
          {/* El mes, una sola vez, con sus dos cifras */}
          <div className="-mt-2 flex items-center justify-between">
            <IconButton label="Mes anterior" size="sm" onClick={() => shift(-1)}>
              <ChevronLeft className="size-5" />
            </IconButton>
            <h2 className="text-headline font-bold text-text">{capitalize(formatDateKey(`${monthPrefix}-01`, "MMMM 'de' yyyy"))}</h2>
            <IconButton label="Mes siguiente" size="sm" onClick={() => shift(1)}>
              <ChevronRight className="size-5" />
            </IconButton>
          </div>
          <dl className="grid grid-cols-2 divide-x divide-border rounded-[22px] border border-border bg-surface/70 py-3.5">
            {stats.map((st) => (
              <div key={st.label} className="px-2 text-center">
                <dd className="text-[1.75rem] leading-none font-bold tracking-[-0.03em] text-text tabular">{st.value}</dd>
                <dt className="mt-1.5 text-micro text-text-3">{st.label}</dt>
              </div>
            ))}
          </dl>
          <div className="rounded-[24px] border border-border bg-surface/70 p-3.5">
            <MonthCalendar year={view.y} month={view.m} activity={activity} selected={selected} onSelect={(d) => setPicked(d === selected ? null : d)} today={today} />
          </div>
        </div>

        <section aria-live="polite" className="space-y-2">
          {summaries.length === 0 ? (
            <EmptyState
              icon={<History className="size-6" />}
              title="Tu historial está vacío"
              description="Cuando completes tu primer entrenamiento aparecerá aquí, con todas sus series."
              actions={<Button onClick={() => setStartOpen(true)}>Entrenar ahora</Button>}
            />
          ) : selected ? (
            <>
              <h3 className="px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{formatDateKey(selected, "EEEE d 'de' MMMM")}</h3>
              {daySummaries.map((s) => (
                <WorkoutCard key={s.workout.id} summary={s} unit={unit} />
              ))}
              {daySessions.map((s) => (
                <Link key={s.id} to={`/plan/sesion/${s.id}`} className="flex items-center justify-between gap-3 rounded-[18px] border border-dashed border-border px-4 py-3">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-text">{s.name}</span>
                    <span className="block text-caption text-text-3">Sesión planificada</span>
                  </span>
                  <SessionStatusBadge status={s.status} overdue={s.status === 'planned' && s.date < today} />
                </Link>
              ))}
              {daySummaries.length === 0 && daySessions.length === 0 ? (
                <p className="flex items-center gap-2.5 rounded-[18px] border border-dashed border-border px-4 py-3.5 text-caption text-text-3">
                  <Moon className="size-4" aria-hidden /> {selected > today ? 'Aún no ha llegado este día.' : 'Día de descanso.'}
                </p>
              ) : null}
            </>
          ) : (
            <p className="px-1 text-center text-caption text-text-3">Toca un día para ver su entreno.</p>
          )}
        </section>
        {/* Compartir, al final: primero se mira el mes. */}
        {monthDone.length ? (
          <Button block variant="secondary" icon={<Share className="size-4" />} onClick={() => setShareOpen(true)} className="lg:col-start-2">
            Compartir mi {formatDateKey(`${monthPrefix}-01`, 'MMMM')}
          </Button>
        ) : null}
      </div>
      <StartWorkoutSheet open={startOpen} onClose={() => setStartOpen(false)} />
      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Compartir tu mes"
        fileName={`athera-${monthPrefix}.png`}
        text="Mi mes de entreno con ATHÉRA. Pruébala:"
        build={() =>
          shareData ? monthCard(view.y, view.m, shareData, monthPrefix === today.slice(0, 7) ? (streak?.current ?? 0) : 0) : null
        }
      />
    </ProgressShell>
  );
}
