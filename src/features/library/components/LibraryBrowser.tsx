import { useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, HeartPulse, Info, PersonStanding, Search, SearchX, UserRound, X } from 'lucide-react';
import { filterExercises } from '@/domain/exerciseSearch';
import { GROUP_MUSCLES, MUSCULAR_GROUPS } from '@/domain/muscles';
import { EQUIPMENT, MUSCLE_IDS, type Equipment, type Exercise, type MuscleId, type TrainingGroup } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatWeight } from '@/lib/format';
import { Chip, EmptyState, Skeleton } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useExercises, useFavoriteIds, useLastPerformance, useRecentExerciseIds } from '../hooks/useExercises';
import { ExerciseRow } from './ExerciseRow';
import { MuscleThumb } from './ExerciseVisual';

const GROUPS: TrainingGroup[] = [...MUSCULAR_GROUPS, 'cardio', 'mobility'];
const HOME_LIST = 5;

type Collection = TrainingGroup | 'custom';

/**
 * Buscador de ejercicios compartido por la biblioteca, el entreno activo y el planificador.
 * Sin escribir nada enseña lo que usas (recientes y favoritos) y una cuadrícula por músculo;
 * al elegir un grupo, la lista se filtra y el equipamiento aparece como segundo filtro.
 */
export function LibraryBrowser({
  selectedIds,
  onToggle,
  linkTo,
  initialGroup = null,
  stickyTop = 'top-[env(safe-area-inset-top)]',
  stickyBg = 'bg-bg/92',
  onInfo,
  onCollectionChange,
}: {
  selectedIds?: readonly string[];
  onToggle?: (exercise: Exercise) => void;
  linkTo?: (exercise: Exercise) => string;
  initialGroup?: TrainingGroup | 'custom' | null;
  stickyTop?: string;
  /** Fondo de la cabecera fija: debe coincidir con la superficie que la contiene. */
  stickyBg?: string;
  /** Muestra un botón (i) por ejercicio para ver su técnica sin salir. */
  onInfo?: (exercise: Exercise) => void;
  /** Avisa del grupo abierto, para poder recuperarlo al volver (ver `pickerStore`). */
  onCollectionChange?: (collection: TrainingGroup | 'custom' | null) => void;
}) {
  const exercises = useExercises();
  const favorites = useFavoriteIds();
  const recent = useRecentExerciseIds();
  const last = useLastPerformance();
  const prefs = usePreferences();
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState<Collection | null>(initialGroup);
  const [equipment, setEquipment] = useState<Equipment | null>(null);

  const unit = prefs?.weightUnit ?? 'kg';
  const byId = useMemo(() => new Map((exercises ?? []).map((e) => [e.id, e])), [exercises]);
  const inCollection = useMemo(() => {
    if (!exercises || !collection) return [];
    return collection === 'custom' ? filterExercises(exercises, { source: 'custom' }) : filterExercises(exercises, { group: collection });
  }, [exercises, collection]);
  const counts = useMemo(() => new Map(GROUPS.map((g) => [g, exercises ? filterExercises(exercises, { group: g }).length : 0])), [exercises]);

  const results = useMemo(() => {
    if (!exercises) return undefined;
    if (query) return filterExercises(exercises, { query, group: collection && collection !== 'custom' ? collection : null, source: collection === 'custom' ? 'custom' : 'all' });
    return equipment ? inCollection.filter((e) => e.equipment.includes(equipment)) : inCollection;
  }, [exercises, query, collection, equipment, inCollection]);

  const pick = (c: Collection | null) => {
    setCollection(c);
    onCollectionChange?.(c);
    setEquipment(null);
  };

  const detail = (e: Exercise, withMuscles: boolean): ReactNode => {
    const eq = e.equipment.map((x) => t.equipment[x]).join(' · ');
    // Solo el músculo principal: la marca del usuario siempre tiene que caber.
    const muscles = withMuscles && e.type !== 'cardio' && e.primaryMuscles[0] ? t.muscles[e.primaryMuscles[0]] : '';
    const l = last?.get(e.id);
    const lastText = l ? (l.weightKg !== null ? `${formatWeight(l.weightKg, unit)} × ${l.reps}` : `${l.reps} reps`) : null;
    return (
      <>
        {[muscles, eq].filter(Boolean).join(' · ')}
        {lastText ? <span className="text-accent"> · última {lastText}</span> : null}
      </>
    );
  };

  const list = (items: Exercise[], withMuscles: boolean) => (
    <ul className="divide-y divide-border/70 overflow-hidden rounded-[22px] border border-border bg-surface/70">
      {items.map((e) => (
        <li key={e.id} className={cn('flex items-center transition-colors', selectedIds?.includes(e.id) && 'bg-accent/[0.06]')}>
          <div className="min-w-0 flex-1">
            <ExerciseRow
              exercise={e}
              favorite={favorites?.has(e.id)}
              selected={selectedIds?.includes(e.id)}
              onSelect={onToggle ? () => onToggle(e) : undefined}
              to={linkTo?.(e)}
              detail={detail(e, withMuscles)}
              tint={!onInfo}
            />
          </div>
          {onInfo ? (
            <button type="button" aria-label={`Técnica de ${e.nameEs}`} onClick={() => onInfo(e)} className="mr-2 -ml-2 flex size-10 shrink-0 items-center justify-center rounded-full text-text-3 active:bg-surface-2 active:text-accent">
              <Info className="size-[1.125rem]" />
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );

  const recentList = (recent ?? []).map((id) => byId.get(id)).filter((e): e is Exercise => !!e).slice(0, HOME_LIST);
  const favoriteList = (exercises ?? []).filter((e) => favorites?.has(e.id)).slice(0, HOME_LIST);
  const customCount = (exercises ?? []).filter((e) => e.source === 'custom').length;
  const equipmentHere = EQUIPMENT.filter((eq) => inCollection.some((e) => e.equipment.includes(eq)));
  const title = collection === 'custom' ? 'Tus ejercicios' : collection ? t.groups[collection] : null;

  return (
    <div>
      <div className={cn('sticky z-10 -mx-4 space-y-3 px-4 pt-1 pb-3 backdrop-blur-xl lg:mx-0 lg:px-0', stickyBg, stickyTop)}>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-text-3" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={title ? `Buscar en ${title.toLowerCase()}` : 'Buscar ejercicio'}
            aria-label="Buscar ejercicio"
            className="h-11 w-full rounded-[14px] border border-border bg-surface pr-10 pl-10 text-text placeholder:text-text-3 focus:border-accent focus:ring-3 focus:ring-accent/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button type="button" aria-label="Borrar búsqueda" onClick={() => setQuery('')} className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-surface-3 text-text-2">
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
        {collection ? (
          <>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => pick(null)} className="-ml-1.5 flex min-h-9 items-center gap-0.5 rounded-full pr-2 text-caption font-semibold text-text-2 active:text-text" aria-label="Volver a todos los grupos">
                <ChevronLeft className="size-4.5" aria-hidden /> Grupos
              </button>
              <h3 className="ml-1 text-headline font-bold text-text">{title}</h3>
              <span className="ml-1.5 text-caption text-text-3 tabular">{results?.length ?? 0}</span>
            </div>
            {!query && equipmentHere.length > 1 ? (
              <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Equipamiento">
                <Chip selected={equipment === null} onClick={() => setEquipment(null)}>
                  Todo
                </Chip>
                {equipmentHere.map((eq) => (
                  <Chip key={eq} selected={equipment === eq} onClick={() => setEquipment(equipment === eq ? null : eq)}>
                    {t.equipment[eq]}
                  </Chip>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {!exercises || !results ? (
        <div className="grid grid-cols-3 gap-2 pt-2">
          {Array.from({ length: 9 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-[20px]" />
          ))}
        </div>
      ) : query || collection ? (
        results.length ? (
          list(results, !collection || collection === 'custom' || !!query)
        ) : (
          <EmptyState icon={<SearchX className="size-6" />} title="Sin resultados" description={collection === 'custom' && !query ? 'Crea tus propios ejercicios si no encuentras alguno en la biblioteca.' : 'Prueba con otro nombre.'} />
        )
      ) : (
        <div className="space-y-6">
          {recentList.length ? (
            <section aria-label="Recientes">
              <h3 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Recientes</h3>
              {list(recentList, true)}
            </section>
          ) : null}
          {favoriteList.length ? (
            <section aria-label="Favoritos">
              <h3 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Favoritos</h3>
              {list(favoriteList, true)}
            </section>
          ) : null}
          <section aria-label="Por músculo">
            <h3 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Por músculo</h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {GROUPS.map((g) => (
                <GroupTile key={g} label={t.groups[g]} count={counts.get(g) ?? 0} onClick={() => pick(g)} visual={g === 'cardio' ? <CardioThumb /> : g === 'mobility' ? <MobilityThumb /> : <MuscleThumb primary={GROUP_MUSCLES[g]} secondary={[]} />} />
              ))}
              {customCount ? <GroupTile label="Tus ejercicios" count={customCount} onClick={() => pick('custom')} visual={<UserRound className="size-7 text-accent" />} /> : null}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/** Cardio y movilidad con el mismo lenguaje que los músculos: la figura y un icono pequeño. */
const CARDIO_MUSCLES: MuscleId[] = ['quads', 'hamstrings', 'glutes', 'calves'];
function CardioThumb() {
  return (
    <span className="relative flex size-full items-center justify-center">
      <MuscleThumb primary={CARDIO_MUSCLES} secondary={[]} />
      <span className="absolute right-1 bottom-1 flex size-5 items-center justify-center rounded-full bg-accent text-accent-text">
        <HeartPulse className="size-3" strokeWidth={2.6} aria-hidden />
      </span>
    </span>
  );
}
function MobilityThumb() {
  return (
    <span className="relative flex size-full items-center justify-center">
      <MuscleThumb primary={[]} secondary={MUSCLE_IDS} />
      <span className="absolute right-1 bottom-1 flex size-5 items-center justify-center rounded-full bg-accent text-accent-text">
        <PersonStanding className="size-3" strokeWidth={2.6} aria-hidden />
      </span>
    </span>
  );
}

function GroupTile({ label, count, visual, onClick }: { label: string; count: number; visual: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={`${label}, ${count} ejercicios`} className="flex flex-col items-center gap-1.5 rounded-[20px] border border-border bg-surface/70 px-2 pt-2.5 pb-2 active:scale-[0.98] active:bg-surface-2">
      <span className="flex size-14 items-center justify-center overflow-hidden rounded-[16px] bg-surface-2" aria-hidden>
        {visual}
      </span>
      <span className="w-full truncate text-center text-caption font-semibold text-text">{label}</span>
      <span className="-mt-1 text-micro text-text-3 tabular">{count}</span>
    </button>
  );
}
