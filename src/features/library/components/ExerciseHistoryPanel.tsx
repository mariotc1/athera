import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { todayKey } from '@/domain/dates';
import { exerciseBoard } from '@/domain/exerciseBoard';
import { nextTargets } from '@/domain/nextTargets';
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
    const lbStep = 5 * 0.45359237;
    const target = nextTargets(data, {
      today: todayKey(),
      limit: 500,
      increment: (we) => (prefs.weightUnit === 'lb' ? lbStep : we.snapshot.equipment.includes('dumbbell') ? 2 : 2.5),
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
    ...(info.target ? [{ label: 'Próxima', value: show(info.target.next), hint: info.target.reason === 'more_weight' ? 'sube peso' : '+1 rep', accent: true }] : []),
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
      <p className="flex items-center justify-center gap-1 border-t border-border/70 py-2.5 text-caption font-semibold text-text-2">
        Ver progresión <ChevronRight className="size-3.5" aria-hidden />
      </p>
    </Link>
  );
}
