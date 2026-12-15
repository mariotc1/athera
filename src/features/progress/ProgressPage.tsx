import { useMemo, useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { daysBetween, todayKey } from '@/domain/dates';
import { exerciseBoard, type BoardEntry, type BoardSection } from '@/domain/exerciseBoard';
import { normalizeText } from '@/domain/exerciseSearch';
import type { TrainingGroup, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatRelativeDays, formatWeight } from '@/lib/format';
import { Button, PageSkeleton } from '@/ui';
import { Mascot } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useAnalyticsData } from './hooks/useAnalytics';
import { ProgressShell } from './components/ProgressShell';

/** En «Recientes» se ven los últimos ejercicios hechos; el resto, por grupo o buscando. */
const RECENT_COUNT = 6;
type View = 'recent' | TrainingGroup;

/** Color del cambio: verde si sube, naranja si baja, neutro si sigue igual o es nuevo. */
const changeTone = (e: BoardEntry) => (e.change !== null && e.change > 0 ? 'text-success' : e.change !== null && e.change < 0 ? 'text-warning' : 'text-text-3');

/**
 * Tus ejercicios, sin listas eternas: una tarjeta con lo que más ha subido, chips por grupo
 * muscular (Recientes por defecto) y una lupa. Cada fila: nombre, la última vez y el cambio en
 * grande, en verde si sube, neutro si sigue igual y naranja si baja.
 */
