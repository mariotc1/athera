import { useMemo, useState } from 'react';
import { Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { filterExercises } from '@/domain/exerciseSearch';
import { EQUIPMENT, type Equipment, type Exercise, type TrainingGroup } from '@/domain/types';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Button, Chip, ChipGroup, EmptyState, Segmented, Sheet, Skeleton } from '@/ui';
import { useExercises, useFavoriteIds, useRecentExerciseIds } from '../hooks/useExercises';
import { ExerciseRow } from './ExerciseRow';

type Scope = 'all' | 'favorites' | 'recent' | 'custom';

const SCOPES = [
  { value: 'all', label: 'Todos' },
  { value: 'favorites', label: 'Favoritos' },
  { value: 'recent', label: 'Recientes' },
  { value: 'custom', label: 'Propios' },
] as const;

const GROUP_FILTERS: TrainingGroup[] = [...MUSCULAR_GROUPS, 'cardio', 'mobility'];

export function LibraryBrowser({
  selectedIds,
  onToggle,
  linkTo,
  initialGroup = null,
  stickyTop = 'top-[env(safe-area-inset-top)]',
  stickyBg = 'bg-bg/92',
}: {
  selectedIds?: readonly string[];
  onToggle?: (exercise: Exercise) => void;
  linkTo?: (exercise: Exercise) => string;
  initialGroup?: TrainingGroup | null;
  stickyTop?: string;
  /** Fondo de la cabecera fija: debe coincidir con la superficie que la contiene. */
  stickyBg?: string;
}) {
  const exercises = useExercises();
  const favorites = useFavoriteIds();
  const recent = useRecentExerciseIds();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [group, setGroup] = useState<TrainingGroup | null>(initialGroup);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const results = useMemo(() => {
    if (!exercises) return undefined;
    const onlyIds =
      scope === 'favorites' ? favorites : scope === 'recent' ? new Set(recent ?? []) : undefined;
    const list = filterExercises(exercises, {
      query,
      group,
      equipment,
      onlyIds,
      source: scope === 'custom' ? 'custom' : 'all',
    });
    if (scope === 'recent' && recent && !query) {
      const order = new Map(recent.map((id, i) => [id, i]));
      list.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    }
    return list;
  }, [exercises, favorites, recent, query, scope, group, equipment]);

  const activeFilters = equipment.length + (group ? 1 : 0);

  const emptyCopy: Record<Scope, { title: string; description: string }> = {
    all: { title: 'Sin resultados', description: 'Prueba con otro nombre o quita algún filtro.' },
    favorites: { title: 'Aún no tienes favoritos', description: 'Marca con una estrella los ejercicios que más usas para encontrarlos rápido.' },
    recent: { title: 'Sin ejercicios recientes', description: 'Aquí aparecerán los ejercicios de tus últimos entrenamientos.' },
    custom: { title: 'Sin ejercicios propios', description: 'Crea tus propios ejercicios si no encuentras alguno en la biblioteca.' },
  };

  return (
    <div>
      <div className={cn('sticky z-10 -mx-4 space-y-3 px-4 pt-1 pb-3 backdrop-blur-xl lg:mx-0 lg:px-0', stickyBg, stickyTop)}>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-text-3" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar ejercicio"
              aria-label="Buscar ejercicio"
              className="h-11 w-full rounded-[13px] border border-border bg-surface pr-10 pl-10 text-text placeholder:text-text-3 focus:border-accent focus:ring-3 focus:ring-accent/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button type="button" aria-label="Borrar búsqueda" onClick={() => setQuery('')} className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-surface-3 text-text-2">
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-label="Filtros"
            className={cn('relative flex size-11 shrink-0 items-center justify-center rounded-[13px] border', activeFilters ? 'border-accent bg-accent-soft text-accent' : 'border-border bg-surface text-text-2')}
          >
            <SlidersHorizontal className="size-4.5" />
            {activeFilters ? (
              <span className="absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full bg-accent text-[0.625rem] font-bold text-accent-text">{activeFilters}</span>
            ) : null}
          </button>
        </div>
        <Segmented options={SCOPES} value={scope} onChange={setScope} size="sm" ariaLabel="Colección" />
        <div className="relative -mx-4 lg:mx-0">
          <div className="scrollbar-none flex gap-2 overflow-x-auto px-4 pr-10 lg:flex-wrap lg:px-0 lg:pr-0">
            <Chip selected={group === null} onClick={() => setGroup(null)}>
              Todos
            </Chip>
            {GROUP_FILTERS.map((g) => (
              <Chip key={g} selected={group === g} onClick={() => setGroup(group === g ? null : g)}>
                {t.groups[g]}
              </Chip>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-bg to-transparent lg:hidden" aria-hidden />
        </div>
      </div>

      {!results ? (
        <div className="space-y-2 pt-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <EmptyState icon={<SearchX className="size-6" />} {...emptyCopy[query || activeFilters ? 'all' : scope]} />
      ) : (
        <>
          <p className="px-1 pb-2 text-caption text-text-3">{results.length === 1 ? '1 ejercicio' : `${results.length} ejercicios`}</p>
          <ul className="divide-y divide-border overflow-hidden rounded-[22px] border border-border bg-surface">
            {results.map((e) => (
              <li key={e.id}>
                <ExerciseRow
                  exercise={e}
                  favorite={favorites?.has(e.id)}
                  selected={selectedIds?.includes(e.id)}
                  onSelect={onToggle ? () => onToggle(e) : undefined}
                  to={linkTo?.(e)}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtros"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => { setEquipment([]); setGroup(null); }}>
              Limpiar
            </Button>
            <Button className="min-w-0 flex-1" onClick={() => setFiltersOpen(false)}>
              Ver resultados
            </Button>
          </div>
        }
      >
        <h3 className="mb-2.5 text-caption font-semibold text-text-2">Equipamiento</h3>
        <ChipGroup options={EQUIPMENT.map((v) => ({ value: v, label: t.equipment[v] }))} value={equipment} onChange={setEquipment} />
        <h3 className="mt-5 mb-2.5 text-caption font-semibold text-text-2">Grupo muscular</h3>
        <ChipGroup
          multiple={false}
          options={GROUP_FILTERS.map((v) => ({ value: v, label: t.groups[v] }))}
          value={group ? [group] : []}
          onChange={(v) => setGroup(v[0] === group ? null : (v[0] ?? null))}
        />
      </Sheet>
    </div>
  );
}
