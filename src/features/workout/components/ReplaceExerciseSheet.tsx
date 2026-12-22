import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { exerciseAlternatives } from '@/domain/exerciseAlternatives';
import { filterExercises } from '@/domain/exerciseSearch';
import type { Exercise } from '@/domain/types';
import { t } from '@/i18n/es';
import { workoutService } from '@/services/workoutService';
import { toast } from '@/stores/uiStore';
import { Sheet } from '@/ui';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { useExercises } from '@/features/library/hooks/useExercises';
import { useTrainingData } from '@/features/coach/hooks/useCoach';

/**
 * «Cambiar ejercicio»: alternativas para el mismo músculo, primero las que trabajan igual y las
 * que ya conoces (con cuántas veces las has hecho). Si buscas, toda la biblioteca. Un toque lo
 * cambia en su sitio y el aviso permite deshacerlo.
 */
export function ReplaceExerciseSheet({ open, onClose, workoutExerciseId, current }: { open: boolean; onClose: () => void; workoutExerciseId: string; current: Exercise | null | undefined }) {
  const library = useExercises();
  const data = useTrainingData();
  const [query, setQuery] = useState('');
  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of data?.exercises ?? []) m.set(e.exerciseId, (m.get(e.exerciseId) ?? 0) + 1);
    return m;
  }, [data]);
  const list = useMemo(() => {
    if (!library || !current) return [];
    if (query.trim()) return filterExercises(library, { query }).filter((e) => e.id !== current.id && e.type !== 'cardio').slice(0, 20);
    return exerciseAlternatives(current, library, usage);
  }, [library, current, query, usage]);

  const pick = async (ex: Exercise) => {
    if (!current) return;
    try {
      await workoutService.replaceExercise(workoutExerciseId, ex);
      onClose();
      setQuery('');
      toast.success(`Cambiado por ${ex.nameEs}`, { label: 'Deshacer', onClick: () => void workoutService.replaceExercise(workoutExerciseId, current) });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cambiar');
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Cambiar ejercicio" description={current ? `Alternativas a ${current.nameEs} para el mismo músculo.` : undefined}>
      <label className="mb-3 flex h-11 items-center gap-2 rounded-full border border-border bg-surface-2/70 px-3.5">
        <Search className="size-4 shrink-0 text-text-3" aria-hidden />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar otro ejercicio" aria-label="Buscar otro ejercicio" className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-3" />
      </label>
      {list.length ? (
        <ul className="divide-y divide-border/70 overflow-hidden rounded-[20px] border border-border bg-surface/70">
          {list.map((ex) => {
            const n = usage.get(ex.id) ?? 0;
            return (
              <li key={ex.id}>
                <button type="button" onClick={() => void pick(ex)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left active:bg-surface-2">
                  <ExerciseVisual exercise={ex} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-text">{ex.nameEs}</span>
                    <span className="block truncate text-caption text-text-3">
                      {ex.equipment.map((e) => t.equipment[e]).join(' · ')}
                      {n ? <span className="text-accent"> · {n === 1 ? 'hecho 1 vez' : `hecho ${n} veces`}</span> : null}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-8 text-center text-caption text-text-3">{query ? 'Ningún ejercicio con ese nombre.' : 'No hay alternativas para este músculo en tu biblioteca.'}</p>
      )}
    </Sheet>
  );
}
