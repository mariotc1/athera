import { Check } from 'lucide-react';
import { motion } from 'motion/react';
import type { SetValues } from '@/domain/setSuggestion';
import type { ExerciseSet, ExerciseType, WeightUnit } from '@/domain/types';
import { kgToUnit, roundForDisplay, unitToKg } from '@/domain/units';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { NumericCell } from './NumericCell';

const RIR_OPTIONS = [0, 1, 2, 3, 4, 5];

function setLabel(set: ExerciseSet, index: number): string {
  if (set.type === 'warmup') return 'C';
  return `${index}${t.setTypesShort[set.type]}`;
}

export function SetRow({
  set,
  index,
  type,
  unit,
  suggestion,
  repsHint,
  onChange,
  onToggle,
  onOpenDetail,
}: {
  set: ExerciseSet;
  /** Número de serie entre las de trabajo (1, 2, 3…). */
  index: number;
  type: ExerciseType;
  unit: WeightUnit;
  /** Valores en gris (serie anterior o última vez) que se aplican al completar sin escribir. */
  suggestion: SetValues;
  /** Rango planificado, como pista cuando no hay sugerencia. */
  repsHint?: string;
  onChange: (changes: Partial<ExerciseSet>) => void;
  onToggle: () => void;
  onOpenDetail: () => void;
}) {
  const display = (kg: number | null) => (kg === null ? null : roundForDisplay(kgToUnit(kg, unit), unit));
  const weight = display(set.weightKg);
  const toKg = (v: number | null) => (v === null ? null : unitToKg(v, unit));
  const ghost = (v: number | null) => (v === null ? undefined : String(v).replace('.', ','));
  const reps = set.reps ?? suggestion.reps;
  const canComplete = type === 'duration' ? !!(set.durationSec ?? suggestion.durationSec) : type === 'bodyweight_reps' ? !!reps : !!reps && (set.weightKg ?? suggestion.weightKg) !== null;

  return (
    <motion.div
      layout="position"
      className={cn(
        'grid grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_56px_44px] items-center gap-1.5 rounded-2xl px-1.5 py-1.5 transition-colors',
        set.completed ? 'bg-success-soft/80 ring-1 ring-success/10' : 'hover:bg-surface-2/40',
      )}
    >
      <button
        type="button"
        onClick={onOpenDetail}
        aria-label={`Serie ${setLabel(set, index)}: tipo ${t.setTypes[set.type]}. Abrir detalles`}
        className={cn(
          'tabular flex h-11 items-center justify-center rounded-xl text-caption font-bold',
          set.type === 'warmup' ? 'text-warning' : set.type === 'working' ? 'text-text-2' : 'text-accent',
        )}
      >
        {setLabel(set, index)}
      </button>

      {type === 'duration' ? (
        <div className="col-span-2">
          <NumericCell label="Segundos" value={set.durationSec} decimals={false} completed={set.completed} onCommit={(v) => onChange({ durationSec: v })} placeholder={ghost(suggestion.durationSec) ?? 'seg'} />
        </div>
      ) : (
        <>
          <NumericCell
            label={type === 'bodyweight_reps' ? `Lastre (${unit})` : `Peso (${unit})`}
            value={weight}
            completed={set.completed}
            placeholder={ghost(display(suggestion.weightKg)) ?? (type === 'bodyweight_reps' ? '+0' : unit)}
            onCommit={(v) => onChange({ weightKg: toKg(v) })}
          />
          <NumericCell label="Repeticiones" value={set.reps} decimals={false} max={500} completed={set.completed} onCommit={(v) => onChange({ reps: v })} placeholder={ghost(suggestion.reps) ?? repsHint ?? 'reps'} />
        </>
      )}

      <select
        aria-label="Repeticiones en reserva (RIR)"
        value={set.rir ?? ''}
        onChange={(e) => onChange({ rir: e.target.value === '' ? null : Number(e.target.value) })}
        className={cn(
          'tabular h-11 w-full appearance-none rounded-xl border text-center text-[0.9375rem] font-semibold transition-colors focus:border-accent focus:outline-none',
          set.completed ? 'border-transparent bg-transparent' : 'border-border/80 bg-surface-2/70',
          set.rir === null ? 'text-text-3' : 'text-text',
        )}
      >
        <option value="">RIR</option>
        {RIR_OPTIONS.map((r) => (
          <option key={r} value={r}>
            {r === 5 ? '5+' : r}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={onToggle}
        aria-pressed={set.completed}
        aria-label={set.completed ? 'Marcar serie como pendiente' : 'Completar serie'}
        disabled={!set.completed && !canComplete}
        className={cn(
          'flex size-11 items-center justify-center rounded-xl border transition-[background-color,transform,color,border-color] active:scale-90',
          set.completed
            ? 'border-success bg-success text-white shadow-[0_6px_16px_-8px_rgba(74,222,128,0.6)]'
            : canComplete
              ? 'border-accent/30 bg-accent-soft text-accent hover:bg-accent hover:text-accent-text'
              : 'border-border/60 bg-surface-2 text-text-3 opacity-55',
        )}
      >
        <Check className="size-5" strokeWidth={2.6} />
      </button>
    </motion.div>
  );
}
