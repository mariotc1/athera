import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { daysBetween, todayKey } from '@/domain/dates';
import { exerciseBoard, type BoardEntry } from '@/domain/exerciseBoard';
import { normalizeText } from '@/domain/exerciseSearch';
import type { WeightUnit } from '@/domain/types';
import { cn } from '@/lib/cn';
import { formatRelativeDays, formatWeight } from '@/lib/format';
import { Button, PageSkeleton } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useAnalyticsData } from './hooks/useAnalytics';
import { ProgressShell } from './components/ProgressShell';

/** Lo hecho en estas semanas va arriba; lo anterior, plegado. */
const RECENT_DAYS = 21;
type Filter = 'all' | 'up' | 'stalled';

const STATUS: Record<BoardEntry['status'], { label: string; color: string; pill: string }> = {
  up: { label: 'A más', color: 'var(--success)', pill: 'bg-success-soft text-success' },
  stalled: { label: 'Estancado', color: 'var(--warning)', pill: 'bg-warning-soft text-warning' },
  down: { label: 'A menos', color: 'var(--warning)', pill: 'bg-warning-soft text-warning' },
  new: { label: 'Nuevo', color: 'var(--text-3)', pill: 'bg-surface-2 text-text-3' },
};

/**
 * Tus ejercicios sin scroll infinito: arriba, cuántos van a más y cuántos están estancados (y
 * tocarlos filtra); una lupa para buscar; y una fila por ejercicio con la última vez, la mini
 * gráfica de sus últimas sesiones y el cambio. Lo reciente arriba, lo antiguo plegado.
 */
