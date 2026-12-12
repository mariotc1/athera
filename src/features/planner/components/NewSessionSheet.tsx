import type { ReactNode } from 'react';
import { FilePlus2, Footprints, StretchHorizontal } from 'lucide-react';
import { presetLine, presetMuscles, SESSION_PRESETS, type SessionPreset } from '@/domain/sessionPresets';
import { Sheet } from '@/ui';
import { MuscleThumb } from '@/features/library/components/ExerciseVisual';

/** Miniatura de un punto de partida: los músculos que trabaja sobre la figura, o un icono. */
function PresetThumb({ preset }: { preset: SessionPreset }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-surface-2 text-accent">
      {preset.kind === 'cardio' ? (
        <Footprints className="size-5" aria-hidden />
      ) : preset.kind === 'mobility' ? (
        <StretchHorizontal className="size-5" aria-hidden />
      ) : (
        <MuscleThumb primary={presetMuscles(preset)} secondary={[]} />
      )}
    </span>
  );
}

/**
 * «¿Qué entrenas?»: puntos de partida con su miniatura del cuerpo, para no empezar de un
 * formulario en blanco. Cada uno fija nombre y grupos; los ejercicios se eligen después.
 * La usan la semana tipo (crear a mi manera) y los días de descanso de Plan.
 */
export function NewSessionSheet({
  open,
  onClose,
  title,
  onPick,
  header,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  onPick: (presetId: string | null) => void;
  header?: ReactNode;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {header}
      <div className="grid grid-cols-2 gap-2">
        {SESSION_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p.id)}
            aria-label={`${p.name}: ${presetLine(p)}`}
            className="flex min-h-16 items-center gap-2.5 rounded-[18px] border border-border bg-surface/70 p-2 pr-3 text-left transition-transform active:scale-[0.98] active:bg-surface-2"
          >
            <PresetThumb preset={p} />
            <span className="min-w-0">
              <span className="block text-caption leading-tight font-semibold text-text">{p.name}</span>
              <span className="mt-0.5 block truncate text-micro text-text-2">{presetLine(p)}</span>
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onPick(null)}
        className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-[18px] text-caption font-semibold text-text-2 active:bg-surface-2"
      >
        <FilePlus2 className="size-4" aria-hidden />
        Empezar en blanco
      </button>
    </Sheet>
  );
}
