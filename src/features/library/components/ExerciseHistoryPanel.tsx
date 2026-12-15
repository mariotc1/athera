import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { todayKey } from '@/domain/dates';
import { exerciseBoard } from '@/domain/exerciseBoard';
import { loadIncrementKg, nextTargets, TARGET_HINT } from '@/domain/nextTargets';
import { formatDateKey, formatWeight } from '@/lib/format';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useTrainingData } from '@/features/coach/hooks/useCoach';

/**
 * Tu relación con el ejercicio en una fila: la última vez, tu mejor marca real y lo que toca
 * superar (la misma doble progresión del coach y del entreno). Lleva a su gráfica de progreso.
 */
export function ExerciseHistoryPanel({ exerciseId }: { exerciseId: string }) {
  const data = useTrainingData();
  const prefs = usePreferences();
  const info = useMemo(() => {
    if (!data || !prefs) return undefined;
    const entry = exerciseBoard(data)
      .flatMap((s) => s.entries)
      .find((e) => e.exerciseId === exerciseId);
    const target = nextTargets(data, {
      today: todayKey(),
      limit: 500,
      increment: (we, w) => loadIncrementKg(we.snapshot, w, prefs.weightUnit),
    }).find((tg) => tg.exerciseId === exerciseId);
    return { entry, target };
  }, [data, prefs, exerciseId]);

  if (!info || !prefs) return null;
  const unit = prefs.weightUnit;
  const show = (v: { weightKg: number | null; reps: number }) => (v.weightKg !== null ? `${formatWeight(v.weightKg, unit)} × ${v.reps}` : `${v.reps} reps`);

  if (!info.entry) {
    return <p className="rounded-[20px] border border-dashed border-border px-4 py-3.5 text-caption text-text-2">Aún no lo has hecho. Tu primera serie será tu referencia.</p>;
  }
  const cells = [
    { label: 'Última', value: show(info.entry.last), hint: formatDateKey(info.entry.last.date, 'd MMM') },
    { label: 'Tu mejor', value: show(info.entry.best), hint: formatDateKey(info.entry.best.date, 'd MMM') },
    ...(info.target ? [{ label: 'Próxima', value: show(info.target.next), hint: TARGET_HINT[info.target.reason], accent: true }] : []),
  ];
  return (
    <Link to={`/progreso/ejercicio/${exerciseId}`} aria-label="Ver la progresión de este ejercicio" className="block rounded-[24px] border border-border bg-surface/70 active:bg-surface-2">
      <dl className="grid divide-x divide-border py-3.5" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
        {cells.map((c) => (
          <div key={c.label} className="min-w-0 px-2 text-center">
            <dt className="text-micro font-semibold tracking-[0.08em] text-text-3 uppercase">{c.label}</dt>
            <dd className={`mt-1 truncate font-bold tabular ${'accent' in c ? 'text-accent' : 'text-text'}`}>{c.value}</dd>
            <dd className="text-micro text-text-3">{c.hint}</dd>
          </div>
        ))}
      </dl>
      {/* La curva de sus últimas sesiones, junto al acceso a la progresión completa */}
      <div className="flex items-center gap-3 border-t border-border/70 px-4 py-2.5">
        {info.entry.trend.length > 1 ? <MiniCurve values={info.entry.trend} /> : <span className="flex-1" />}
        <span className="flex shrink-0 items-center gap-1 text-caption font-semibold text-accent">
          Ver progresión <ChevronRight className="size-3.5" aria-hidden />
        </span>
      </div>
    </Link>
  );
}

/** Curva de área de las últimas sesiones (sin ejes), para ver la forma de la progresión. */
function MiniCurve({ values }: { values: number[] }) {
  const w = 200;
  const h = 28;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const line = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 3 - ((v - min) / span) * (h - 6)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-7 min-w-0 flex-1" aria-hidden>
      <defs>
        <linearGradient id="panel-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.3" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${h} ${line} ${w},${h}`} fill="url(#panel-area)" />
      <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
