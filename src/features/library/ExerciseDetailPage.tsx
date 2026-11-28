import { useState, type ReactNode } from 'react';
import { AlertTriangle, Archive, Lightbulb, Pencil, Star, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { t } from '@/i18n/es';
import { exerciseService } from '@/services/exerciseService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Badge, Button, Card, EmptyState, IconButton, PageHeader, PageSkeleton, SectionTitle } from '@/ui';
import { useExercise, useFavoriteIds } from './hooks/useExercises';
import { ExerciseVisual } from './components/ExerciseVisual';
import { ExerciseFormSheet } from './components/ExerciseFormSheet';
import { ExerciseHistoryPanel } from './components/ExerciseHistoryPanel';
import { ExerciseMuscleMap } from '@/features/anatomy/ExerciseMuscleMap';

function Section({ title, icon, items }: { title: string; icon?: ReactNode; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <Card className="p-4">
        <ol className="space-y-3">
          {items.map((item, i) => (
            <li key={i} className="flex gap-3 text-body text-text">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[0.6875rem] font-bold text-text-2">
                {icon ?? i + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </Card>
    </section>
  );
}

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
      <div className="space-y-6 px-4 lg:px-0">
        <div className="flex items-start gap-4">
          <ExerciseVisual exercise={exercise} size="lg" />
          <div className="min-w-0 pt-1">
            <h1 className="text-title font-bold text-text">{exercise.nameEs}</h1>
            {exercise.nameEn ? <p className="mt-0.5 text-caption text-text-2">{exercise.nameEn}</p> : null}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Badge tone="accent">{t.categories[exercise.category]}</Badge>
              <Badge>{t.difficulty[exercise.difficulty]}</Badge>
              {isCustom ? <Badge tone="outline">Propio</Badge> : null}
              {exercise.archived ? <Badge tone="warning" icon={<Archive className="size-3" />}>Archivado</Badge> : null}
            </div>
          </div>
        </div>

        {exercise.primaryMuscles.length ? (
          <Card className="p-4">
            <ExerciseMuscleMap primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
          </Card>
        ) : null}

        <Card className="grid grid-cols-2 gap-x-4 gap-y-4 p-4">
          <Info label="Músculos principales" value={exercise.primaryMuscles.map((m) => t.muscles[m]).join(', ') || '—'} />
          <Info label="Secundarios" value={exercise.secondaryMuscles.map((m) => t.muscles[m]).join(', ') || '—'} />
          <Info label="Equipamiento" value={exercise.equipment.map((e) => t.equipment[e]).join(', ')} />
          <Info label="Patrón" value={t.patterns[exercise.movementPattern]} />
          <Info label="Registro" value={t.exerciseTypes[exercise.type]} />
          <Info label="Descanso sugerido" value={exercise.defaultRestSec ? `${exercise.defaultRestSec} s` : '—'} />
        </Card>

        <ExerciseHistoryPanel exerciseId={exercise.id} />

        <Section title="Ejecución" items={exercise.instructions} />
        <Section title="Consejos técnicos" icon={<Lightbulb className="size-3" />} items={exercise.tips} />
        <Section title="Errores comunes" icon={<AlertTriangle className="size-3" />} items={exercise.commonMistakes} />
      </div>
      {isCustom ? <ExerciseFormSheet open={editing} onClose={() => setEditing(false)} exercise={exercise} /> : null}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-micro font-semibold tracking-wide text-text-3 uppercase">{label}</p>
      <p className="mt-1 text-caption font-medium text-text">{value}</p>
    </div>
  );
}
