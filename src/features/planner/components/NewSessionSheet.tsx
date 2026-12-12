import type { ReactNode } from 'react';
import { FilePlus2 } from 'lucide-react';
import { presetLine, SESSION_PRESETS } from '@/domain/sessionPresets';
import { Sheet } from '@/ui';

/**
 * «¿Qué entrenas este día?»: puntos de partida en una cuadrícula para no empezar de un
 * formulario en blanco. Cada uno fija nombre y grupos; los ejercicios se eligen después.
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
    <Sheet open={open} onClose={onClose} title={title} description="Elige un punto de partida. Después añades los ejercicios.">
      {header}
      <div className="grid grid-cols-2 gap-2">
        {SESSION_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p.id)}
            className="flex min-h-[4.5rem] flex-col justify-center rounded-[18px] border border-border bg-surface px-4 py-3 text-left transition-transform active:scale-[0.98] active:bg-surface-2"
          >
            <span className="font-semibold text-text">{p.name}</span>
            <span className="mt-0.5 line-clamp-2 text-caption leading-snug text-text-2">{presetLine(p)}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPick(null)}
          className="col-span-2 flex min-h-14 items-center justify-center gap-2 rounded-[18px] border border-dashed border-border text-caption font-semibold text-text-2 active:bg-surface-2"
        >
          <FilePlus2 className="size-4" aria-hidden />
          Empezar en blanco
        </button>
      </div>
    </Sheet>
  );
}