export default function ProgressPage() {
  const data = useAnalyticsData();
  const prefs = usePreferences();
  const navigate = useNavigate();
  const board = useMemo<BoardSection[] | undefined>(() => (data ? exerciseBoard(data) : undefined), [data]);
  const [view, setView] = useState<View>('recent');
  const [query, setQuery] = useState<string | null>(null);

  if (!board || !prefs) return <PageSkeleton />;
  const unit = prefs.weightUnit;
  const today = todayKey();
  const all = board.flatMap((s) => s.entries).sort((a, b) => b.last.date.localeCompare(a.last.date) || a.name.localeCompare(b.name, 'es'));
  const q = query ? normalizeText(query) : '';
  const shown = q ? all.filter((e) => normalizeText(e.name).includes(q)) : view === 'recent' ? all.slice(0, RECENT_COUNT) : (board.find((s) => s.group === view)?.entries ?? []);
  // Lo que más ha subido (en proporción) entre lo que va a más: el titular de la pantalla.
  const star = all
    .filter((e) => e.status === 'up' && e.change !== null && e.change > 0)
    .map((e) => ({ e, gain: e.trend.length > 1 ? e.trend[e.trend.length - 1]! / Math.max(1, e.trend[0]!) : 1 }))
    .sort((a, b) => b.gain - a.gain)[0]?.e;

  if (all.length === 0) {
    return (
      <ProgressShell view="exercises">
        <section className="mx-5 flex flex-col items-center rounded-[28px] border border-border bg-surface/70 px-6 py-8 text-center lg:mx-0">
          <Mascot mood="thinking" className="size-16" />
          <h2 className="mt-3 text-headline font-bold text-text">Aquí saldrán tus ejercicios</h2>
          <p className="mt-1.5 max-w-xs text-body text-text-2">Cuando entrenes verás cada uno con su peso y si vas a más.</p>
          <Button size="lg" className="mt-6" onClick={() => navigate('/plan')}>
            Ver mi plan
          </Button>
        </section>
      </ProgressShell>
    );
  }

  return (
    <ProgressShell view="exercises">
      <div className="space-y-4 px-5 lg:max-w-2xl lg:px-0">
        {star && !q && view === 'recent' ? <StarCard entry={star} unit={unit} /> : null}

        {/* Chips por grupo (o el buscador, que ocupa su sitio) */}
        <div className="flex items-center gap-2">
          {query === null ? (
            <>
              <div className="scrollbar-none -my-1 flex flex-1 gap-2 overflow-x-auto py-1" role="tablist" aria-label="Grupos">
                {(['recent', ...board.map((s) => s.group)] as View[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={view === v}
                    onClick={() => setView(v)}
                    className={cn('flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-caption font-semibold transition-colors', view === v ? 'bg-accent text-accent-text' : 'bg-surface-2/80 text-text-2')}
                  >
                    {v === 'recent' ? 'Recientes' : t.groups[v]}
                    {v !== 'recent' ? <span className="tabular opacity-60">{board.find((s) => s.group === v)?.entries.length}</span> : null}
                  </button>
                ))}
              </div>
              <button type="button" aria-label="Buscar ejercicio" onClick={() => setQuery('')} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2/80 text-text-2">
                <Search className="size-4" />
              </button>
            </>
          ) : (
            <label className="flex h-10 flex-1 items-center gap-2 rounded-full border border-border bg-surface/70 px-3.5">
              <Search className="size-4 shrink-0 text-text-3" aria-hidden />
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar entre tus ejercicios" aria-label="Buscar ejercicio" className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-3" />
              <button type="button" aria-label="Cerrar búsqueda" onClick={() => setQuery(null)} className="-mr-1 flex size-7 items-center justify-center rounded-full text-text-3">
                <X className="size-4" />
              </button>
            </label>
          )}
        </div>

        {shown.length === 0 ? (
          <p className="py-8 text-center text-caption text-text-3">Ningún ejercicio con ese nombre.</p>
        ) : (
          <ul className="divide-y divide-border/70 overflow-hidden rounded-[24px] border border-border bg-surface/70">
            {shown.map((e) => (
              <li key={e.exerciseId}>
                <ExerciseRow entry={e} unit={unit} today={today} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </ProgressShell>
  );
}

const changeText = (e: BoardEntry, unit: WeightUnit) => {
  if (e.change === null || e.change === 0) return e.status === 'new' ? 'Nuevo' : '=';
  const sign = e.change > 0 ? '+' : '−';
  return e.last.weightKg !== null ? `${sign}${formatWeight(Math.abs(e.change), unit)}` : `${sign}${Math.abs(e.change)} reps`;
};

/** El ejercicio que más ha subido, con su curva: el titular de la pestaña. */
function StarCard({ entry, unit }: { entry: BoardEntry; unit: WeightUnit }) {
  const vals = entry.trend;
  const w = 300;
  const h = 56;
  const min = Math.min(...vals);
  const span = Math.max(...vals) - min || 1;
  const line = vals.map((v, i) => `${(i / Math.max(1, vals.length - 1)) * w},${h - 6 - ((v - min) / span) * (h - 12)}`).join(' ');
  return (
    <Link to={`/progreso/ejercicio/${entry.exerciseId}`} className="relative block overflow-hidden rounded-[24px] border border-accent/30 bg-accent-soft p-4 active:opacity-90">
      <p className="text-micro font-bold tracking-[0.14em] text-accent uppercase">Lo que más ha subido</p>
      <div className="mt-1 flex items-end justify-between gap-3">
        <p className="min-w-0 text-headline leading-tight font-bold text-text">{entry.name}</p>
        <p className="shrink-0 text-[1.625rem] leading-none font-bold tracking-[-0.03em] text-accent tabular">{changeText(entry, unit)}</p>
      </div>
      <p className="mt-0.5 text-caption text-text-2">en sus últimas {vals.length} sesiones</p>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="mt-2 h-14 w-full" aria-hidden>
        <defs>
          <linearGradient id="star-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`0,${h} ${line} ${w},${h}`} fill="url(#star-area)" />
        <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </Link>
  );
}

/** Una fila: nombre y última vez, y el cambio en grande con su color. */
function ExerciseRow({ entry, unit, today }: { entry: BoardEntry; unit: WeightUnit; today: string }) {
  const loaded = entry.last.weightKg !== null;
  const lastText = loaded ? `${formatWeight(entry.last.weightKg!, unit)} × ${entry.last.reps}` : `${entry.last.reps} reps`;
  return (
    <Link to={`/progreso/ejercicio/${entry.exerciseId}`} className="flex items-center gap-3 px-4 py-3 active:bg-surface-2">
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 leading-snug font-semibold text-text">{entry.name}</span>
        <span className="mt-0.5 block truncate text-caption text-text-2 tabular">
          {lastText} · {formatRelativeDays(daysBetween(entry.last.date, today))}
        </span>
      </span>
      <span className={cn('shrink-0 text-right text-headline font-bold tabular', changeTone(entry))}>{changeText(entry, unit)}</span>
      <ChevronRight className="-ml-1 size-4 shrink-0 text-text-3" aria-hidden />
    </Link>
  );
}
