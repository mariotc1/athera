import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { WorkoutFeedback } from '@/domain/types';
import { Button, Chip, Field, NumberStepper, Sheet, TextArea } from '@/ui';

const ENERGY = [
  { v: 1, label: 'Muy baja' },
  { v: 2, label: 'Baja' },
  { v: 3, label: 'Normal' },
  { v: 4, label: 'Alta' },
  { v: 5, label: 'Muy alta' },
] as const;

const FEELINGS: { v: NonNullable<WorkoutFeedback['feeling']>; label: string }[] = [
  { v: 'great', label: 'Excelente' },
  { v: 'good', label: 'Bien' },
  { v: 'ok', label: 'Normal' },
  { v: 'tired', label: 'Cansado' },
  { v: 'bad', label: 'Mal' },
];

export function FinishWorkoutSheet({
  open,
  onClose,
  pendingSets,
  hasActivity,
  onConfirm,
  saving,
  durationMin,
}: {
  open: boolean;
  onClose: () => void;
  pendingSets: number;
  hasActivity: boolean;
  onConfirm: (feedback: WorkoutFeedback, notes: string, durationMin?: number) => void;
  saving: boolean;
  /** Solo en entrenos registrados a posteriori: duración editable. */
  durationMin?: number;
}) {
  const [fb, setFb] = useState<WorkoutFeedback>({});
  const [notes, setNotes] = useState('');
  const [minutes, setMinutes] = useState(durationMin);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Finalizar entrenamiento"
      description="La valoración es opcional y ayuda al coach a interpretar tu fatiga."
      footer={
        <Button block size="lg" disabled={!hasActivity} loading={saving} onClick={() => onConfirm(fb, notes, minutes)}>
          {hasActivity ? 'Guardar entrenamiento' : 'Registra al menos una serie'}
        </Button>
      }
    >
      <div className="space-y-5">
        {pendingSets > 0 ? (
          <p className="flex gap-2 rounded-2xl bg-warning-soft px-3 py-2.5 text-caption text-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            {pendingSets === 1 ? 'Hay 1 serie sin completar; no se guardará.' : `Hay ${pendingSets} series sin completar; no se guardarán.`}
          </p>
        ) : null}
        {minutes !== undefined ? (
          <Field label="Duración del entreno">
            <NumberStepper label="minutos" value={minutes} min={5} max={300} step={5} onChange={setMinutes} suffix="min" />
          </Field>
        ) : null}
        <Field label="Energía">
          <div className="grid grid-cols-5 gap-1.5">
            {ENERGY.map((e) => (
              <button
                key={e.v}
                type="button"
                aria-pressed={fb.energy === e.v}
                onClick={() => setFb({ ...fb, energy: fb.energy === e.v ? undefined : e.v })}
                className={`flex h-14 flex-col items-center justify-center rounded-xl border text-[0.6875rem] font-semibold ${fb.energy === e.v ? 'border-accent bg-accent text-accent-text' : 'border-border bg-surface text-text-2'}`}
              >
                <span className="text-headline font-bold">{e.v}</span>
                {e.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Dificultad percibida (1-10)">
          <div className="grid grid-cols-10 gap-1">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={fb.difficulty === v}
                onClick={() => setFb({ ...fb, difficulty: fb.difficulty === v ? undefined : v })}
                className={`tabular h-11 rounded-lg border text-caption font-bold ${fb.difficulty === v ? 'border-accent bg-accent text-accent-text' : 'border-border bg-surface text-text-2'}`}
              >
                {v}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Sensación general">
          <div className="flex flex-wrap gap-2">
            {FEELINGS.map((f) => (
              <Chip key={f.v} selected={fb.feeling === f.v} onClick={() => setFb({ ...fb, feeling: fb.feeling === f.v ? undefined : f.v })}>
                {f.label}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="Notas" htmlFor="finish-notes">
          <TextArea id="finish-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="¿Algo que recordar para la próxima vez?" />
        </Field>
      </div>
    </Sheet>
  );
}
