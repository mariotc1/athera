import { useState } from 'react';
import { Archive, ChevronLeft, Pencil, Star, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { t } from '@/i18n/es';
import { exerciseService } from '@/services/exerciseService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Badge, Button, EmptyState, IconButton, PageHeader, PageSkeleton } from '@/ui';
import { useExercise, useFavoriteIds } from './hooks/useExercises';
import { ExerciseFormSheet } from './components/ExerciseFormSheet';
import { ExerciseHistoryPanel } from './components/ExerciseHistoryPanel';
import { ExerciseTechnique, MuscleStrip } from './components/ExerciseTechnique';
import { TechniqueFigure } from './components/ExerciseIllustration';

export default function ExerciseDetailPage() {
  const { id } = useParams();
  const exercise = useExercise(id);
  const favorites = useFavoriteIds();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);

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
      {/* Barra mínima: volver y, si el ejercicio es tuyo, editar y borrar. Sin título vacío que ocupe sitio. */}
      <div className="flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-1 lg:px-0 lg:pt-8">
        <IconButton label="Volver" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/ejercicios'))}>
          <ChevronLeft className="size-6" />
        </IconButton>
        {isCustom && !exercise.archived ? (
          <div className="flex items-center gap-1">
            <IconButton label="Editar" onClick={() => setEditing(true)}>
              <Pencil className="size-5" />
            </IconButton>
            <IconButton label="Eliminar" variant="danger" onClick={() => void remove()}>
              <Trash2 className="size-5" />
            </IconButton>
          </div>
        ) : null}
      </div>
      <div className="space-y-4 px-5 pb-6 lg:max-w-2xl lg:px-0">
        <header>
          {/* Favorito pegado al nombre, a mano del pulgar: no arriba del todo. */}
          <div className="-ml-2.5 flex items-center gap-1">
            <button
              type="button"
              aria-label={favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
              aria-pressed={favorite}
              onClick={() => void exerciseService.toggleFavorite(exercise.id, !favorite)}
              className="flex size-10 shrink-0 items-center justify-center rounded-full active:bg-surface-2"
            >
              <Star className={favorite ? 'size-[1.375rem] fill-warning text-warning' : 'size-[1.375rem] text-text-3'} />
            </button>
            <h1 className="text-[1.625rem] leading-[1.15] font-bold tracking-[-0.035em] text-balance text-text">{exercise.nameEs}</h1>
          </div>
          <p className="mt-1 text-caption text-text-2">
            {[exercise.equipment.map((e) => t.equipment[e]).join(' · '), t.difficulty[exercise.difficulty], exercise.defaultRestSec ? `descanso ${exercise.defaultRestSec} s` : null].filter(Boolean).join(' · ')}
          </p>
          {isCustom || exercise.archived ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {isCustom ? <Badge tone="outline">Propio</Badge> : null}
              {exercise.archived ? <Badge tone="warning" icon={<Archive className="size-3" />}>Archivado</Badge> : null}
            </div>
          ) : null}
        </header>

        {/* Cómo se ve el movimiento y, justo debajo, cómo se hace */}
        <TechniqueFigure exercise={exercise} />

        {/* La técnica, lo primero y sin desplegar */}
        <section aria-label="Cómo se hace" className="rounded-[24px] border border-border bg-surface/70 p-4">
          <ExerciseTechnique exercise={exercise} />
        </section>

        <section aria-label="Músculos implicados" className="rounded-[24px] border border-border bg-surface/70 px-4 py-3">
          <MuscleStrip exercise={exercise} />
        </section>

        <ExerciseHistoryPanel exerciseId={exercise.id} />
      </div>
      {isCustom ? <ExerciseFormSheet open={editing} onClose={() => setEditing(false)} exercise={exercise} /> : null}
    </div>
  );
}
