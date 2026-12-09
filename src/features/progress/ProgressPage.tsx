import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronRight, Minus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { daysBetween, todayKey } from '@/domain/dates';
import { exerciseBoard, type BoardEntry, type BoardSection } from '@/domain/exerciseBoard';
import type { WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatRelativeDays, formatWeight } from '@/lib/format';
import { Button, PageSkeleton } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useAnalyticsData } from './hooks/useAnalytics';
import { ProgressShell } from './components/ProgressShell';

/** Tus ejercicios por grupo muscular: mejor peso real, la última vez y si vas a más. */
export default function ProgressPage() {
  const data = useAnalyticsData();
  const prefs = usePreferences();
  const navigate = useNavigate();
  const board = useMemo(() => (data ? exerciseBoard(data) : undefined), [data]);

  if (!board || !prefs) return <PageSkeleton />;

  return (
    <ProgressShell view="exercises">
      <div className="px-5 lg:px-0">
        {board.length === 0 ? (
          <section className="flex flex-col items-center rounded-[28px] border border-border bg-surface/70 px-6 py-8 text-center">
            <Mascot mood="thinking" className="size-20" />
            <h2 className="mt-4 text-title font-bold text-text">Aquí verás cuánto levantas</h2>
            <p className="mt-2 max-w-xs text-body text-text-2">Cada ejercicio con tu mejor peso y si vas a más. {MASCOT_NAME} lo calcula solo con lo que registres.</p>
            <Button size="lg" className="mt-6" onClick={() => navigate('/plan')}>
              Ver mi plan
            </Button>
          </section>
        ) : (
          <div className="overflow-hidden rounded-[24px] border border-border bg-surface/70 lg:max-w-2xl">
            {board.map((section, i) => (
              <GroupSection key={section.group} section={section} unit={prefs.weightUnit} first={i === 0} />
            ))}
          </div>
        )}
      </div>
    </ProgressShell>
  );
}

/** Grupos sin actividad en estas semanas empiezan plegados: lo reciente manda. */
const RECENT_DAYS = 14;

function GroupSection({ section, unit, first }: { section: BoardSection; unit: WeightUnit; first: boolean }) {
  const today = todayKey();
  const recent = section.entries.some((e) => daysBetween(e.last.date, today) <= RECENT_DAYS);
  const [open, setOpen] = useState(recent);
  const top = section.entries.reduce((a, b) => ((b.best.weightKg ?? 0) > (a.best.weightKg ?? 0) ? b : a));
  return (
    <section aria-label={t.groups[section.group]} className={cn(!first && 'border-t border-border/70')}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 pt-3.5 pb-2 text-left">
        <span className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{t.groups[section.group]}</span>
        <span className="text-micro text-text-3 tabular">· {section.entries.length}</span>
        {!open ? (
          <span className="ml-auto truncate text-caption text-text-2">
            {top.best.weightKg !== null ? `${top.name} ${formatWeight(top.best.weightKg, unit)}` : top.name}
          </span>
        ) : (
          <span className="ml-auto" />
        )}
        <ChevronDown className={cn('size-4 shrink-0 text-text-3 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open ? (
        <ul className="pb-1.5">
          {section.entries.map((e) => (
            <li key={e.exerciseId}>
              <ExerciseRow entry={e} unit={unit} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ExerciseRow({ entry, unit }: { entry: BoardEntry; unit: WeightUnit }) {
  const loaded = entry.best.weightKg !== null;
  const show = (l: BoardEntry['last']) => (l.weightKg !== null ? `${formatWeight(l.weightKg, unit)} × ${l.reps}` : `${l.reps} reps`);
  const ago = formatRelativeDays(daysBetween(entry.last.date, todayKey()));
  return (
    <Link to={`/progreso/ejercicio/${entry.exerciseId}`} className="flex items-center gap-3 px-4 py-2.5 active:bg-surface-2">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-text">{entry.name}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-caption text-text-2">
          <Trend delta={entry.delta} loaded={loaded} unit={unit} />
          <span className="truncate tabular">
            {show(entry.last)} · {ago}
          </span>
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[1.125rem] leading-none font-bold tracking-[-0.02em] text-text tabular">{loaded ? formatWeight(entry.best.weightKg!, unit) : entry.best.reps}</span>
        <span className="mt-1 block text-micro text-text-3 tabular">{loaded ? `× ${entry.best.reps} · mejor` : 'reps · mejor'}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
    </Link>
  );
}

/** Flecha de tendencia frente a la sesión anterior; texto siempre visible junto al color. */
function Trend({ delta, loaded, unit }: { delta: number | null; loaded: boolean; unit: WeightUnit }) {
  if (delta === null) return null;
  const up = delta > 0;
  const same = delta === 0;
  const Icon = same ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const amount = loaded ? formatWeight(Math.abs(delta), unit) : `${Math.abs(delta)} reps`;
  return (
    <span
      className={cn('inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-px text-micro font-bold tabular', up ? 'bg-success-soft text-success' : same ? 'bg-surface-2 text-text-3' : 'bg-warning/15 text-warning')}
      aria-label={same ? 'Igual que la vez anterior' : `${up ? 'Sube' : 'Baja'} ${amount} frente a la vez anterior`}
    >
      <Icon className="size-3" aria-hidden />
      {same ? '=' : amount}
    </span>
  );
}