export default function ProgressPage() {
  const data = useAnalyticsData();
  const prefs = usePreferences();
  const navigate = useNavigate();
  const all = useMemo(() => (data ? exerciseBoard(data).flatMap((s) => s.entries) : undefined), [data]);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState<string | null>(null);
  const [showOld, setShowOld] = useState(false);

  if (!all || !prefs) return <PageSkeleton />;
  const today = todayKey();
  const counts = { all: all.length, up: all.filter((e) => e.status === 'up').length, stalled: all.filter((e) => e.status === 'stalled').length };
  const q = query ? normalizeText(query) : '';
  const shown = all
    .filter((e) => filter === 'all' || e.status === filter)
    .filter((e) => !q || normalizeText(e.name).includes(q))
    .sort((a, b) => b.last.date.localeCompare(a.last.date) || a.name.localeCompare(b.name, 'es'));
  // Buscando o filtrando se ve todo; si no, lo antiguo queda plegado.
  const narrowed = filter !== 'all' || !!q;
  const recent = narrowed ? shown : shown.filter((e) => daysBetween(e.last.date, today) <= RECENT_DAYS);
  const old = narrowed ? [] : shown.filter((e) => daysBetween(e.last.date, today) > RECENT_DAYS);

  return (
    <ProgressShell view="exercises">
      <div className="px-5 lg:max-w-2xl lg:px-0">
        {all.length === 0 ? (
          <section className="flex flex-col items-center rounded-[28px] border border-border bg-surface/70 px-6 py-8 text-center">
            <Mascot mood="thinking" className="size-20" />
            <h2 className="mt-4 text-title font-bold text-text">Aquí verás cuánto levantas</h2>
            <p className="mt-2 max-w-xs text-body text-text-2">Cada ejercicio con su tendencia y si vas a más. {MASCOT_NAME} lo calcula solo con lo que registres.</p>
            <Button size="lg" className="mt-6" onClick={() => navigate('/plan')}>
              Ver mi plan
            </Button>
          </section>
        ) : (
          <>
            <div className="-mt-2 mb-3 flex items-center gap-2">
              {query === null ? (
                <>
                  <div className="scrollbar-none flex flex-1 gap-2 overflow-x-auto" role="tablist" aria-label="Filtrar ejercicios">
                    {(['all', 'up', 'stalled'] as const)
                      .filter((f) => f === 'all' || counts[f] > 0)
                      .map((f) => (
                        <button
                          key={f}
                          type="button"
                          role="tab"
                          aria-selected={filter === f}
                          onClick={() => setFilter(filter === f ? 'all' : f)}
                          className={cn('flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-caption font-semibold transition-colors', filter === f ? 'bg-text text-bg' : 'border border-border bg-surface/70 text-text-2')}
                        >
                          {f !== 'all' ? <span className="size-2 rounded-full" style={{ background: STATUS[f].color }} aria-hidden /> : null}
                          {f === 'all' ? 'Todos' : STATUS[f].label}
                          <span className="tabular opacity-70">{counts[f]}</span>
                        </button>
                      ))}
                  </div>
                  <button type="button" aria-label="Buscar ejercicio" onClick={() => setQuery('')} className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface/70 text-text-2">
                    <Search className="size-4" />
                  </button>
                </>
              ) : (
                <label className="flex h-10 flex-1 items-center gap-2 rounded-full border border-border bg-surface/70 px-3.5">
                  <Search className="size-4 shrink-0 text-text-3" aria-hidden />
                  <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar ejercicio" aria-label="Buscar ejercicio" className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-3" />
                  <button type="button" aria-label="Cerrar búsqueda" onClick={() => setQuery(null)} className="-mr-1 flex size-7 items-center justify-center rounded-full text-text-3">
                    <X className="size-4" />
                  </button>
                </label>
              )}
            </div>

            {shown.length === 0 ? (
              <p className="py-8 text-center text-caption text-text-3">{q ? 'Ningún ejercicio con ese nombre.' : 'Nada por aquí.'}</p>
            ) : (
              <>
                {recent.length ? (
                  <ul className="divide-y divide-border/70 overflow-hidden rounded-[24px] border border-border bg-surface/70">
                    {recent.map((e) => (
                      <li key={e.exerciseId}>
                        <ExerciseRow entry={e} unit={prefs.weightUnit} today={today} />
                      </li>
                    ))}
                  </ul>
                ) : null}
                {old.length ? (
                  <div className="mt-3">
                    <button type="button" onClick={() => setShowOld(!showOld)} aria-expanded={showOld} className="flex min-h-10 w-full items-center gap-1.5 px-1 text-caption font-semibold text-text-3">
                      Hace más de 3 semanas · {old.length}
                      <ChevronDown className={cn('size-4 transition-transform', showOld && 'rotate-180')} aria-hidden />
                    </button>
                    {showOld ? (
                      <ul className="divide-y divide-border/70 overflow-hidden rounded-[24px] border border-border bg-surface/70">
                        {old.map((e) => (
                          <li key={e.exerciseId}>
                            <ExerciseRow entry={e} unit={prefs.weightUnit} today={today} />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </>
        )}
      </div>
    </ProgressShell>
  );
}

/** Una línea por ejercicio: nombre, grupo y última vez; a la derecha, su tendencia y el cambio. */
function ExerciseRow({ entry, unit, today }: { entry: BoardEntry; unit: WeightUnit; today: string }) {
  const st = STATUS[entry.status];
  const loaded = entry.last.weightKg !== null;
  const lastText = loaded ? `${formatWeight(entry.last.weightKg!, unit)} × ${entry.last.reps}` : `${entry.last.reps} reps`;
  const change = entry.change !== null && entry.change !== 0 ? `${entry.change > 0 ? '+' : ''}${loaded ? formatWeight(entry.change, unit) : `${entry.change} reps`}` : entry.status === 'new' ? 'Nuevo' : '=';
  return (
    <Link to={`/progreso/ejercicio/${entry.exerciseId}`} className="flex items-center gap-2.5 px-4 py-3 active:bg-surface-2">
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 leading-snug font-semibold text-text">{entry.name}</span>
        <span className="mt-0.5 block truncate text-caption text-text-2 tabular">
          {lastText} · {formatRelativeDays(daysBetween(entry.last.date, today))}
        </span>
      </span>
      <Sparkline values={entry.trend} color={st.color} />
      <span className={cn('w-[3.75rem] shrink-0 rounded-full py-1 text-center text-micro font-bold tabular', st.pill)}>{change}</span>
      <ChevronRight className="-ml-1 size-4 shrink-0 text-text-3" aria-hidden />
    </Link>
  );
}

/** Mini gráfica de las últimas sesiones (sin ejes: solo la forma de la tendencia). */
function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return <span className="w-11 shrink-0" aria-hidden />;
  const w = 44;
  const h = 24;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (w - 4) + 2, h - 3 - ((v - min) / span) * (h - 6)] as const);
  const last = pts[pts.length - 1]!;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-6 w-11 shrink-0 overflow-visible" aria-hidden>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2.6" fill={color} />
    </svg>
  );
}
