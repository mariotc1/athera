import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import type { WorkoutFeedback } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDurationShort } from '@/lib/format';
import { Button, NumberStepper, Sheet, TextArea } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

type Energy = NonNullable<WorkoutFeedback['energy']>;

/** Cómo acabas: es lo único de la valoración que usa la app (ajusta la recuperación estimada). */
const ENERGY: { v: Energy; label: string }[] = ([1, 2, 3, 4, 5] as const).map((v) => ({ v, label: t.energy[v] }));

/** Lo que hará Atlas con la respuesta (coherente con `energyFactor`: +20 % y +10 % de descanso). */
function energyEffect(e: Energy | undefined): string {
  if (e === 1) return 'Anotado. Te daré un 20 % más de descanso antes de volver a cargar estos músculos.';
  if (e === 2) return 'Anotado. Alargo un 10 % tu descanso estimado.';
  if (e === 5) return '¡Así da gusto! Recuperación habitual.';
  if (e) return 'Perfecto. Recuperación habitual.';
  return 'Lo uso para estimar cuánto necesitas descansar. Es opcional.';
}

function EnergyBars({ level, active }: { level: number; active: boolean }) {
  return (
    <span className="flex h-5 items-end gap-[3px]" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={cn('w-[4px] rounded-full', i <= level ? (active ? 'bg-accent-text' : level <= 2 ? 'bg-warning' : 'bg-accent') : active ? 'bg-accent-text/25' : 'bg-surface-3')}
          style={{ height: `${i * 20}%` }}
        />
      ))}
    </span>
  );
}

export function FinishWorkoutSheet({
  open,
  onClose,
  pendingSets,
  hasActivity,
  onConfirm,
  saving,
  durationMin,
  recap,
}: {
  open: boolean;
  onClose: () => void;
  pendingSets: number;
  hasActivity: boolean;
  onConfirm: (feedback: WorkoutFeedback, notes: string, durationMin?: number) => void;
  saving: boolean;
  /** Solo en entrenos registrados a posteriori: duración editable. */
  durationMin?: number;
  /** Lo hecho hasta ahora, para repasarlo antes de guardar. */
  recap: { elapsedSec?: number; exercises: number; sets: number };
}) {
  const [energy, setEnergy] = useState<Energy | undefined>();
  const [notes, setNotes] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [minutes, setMinutes] = useState(durationMin);

  const stats = [
    recap.elapsedSec !== undefined ? { label: 'Tiempo', value: formatDurationShort(recap.elapsedSec) } : null,
    { label: 'Ejercicios', value: String(recap.exercises) },
    { label: 'Series', value: String(recap.sets) },
  ].filter((x): x is { label: string; value: string } => !!x);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Terminar entreno"
      footer={
        <Button block size="lg" disabled={!hasActivity} loading={saving} onClick={() => onConfirm(energy ? { energy } : {}, notes, minutes)}>
          {hasActivity ? 'Guardar entrenamiento' : 'Registra al menos una serie'}
        </Button>
      }
    >
      <div className="space-y-5">
        <dl className="grid divide-x divide-border rounded-[20px] border border-border bg-surface/70 py-3" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
          {stats.map((m) => (
            <div key={m.label} className="text-center">
              <dt className="text-micro font-semibold tracking-[0.08em] text-text-3 uppercase">{m.label}</dt>
              <dd className="mt-0.5 text-headline font-bold text-text tabular">{m.value}</dd>
            </div>
          ))}
        </dl>

        {pendingSets > 0 ? (
          <div className="flex items-center gap-3 rounded-[18px] bg-warning/10 px-3.5 py-3 text-caption">
            <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
            <span className="min-w-0 flex-1 text-text">{pendingSets === 1 ? 'Hay 1 serie sin completar; no se guardará.' : `Hay ${pendingSets} series sin completar; no se guardarán.`}</span>
            <button type="button" onClick={onClose} className="shrink-0 font-semibold text-accent">
              Completarlas
            </button>
          </div>
        ) : null}

        {minutes !== undefined ? (
          <section>
            <h3 className="mb-2 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Duración del entreno</h3>
            <NumberStepper label="minutos" value={minutes} min={5} max={300} step={5} onChange={setMinutes} suffix="min" />
          </section>
        ) : null}

        <section>
          <h3 className="text-headline font-bold text-text">¿Cómo acabas?</h3>
          <div className="mt-3 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Energía al acabar">
            {ENERGY.map((e) => {
              const active = energy === e.v;
              return (
                <button
                  key={e.v}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`${e.v} ${e.label}`}
                  onClick={() => setEnergy(active ? undefined : e.v)}
                  className={cn(
                    'flex h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-[16px] border px-1 transition-colors active:scale-[0.97]',
                    active ? 'border-accent bg-accent text-accent-text' : 'border-border bg-surface/70 text-text-2',
                  )}
                >
                  <EnergyBars level={e.v} active={active} />
                  <span className="text-[0.6875rem] leading-tight font-semibold">{e.label}</span>
                </button>
              );
            })}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={energy ?? 0} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="mt-3 flex items-center gap-2.5">
              <Mascot mood={energy && energy <= 2 ? 'thinking' : energy ? 'happy' : 'idle'} className="size-8" float={false} />
              <p className="min-w-0 flex-1 text-caption text-text-2">
                <span className="font-semibold text-text">{MASCOT_NAME}: </span>
                {energyEffect(energy)}
              </p>
            </motion.div>
          </AnimatePresence>
        </section>

        {noteOpen ? (
          <section>
            <label htmlFor="finish-notes" className="mb-2 block text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">
              Notas
            </label>
            <TextArea id="finish-notes" autoFocus value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="¿Algo que recordar para la próxima vez?" />
          </section>
        ) : (
          <button type="button" onClick={() => setNoteOpen(true)} className="flex min-h-10 items-center gap-1 text-caption font-semibold text-text-2">
            Añadir una nota <ChevronDown className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
    </Sheet>
  );
}
