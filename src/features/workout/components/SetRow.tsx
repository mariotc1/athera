import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import type { SetValues } from '@/domain/setSuggestion';
import type { ExerciseSet, ExerciseType, WeightUnit } from '@/domain/types';
import { kgToUnit, roundForDisplay, unitToKg } from '@/domain/units';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { NumericCell } from './NumericCell';

const RIR_OPTIONS = [0, 1, 2, 3, 4, 5];
/** Ancho del botón de borrar que aparece al deslizar la serie. */
const DELETE_W = 84;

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
  onDelete,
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
  /** Borrar la serie (deslizándola a la izquierda). */
  onDelete: () => void;
}) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const [swiped, setSwiped] = useState(false);
  // El botón de borrar solo existe a la vista mientras se desliza: en reposo no asoma nada.
  const deleteOpacity = useTransform(x, [-DELETE_W, -12, 0], [1, 0.4, 0]);
  const settle = (open: boolean) => {
    setSwiped(open);
    void animate(x, open ? -DELETE_W : 0, { type: 'spring', stiffness: 500, damping: 40 });
  };
  const display = (kg: number | null) => (kg === null ? null : roundForDisplay(kgToUnit(kg, unit), unit));
  const weight = display(set.weightKg);
  const toKg = (v: number | null) => (v === null ? null : unitToKg(v, unit));
  const ghost = (v: number | null) => (v === null ? undefined : String(v).replace('.', ','));
  const reps = set.reps ?? suggestion.reps;
  const canComplete = type === 'duration' ? !!(set.durationSec ?? suggestion.durationSec) : type === 'bodyweight_reps' ? !!reps : !!reps && (set.weightKg ?? suggestion.weightKg) !== null;
  // Has escrito algo pero no la has marcado: el ✓ late para que no se te olvide guardarla.
  const typed = set.weightKg !== null || set.reps !== null || set.durationSec !== null;
  const nudge = !set.completed && canComplete && typed && !reduce;

  return (
    <motion.div layout="position" className="relative overflow-hidden rounded-2xl">
      {/* Detrás de la fila: borrar, que aparece al deslizarla a la izquierda */}
      <motion.button
        type="button"
        onClick={() => {
          settle(false);
          onDelete();
        }}
        tabIndex={swiped ? 0 : -1}
        aria-hidden={!swiped}
        className="absolute inset-y-0 right-0 flex items-center justify-center gap-1.5 rounded-2xl bg-danger text-caption font-bold text-white"
        style={{ width: DELETE_W, opacity: deleteOpacity }}
      >
        <Trash2 className="size-4" aria-hidden />
        Borrar
      </motion.button>
    <motion.div
      drag="x"
      dragDirectionLock
      dragConstraints={{ left: -DELETE_W, right: 0 }}
      dragElastic={0.08}
      style={{ x, touchAction: 'pan-y' }}
      onDragEnd={(_, info) => settle(info.offset.x < -DELETE_W / 2 || (swiped && info.offset.x < DELETE_W / 2))}
      className={cn(
        'relative grid grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_56px_44px] items-center gap-1.5 rounded-2xl px-1.5 py-1.5 transition-colors',
        set.completed ? 'bg-success-soft' : 'bg-surface',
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

      <motion.button
        type="button"
        onClick={onToggle}
        // Has escrito y no lo has marcado: además de encenderse, parpadea suave para llamar la atención.
        animate={nudge ? { opacity: [1, 0.45, 1] } : { opacity: 1 }}
        transition={nudge ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
        aria-pressed={set.completed}
        aria-label={set.completed ? 'Marcar serie como pendiente' : 'Completar serie'}
        disabled={!set.completed && !canComplete}
        className={cn(
          'relative flex size-11 items-center justify-center rounded-xl border transition-[background-color,transform,color,border-color] active:scale-90',
          set.completed
            ? 'border-success bg-success text-white shadow-[0_6px_16px_-8px_rgba(74,222,128,0.6)]'
            : nudge
              ? 'border-accent bg-accent text-accent-text'
              : canComplete
              ? 'border-accent/30 bg-accent-soft text-accent hover:bg-accent hover:text-accent-text'
              : 'border-border/60 bg-surface-2 text-text-3 opacity-55',
        )}
      >
        <Check className="size-5" strokeWidth={2.6} />
      </motion.button>
    </motion.div>
    </motion.div>
  );
}
