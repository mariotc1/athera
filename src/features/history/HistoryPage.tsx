import { useMemo, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarX2, History, Moon, SlidersHorizontal } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { buildDailyActivity } from '@/domain/activity';
import { todayKey } from '@/domain/dates';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import type { DateKey, TrainingGroup } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { capitalize, formatDateKey, formatDurationShort, formatVolume } from '@/lib/format';
import { historyService } from '@/services/historyService';
import { Button, Chip, EmptyState, PageSkeleton, SectionTitle, Segmented, Select, Sheet } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { SessionStatusBadge } from '@/features/planner/components/SessionStatusBadge';
import { MonthCalendar } from './components/MonthCalendar';
import { WorkoutCard } from './components/WorkoutCard';
import { ProgressShell } from '@/features/progress/components/ProgressShell';

type TypeFilter = 'all' | 'strength' | 'cardio';
type StatusFilter = 'completed' | 'abandoned' | 'all';

export default function HistoryPage() {
  const data = useLiveQuery(() => historyService.loadAll(), []);
  const prefs = usePreferences();
  const today = todayKey();
  const [params] = useSearchParams();
  // Sin fecha en la URL no se abre ningún día: la lista ya muestra lo último y el día se ve al tocarlo.
  const linked = /^\d{4}-\d{2}-\d{2}$/.test(params.get('fecha') ?? '') ? params.get('fecha')! : null;
  const initialDate = linked ?? today;
  const [ym, setYm] = useState(() => ({ y: Number(initialDate.slice(0, 4)), m: Number(initialDate.slice(5, 7)) }));
  const [selected, setSelected] = useState<DateKey | null>(linked);
  const [type, setType] = useState<TypeFilter>('all');
  const [group, setGroup] = useState<TrainingGroup | ''>('');
  const [exerciseId, setExerciseId] = useState('');
  const [status, setStatus] = useState<StatusFilter>('completed');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activity = useMemo(() => (data ? buildDailyActivity(data.workouts, data.exercises, data.sets, data.sessions, today) : new Map()), [data, today]);
  const summaries = useMemo(() => (data ? historyService.summarize(data) : []), [data]);

  const exerciseOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of summaries) s.exerciseIds.forEach((id, i) => map.set(id, s.exerciseNames[i] ?? id));
    return [...map].sort((a, b) => a[1].localeCompare(b[1], 'es'));
  }, [summaries]);

  const filtered = summaries.filter((s) => {
    if (status !== 'all' && s.workout.status !== status) return false;
    if (type === 'cardio' && s.totals.cardioSeconds === 0) return false;
    if (type === 'strength' && s.totals.workingSets === 0) return false;
    if (group && !s.groups.includes(group)) return false;
    if (exerciseId && !s.exerciseIds.includes(exerciseId)) return false;
    return true;
  });

  if (!data) return <PageSkeleton />;
  const activeFilters = [type !== 'all', group !== '', exerciseId !== '', status !== 'completed'].filter(Boolean).length;
  const unit = prefs?.weightUnit ?? 'kg';
  const daySummaries = selected ? summaries.filter((s) => s.workout.date === selected) : [];
  const daySessions = selected ? data.sessions.filter((s) => s.date === selected && s.status !== 'completed' && s.status !== 'in_progress') : [];

  const monthPrefix = `${ym.y}-${String(ym.m).padStart(2, '0')}`;
  const monthList = filtered.filter((x) => x.workout.date.startsWith(monthPrefix));
  const monthDone = summaries.filter((x) => x.workout.status === 'completed' && x.workout.date.startsWith(monthPrefix));
  const month = {
    sessions: monthDone.length,
    sets: monthDone.reduce((n, x) => n + x.totals.workingSets, 0),
    durationSec: monthDone.reduce((n, x) => n + (x.workout.durationSec ?? 0), 0),
    volumeKg: monthDone.reduce((n, x) => n + x.totals.volumeKg, 0),
  };
  // Constancia: días distintos con al menos un entreno completado, en el mes y en el año.
  const trainedDays = (prefix: string) => new Set(summaries.filter((x) => x.workout.status === 'completed' && x.workout.date.startsWith(prefix)).map((x) => x.workout.date)).size;
  const monthDays = trainedDays(monthPrefix);
  const yearDays = trainedDays(String(ym.y));

  return (
    <ProgressShell view="history">
      <div className="grid gap-5 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:px-0">
        <div className="space-y-5 lg:sticky lg:top-8">
          <div className="rounded-[24px] border border-border bg-surface/70 p-4">
            <MonthCalendar year={ym.y} month={ym.m} onMonthChange={(y, m) => setYm({ y, m })} activity={activity} selected={selected} onSelect={(d) => setSelected(d === selected ? null : d)} today={today} />
          </div>
          {selected ? (
            <section aria-live="polite">
              <SectionTitle>{capitalize(formatDateKey(selected))}</SectionTitle>
              <div className="space-y-2">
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
                  <div className="flex items-center gap-2.5 rounded-[18px] border border-dashed border-border px-4 py-3.5 text-caption text-text-3">
                    <Moon className="size-4" aria-hidden /> {selected > today ? 'Sin actividad registrada (fecha futura)' : 'Sin actividad · día de descanso'}
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>

        <section className="space-y-3">
          <div className="flex items-start justify-between gap-3 px-1">
            <div className="min-w-0">
              <h2 className="text-headline font-bold text-text">{capitalize(formatDateKey(`${monthPrefix}-01`, "MMMM 'de' yyyy"))}</h2>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3 text-caption text-text-2">
                <span>
                  <span className="text-[1.125rem] font-bold text-text tabular">{monthDays}</span> {monthDays === 1 ? 'día entrenado' : 'días entrenados'}
                </span>
                <span>
                  <span className="font-bold text-text tabular">{yearDays}</span> en todo {ym.y}
                </span>
              </p>
              <p className="mt-0.5 text-caption text-text-3 tabular">
                {month.sessions
                  ? [`${month.sessions} ${month.sessions === 1 ? 'entreno' : 'entrenos'}`, month.sets ? `${month.sets} series` : null, month.durationSec ? formatDurationShort(month.durationSec) : null, month.volumeKg ? formatVolume(month.volumeKg, unit) : null].filter(Boolean).join(' · ')
                  : 'Sin entrenos este mes'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              aria-label={activeFilters ? `Filtros (${activeFilters} activos)` : 'Filtros'}
              className={cn('flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-caption font-semibold', activeFilters ? 'bg-accent text-accent-text' : 'border border-border bg-surface/70 text-text-2')}
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              {activeFilters ? activeFilters : 'Filtrar'}
            </button>
          </div>

          {summaries.length === 0 ? (
            <EmptyState icon={<History className="size-6" />} title="Tu historial está vacío" description="Cuando completes tu primer entrenamiento aparecerá aquí, con todas sus series." />
          ) : monthList.length === 0 ? (
            <p className="flex items-center gap-2.5 rounded-[20px] border border-dashed border-border px-4 py-3.5 text-caption text-text-3">
              <CalendarX2 className="size-4" aria-hidden /> {activeFilters ? 'Ningún entreno de este mes coincide con los filtros.' : 'Nada registrado este mes.'}
            </p>
          ) : (
            <div className="space-y-2">
              {monthList.map((s) => (
                <WorkoutCard key={s.workout.id} summary={s} unit={unit} />
              ))}
            </div>
          )}
        </section>
      </div>

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtrar historial"
        footer={
          <div className="flex gap-2">
            {activeFilters ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setType('all');
                  setGroup('');
                  setExerciseId('');
                  setStatus('completed');
                }}
              >
                Limpiar
              </Button>
            ) : null}
            <Button block onClick={() => setFiltersOpen(false)}>
              Ver {monthList.length} {monthList.length === 1 ? 'entreno' : 'entrenos'}
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <FilterBlock label="Tipo">
            <Segmented
              options={[
                { value: 'all', label: 'Todo' },
                { value: 'strength', label: 'Fuerza' },
                { value: 'cardio', label: 'Cardio' },
              ]}
              value={type}
              onChange={setType}
              ariaLabel="Tipo de actividad"
            />
          </FilterBlock>
          <FilterBlock label="Grupo muscular">
            <div className="flex flex-wrap gap-2">
              <Chip selected={group === ''} onClick={() => setGroup('')}>
                Todos
              </Chip>
              {MUSCULAR_GROUPS.map((g) => (
                <Chip key={g} selected={group === g} onClick={() => setGroup(group === g ? '' : g)}>
                  {t.groups[g]}
                </Chip>
              ))}
            </div>
          </FilterBlock>
          {exerciseOptions.length ? (
            <FilterBlock label="Ejercicio">
              <Select aria-label="Ejercicio" value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
                <option value="">Todos los ejercicios</option>
                {exerciseOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </Select>
            </FilterBlock>
          ) : null}
          <FilterBlock label="Estado">
            <Segmented
              options={[
                { value: 'completed', label: 'Completados' },
                { value: 'abandoned', label: 'Abandonados' },
                { value: 'all', label: 'Todos' },
              ]}
              value={status}
              onChange={setStatus}
              ariaLabel="Estado"
            />
          </FilterBlock>
        </div>
      </Sheet>
    </ProgressShell>
  );
}

function FilterBlock({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{label}</p>
      {children}
    </div>
  );
}
