import { useState } from 'react';
import { AlertTriangle, ChevronRight, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Exercise, MuscleId } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Segmented, Sheet } from '@/ui';
import { BodyMap } from '@/features/anatomy/BodyMap';
import { TechniqueFigure } from './ExerciseIllustration';

type Tab = 'steps' | 'tips' | 'mistakes';
const TABS: { value: Tab; label: string; key: 'instructions' | 'tips' | 'commonMistakes' }[] = [
  { value: 'steps', label: 'Pasos', key: 'instructions' },
  { value: 'tips', label: 'Consejos', key: 'tips' },
  { value: 'mistakes', label: 'Errores', key: 'commonMistakes' },
];

/**
 * La técnica de un ejercicio, sin scroll: pasos, consejos y errores comunes en pestañas (solo las
 * que tienen contenido), cada uno numerado y en frases cortas.
 */
export function ExerciseTechnique({ exercise, className }: { exercise: Exercise; className?: string }) {
  const tabs = TABS.filter((tb) => exercise[tb.key].length);
  const [tab, setTab] = useState<Tab>(tabs[0]?.value ?? 'steps');
  if (!tabs.length) return <p className={cn('text-caption text-text-3', className)}>Este ejercicio aún no tiene indicaciones de técnica.</p>;
  const current = tabs.find((tb) => tb.value === tab) ?? tabs[0]!;
  const Icon = current.value === 'tips' ? Lightbulb : current.value === 'mistakes' ? AlertTriangle : null;
  return (
    <div className={className}>
      {tabs.length > 1 ? <Segmented options={tabs.map(({ value, label }) => ({ value, label }))} value={current.value} onChange={setTab} size="sm" ariaLabel="Técnica" /> : null}
      <ol className="mt-3.5 space-y-3">
        {exercise[current.key].map((item, i) => (
          <li key={i} className="flex gap-3 text-body leading-snug text-text">
            <span
              className={cn(
                'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-micro font-bold tabular',
                current.value === 'mistakes' ? 'bg-warning-soft text-warning' : current.value === 'tips' ? 'bg-accent-soft text-accent' : 'bg-accent text-accent-text',
              )}
            >
              {Icon ? <Icon className="size-3.5" aria-hidden /> : i + 1}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Los músculos en una línea: dos miniaturas (delante y detrás) y quién trabaja. */
export function MuscleStrip({ exercise }: { exercise: Exercise }) {
  if (!exercise.primaryMuscles.length) return null;
  const fill = (m: MuscleId) =>
    exercise.primaryMuscles.includes(m) ? 'var(--accent)' : exercise.secondaryMuscles.includes(m) ? 'var(--heat-2)' : 'var(--body-base)';
  return (
    <div className="flex items-center gap-3">
      <div className="flex shrink-0 gap-1">
        {(['front', 'back'] as const).map((v) => (
          <BodyMap key={v} view={v} fill={fill} interactive={false} viewBox="10 0 180 425" className="h-24 w-auto" label="" />
        ))}
      </div>
      <p className="min-w-0 text-caption text-text-2">
        <span className="block font-semibold text-text">{exercise.primaryMuscles.map((m) => t.muscles[m]).join(', ')}</span>
        {exercise.secondaryMuscles.length ? <span className="mt-0.5 block">También {exercise.secondaryMuscles.map((m) => t.muscles[m].toLowerCase()).join(', ')}</span> : null}
      </p>
    </div>
  );
}

/** La técnica en una hoja, para verla sin salir del entreno o del buscador. */
export function TechniqueSheet({ exercise, onClose }: { exercise: Exercise | null; onClose: () => void }) {
  return (
    <Sheet open={!!exercise} onClose={onClose} title={exercise?.nameEs}>
      {exercise ? (
        <div className="space-y-4">
          <TechniqueFigure exercise={exercise} />
          <MuscleStrip exercise={exercise} />
          <ExerciseTechnique exercise={exercise} />
          <Link to={`/ejercicios/${exercise.id}`} className="flex min-h-10 items-center justify-center gap-1 text-caption font-semibold text-accent">
            Ficha completa <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : null}
    </Sheet>
  );
}
