import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { normalizeText } from '@/domain/exerciseSearch';
import { illustrationFrames } from '@/domain/illustration';
import { cn } from '@/lib/cn';
import { Sheet } from '@/ui';
import { useExercises } from '../hooks/useExercises';
import { ExerciseIllustration } from './ExerciseIllustration';

/**
 * Elegir la ilustración de un ejercicio parecido de la biblioteca para un ejercicio propio:
 * buscador y rejilla, con la postura final de cada movimiento.
 */
export function IllustrationPickerSheet({ open, onClose, onPick, selected }: { open: boolean; onClose: () => void; onPick: (imageRef: string) => void; selected?: string }) {
  const exercises = useExercises();
  const [query, setQuery] = useState('');
  const options = useMemo(() => {
    const seen = new Set<string>();
    const q = normalizeText(query);
    return (exercises ?? []).filter((e) => {
      if (e.source !== 'library' || !illustrationFrames(e.imageRef) || seen.has(e.imageRef!)) return false;
      seen.add(e.imageRef!);
      return !q || normalizeText([e.nameEs, e.nameEn, ...e.aliases].join(' ')).includes(q);
    });
  }, [exercises, query]);

  return (
    <Sheet open={open} onClose={onClose} title="Elige una ilustración" full>
      <label className="mb-3 flex h-11 items-center gap-2 rounded-full border border-border bg-surface/70 px-3.5">
        <Search className="size-4 shrink-0 text-text-3" aria-hidden />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Busca un movimiento parecido" aria-label="Buscar ilustración" className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-3" />
      </label>
      {options.length ? (
        <ul className="grid grid-cols-3 gap-2.5">
          {options.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(e.imageRef!);
                  onClose();
                }}
                aria-pressed={selected === e.imageRef}
                className={cn('flex w-full flex-col items-center gap-1.5 rounded-[18px] border p-2 text-text active:scale-[0.98]', selected === e.imageRef ? 'border-accent bg-accent-soft' : 'border-border bg-surface/70')}
              >
                <span className="block aspect-square w-full">
                  <ExerciseIllustration imageRef={e.imageRef} animate={false} />
                </span>
                <span className="line-clamp-2 min-h-8 text-center text-micro leading-tight text-text-2">{e.nameEs}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-caption text-text-3">Ninguna ilustración con ese nombre.</p>
      )}
    </Sheet>
  );
}
