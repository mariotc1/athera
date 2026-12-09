import { useState, type ReactNode } from 'react';
import { AlertTriangle, Archive, ChevronDown, Lightbulb, Pencil, Star, Trash2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useNavigate, useParams } from 'react-router-dom';
import { t } from '@/i18n/es';
import { exerciseService } from '@/services/exerciseService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Badge, Button, EmptyState, IconButton, PageHeader, PageSkeleton } from '@/ui';
import { useExercise, useFavoriteIds } from './hooks/useExercises';
import { ExerciseFormSheet } from './components/ExerciseFormSheet';
import { ExerciseHistoryPanel } from './components/ExerciseHistoryPanel';
import { ExerciseMuscleMap } from '@/features/anatomy/ExerciseMuscleMap';

function Steps({ title, icon, items }: { title?: string; icon?: ReactNode; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      {title ? <h3 className="mb-2 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{title}</h3> : null}
      <ol className="space-y-2.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 text-caption text-text">
            <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[0.6875rem] font-bold text-text-2">{icon ?? i + 1}</span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function ExerciseDetailPage() {
  const { id } = useParams();
  const exercise = useExercise(id);
  const favorites = useFavoriteIds();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [techOpen, setTechOpen] = useState(false);

  if (exercise === undefined) return <PageSkeleton />;
  if (exercise === null) {
    return (
      <div>
        <PageHeader back="/ejercicios" title="Ejercicio" />
        <EmptyState title="Este ejercicio no existe" description="Puede que se haya eliminado." actions={<Button onClick={() => navigate('/ejercicios')}>Ver biblioteca</Button>} />
      </div>
    );
  }

  const favorite = favorites?.has(exercise.id) ?? false;
  const isCustom = exercise.source === 'custom';

  const remove = async () => {
    const ok = await confirmAction({
      title: '¿Eliminar este ejercicio?',
      description: 'Si ya lo has usado en algún entrenamiento, se archivará: desaparecerá de la biblioteca pero tu historial lo conservará.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    const result = await exerciseService.removeCustom(exercise.id);
    toast.success(result === 'archived' ? 'Ejercicio archivado. Tu historial se conserva.' : 'Ejercicio eliminado');
    navigate('/ejercicios');
  };

  return (
    <div>
      <PageHeader
        back
        title=""
        className="pb-0"
        actions={
          <>
            <IconButton label={favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'} onClick={() => void exerciseService.toggleFavorite(exercise.id, !favorite)}>
              <Star className={favorite ? 'size-5 fill-warning text-warning' : 'size-5'} />
            </IconButton>
            {isCustom && !exercise.archived ? (
              <>
                <IconButton label="Editar" onClick={() => setEditing(true)}>
                  <Pencil className="size-5" />
                </IconButton>
                <IconButton label="Eliminar" variant="danger" onClick={() => void remove()}>
                  <Trash2 className="size-5" />
                </IconButton>
              </>
            ) : null}
          </>
        }
      />
      <div className="space-y-5 px-5 lg:px-0">
        <header>
          <h1 className="text-[1.75rem] leading-[1.1] font-bold tracking-[-0.035em] text-balance text-text">{exercise.nameEs}</h1>
          <p className="mt-1 text-caption text-text-2">
            {[exercise.type === 'cardio' ? t.categories.cardio : exercise.primaryMuscles.map((m) => t.muscles[m]).join(', '), exercise.equipment.map((e) => t.equipment[e]).join(' · ')].filter(Boolean).join(' · ')}
          </p>
          {isCustom || exercise.archived ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {isCustom ? <Badge tone="outline">Propio</Badge> : null}
              {exercise.archived ? <Badge tone="warning" icon={<Archive className="size-3" />}>Archivado</Badge> : null}
            </div>
          ) : null}
        </header>

        <ExerciseHistoryPanel exerciseId={exercise.id} />

        {exercise.primaryMuscles.length ? (
          <section aria-label="Músculos implicados" className="rounded-[24px] border border-border bg-surface/70 p-4">
            <ExerciseMuscleMap primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
            <p className="mt-3 text-center text-caption text-text-2">
              <span className="font-semibold text-text">{exercise.primaryMuscles.map((m) => t.muscles[m]).join(', ')}</span>
              {exercise.secondaryMuscles.length ? ` · también ${exercise.secondaryMuscles.map((m) => t.muscles[m].toLowerCase()).join(', ')}` : ''}
            </p>
          </section>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {[t.exerciseTypes[exercise.type], exercise.defaultRestSec ? `Descanso ${exercise.defaultRestSec} s` : null, t.difficulty[exercise.difficulty]]
            .filter((x): x is string => !!x)
            .map((x) => (
              <span key={x} className="inline-flex h-8 items-center rounded-full border border-border bg-surface/70 px-3 text-caption font-medium text-text-2">
                {x}
              </span>
            ))}
        </div>

        {exercise.instructions.length || exercise.tips.length || exercise.commonMistakes.length ? (
          <section className="overflow-hidden rounded-[24px] border border-border bg-surface/70">
            <button type="button" onClick={() => setTechOpen(!techOpen)} aria-expanded={techOpen} className="flex min-h-13 w-full items-center justify-between px-4 py-3.5 text-left">
              <span className="font-semibold text-text">Cómo se hace</span>
              <ChevronDown className={cn('size-4 text-text-3 transition-transform', techOpen && 'rotate-180')} aria-hidden />
            </button>
            {techOpen ? (
              <div className="space-y-5 border-t border-border/70 px-4 pt-4 pb-5">
                <Steps items={exercise.instructions} />
                <Steps title="Consejos" icon={<Lightbulb className="size-3" />} items={exercise.tips} />
                <Steps title="Errores comunes" icon={<AlertTriangle className="size-3" />} items={exercise.commonMistakes} />
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
      {isCustom ? <ExerciseFormSheet open={editing} onClose={() => setEditing(false)} exercise={exercise} /> : null}
    </div>
  );
}
