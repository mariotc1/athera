import { useState } from 'react';
import { Pencil, StickyNote, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { describeSet, estimatedOneRepMax, workoutTotals } from '@/domain/workoutMetrics';
import { groupsFromSnapshots } from '@/domain/planning';
import { isPartial } from '@/domain/activity';
import { completedExerciseIds } from '@/domain/workoutMetrics';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey, formatDuration, formatInstant, formatInt, formatPace, formatVolume, formatWeight } from '@/lib/format';
import { workoutService } from '@/services/workoutService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Badge, Button, Card, EmptyState, Field, IconButton, MetricCard, PageHeader, PageSkeleton, SectionTitle, Sheet, TextArea, TextInput } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { useWorkoutBundle, useWorkoutRecords } from '@/features/workout/hooks/useWorkout';
import { RecordList } from '@/features/workout/components/RecordList';

export default function WorkoutDetailPage() {
  const { id } = useParams();
  const bundle = useWorkoutBundle(id);
  const records = useWorkoutRecords(id);
  const prefs = usePreferences();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');

  if (bundle === undefined) return <PageSkeleton />;
  if (bundle === null) {
    return (
      <div>
        <PageHeader back="/historial" title="Entrenamiento" />
        <EmptyState title="Este entrenamiento no existe" actions={<Button onClick={() => navigate('/historial')}>Ver historial</Button>} />
      </div>
    );
  }
  const unit = prefs?.weightUnit ?? 'kg';
  const { workout, exercises, sets } = bundle;
  const totals = workoutTotals(exercises, sets);
  const groups = groupsFromSnapshots(exercises.map((e) => e.snapshot));
  const partial = workout.status === 'completed' && isPartial(workout, completedExerciseIds(exercises, sets).size);
  const fmt = (kg: number) => formatWeight(kg, unit);

  const remove = async () => {
    const ok = await confirmAction({
      title: '¿Eliminar este entrenamiento?',
      description: 'Se borrarán sus series y se recalcularán tus récords. Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    await workoutService.deleteWorkout(workout.id);
    toast.success('Entrenamiento eliminado');
    navigate('/historial', { replace: true });
  };

  return (
    <div>
      <PageHeader
        back
        eyebrow={`${capitalize(formatDateKey(workout.date))} · ${formatInstant(workout.startedAt)}`}
        title={workout.name}
        actions={
          <>
            <IconButton
              label="Editar nombre y notas"
              onClick={() => {
                setName(workout.name);
                setNotes(workout.notes ?? '');
                setEditing(true);
              }}
            >
              <Pencil className="size-5" />
            </IconButton>
            <IconButton label="Eliminar entrenamiento" variant="danger" onClick={() => void remove()}>
              <Trash2 className="size-5" />
            </IconButton>
          </>
        }
      />
      <div className="space-y-5 px-4 lg:px-0">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={workout.status === 'completed' ? 'success' : 'danger'}>{t.workoutStatus[workout.status]}</Badge>
          {partial ? <Badge tone="warning">Parcial · {totals.completedExercises}/{workout.plannedExercises} ejercicios</Badge> : null}
          {groups.map((g) => (
            <Badge key={g} tone="accent">
              {t.groups[g]}
            </Badge>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <MetricCard label="Duración" value={workout.durationSec ? formatDuration(workout.durationSec) : '—'} />
          <MetricCard label="Series de trabajo" value={totals.workingSets} />
          <MetricCard label="Repeticiones" value={formatInt(totals.totalReps)} />
          <MetricCard label="Volumen" value={totals.volumeKg ? formatVolume(totals.volumeKg, unit) : '—'} />
        </div>

        {workout.feedback || workout.notes ? (
          <Card className="space-y-2 p-4 text-caption">
            {workout.feedback?.energy ? <p className="text-text-2">Energía: <span className="font-semibold text-text">{workout.feedback.energy}/5</span></p> : null}
            {workout.feedback?.difficulty ? <p className="text-text-2">Dificultad percibida: <span className="font-semibold text-text">{workout.feedback.difficulty}/10</span></p> : null}
            {workout.feedback?.feeling ? <p className="text-text-2">Sensación: <span className="font-semibold text-text">{t.feelings[workout.feedback.feeling]}</span></p> : null}
            {workout.notes ? (
              <p className="flex gap-2 text-text">
                <StickyNote className="mt-0.5 size-3.5 shrink-0 text-text-3" aria-hidden /> {workout.notes}
              </p>
            ) : null}
          </Card>
        ) : null}

        {records && records.length ? (
          <section>
            <SectionTitle>Récords conseguidos</SectionTitle>
            <Card className="p-4">
              <RecordList records={records} unit={unit} />
            </Card>
          </section>
        ) : null}

        <section>
          <SectionTitle>Ejercicios</SectionTitle>
          <div className="space-y-2.5">
            {exercises.map((we) => {
              const weSets = sets.filter((s) => s.workoutExerciseId === we.id);
              let n = 0;
              return (
                <Card key={we.id} className="p-4">
                  <Link to={`/progreso/ejercicio/${we.exerciseId}`} className="flex items-center gap-3">
                    <ExerciseVisual exercise={we.snapshot} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-text">{we.snapshot.nameEs}</span>
                      <span className="block truncate text-caption text-text-2">{we.snapshot.primaryMuscles.map((m) => t.muscles[m]).join(', ') || t.categories[we.snapshot.category]}</span>
                    </span>
                  </Link>
                  {we.snapshot.type === 'cardio' ? (
                    <p className="tabular mt-3 text-caption text-text">
                      {[
                        we.cardio?.durationSec ? formatDuration(we.cardio.durationSec) : null,
                        we.cardio?.distanceKm ? `${we.cardio.distanceKm} km` : null,
                        we.cardio?.durationSec && we.cardio.distanceKm ? formatPace(we.cardio.durationSec, we.cardio.distanceKm) : null,
                        we.cardio?.inclinePct ? `${we.cardio.inclinePct} % incl.` : null,
                        we.cardio?.avgHeartRate ? `${we.cardio.avgHeartRate} ppm` : null,
                        we.cardio?.calories ? `${we.cardio.calories} kcal` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  ) : (
                    <ol className="mt-3 space-y-1">
                      {weSets.map((s) => {
                        const label = s.type === 'warmup' ? 'C' : `${++n}${t.setTypesShort[s.type]}`;
                        const e1rm = we.snapshot.type === 'weight_reps' && s.type !== 'warmup' ? estimatedOneRepMax(s.weightKg, s.reps) : null;
                        return (
                          <li key={s.id} className="tabular flex items-center gap-3 rounded-lg px-2 py-1.5 text-caption odd:bg-surface-2/60">
                            <span className={`w-6 font-bold ${s.type === 'warmup' ? 'text-warning' : 'text-text-3'}`}>{label}</span>
                            <span className="flex-1 font-semibold text-text">{describeSet(s, we.snapshot, fmt)}</span>
                            {s.rir !== null ? <span className="text-text-2">RIR {s.rir === 5 ? '5+' : s.rir}</span> : null}
                            {e1rm ? <span className="text-text-3" title="1RM estimado, no medido">e1RM {fmt(e1rm)}</span> : null}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  {we.notes ? <p className="mt-2 text-caption text-text-2">{we.notes}</p> : null}
                </Card>
              );
            })}
          </div>
        </section>
      </div>

      <Sheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar entrenamiento"
        footer={
          <Button
            block
            disabled={name.trim().length < 2}
            onClick={async () => {
              await workoutService.updateCompleted(workout.id, { name: name.trim(), notes: notes.trim() || undefined });
              setEditing(false);
              toast.success('Entrenamiento actualizado');
            }}
          >
            Guardar
          </Button>
        }
      >
        <div className="space-y-4">
          <Field label="Nombre" htmlFor="wd-name">
            <TextInput id="wd-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          </Field>
          <Field label="Notas" htmlFor="wd-notes">
            <TextArea id="wd-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </Sheet>
    </div>
  );
}
