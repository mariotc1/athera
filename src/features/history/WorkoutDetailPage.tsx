import { useState } from 'react';
import { ChevronRight, Pencil, Share, StickyNote, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { describeSet, workoutTotals } from '@/domain/workoutMetrics';
import type { ExerciseSet } from '@/domain/types';
import { groupsFromSnapshots } from '@/domain/planning';
import { isPartial } from '@/domain/activity';
import { completedExerciseIds } from '@/domain/workoutMetrics';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey, formatDuration, formatDurationShort, formatInstant, formatInt, formatPace, formatVolume, formatWeight } from '@/lib/format';
import { workoutService } from '@/services/workoutService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Badge, Button, EmptyState, Field, HeroGlow, IconButton, PageHeader, PageSkeleton, SectionTitle, Sheet, TextArea, TextInput } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { useWorkoutBundle, useWorkoutRecords } from '@/features/workout/hooks/useWorkout';
import { RecordList } from '@/features/workout/components/RecordList';
import { ShareSheet } from '@/features/share/ShareSheet';
import { workoutCard, workoutPhotoGym } from '@/features/share/cards';
import { useShareRings, useShareStats } from '@/features/share/useShareStats';
import { weekStartOf } from '@/domain/dates';

export default function WorkoutDetailPage() {
  const { id } = useParams();
  const bundle = useWorkoutBundle(id);
  const records = useWorkoutRecords(id);
  const prefs = usePreferences();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const shareData = useShareStats(id ? { workoutId: id } : null);
  const shareRings = useShareRings(bundle ? weekStartOf(bundle.workout.date) : null);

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

  const stats = [
    { label: 'Tiempo', value: workout.durationSec ? formatDurationShort(workout.durationSec) : '—' },
    { label: 'Series', value: formatInt(totals.workingSets) },
    { label: 'Reps', value: formatInt(totals.totalReps) },
    { label: 'Volumen', value: totals.volumeKg ? formatVolume(totals.volumeKg, unit) : '—' },
  ];
  const feedback = [
    workout.feedback?.energy ? `Acabaste: ${t.energy[workout.feedback.energy].toLowerCase()}` : null,
    workout.feedback?.difficulty ? `Dificultad ${workout.feedback.difficulty}/10` : null,
    workout.feedback?.feeling ? t.feelings[workout.feedback.feeling] : null,
  ].filter((x): x is string => !!x);

  return (
    <div className="relative">
      <HeroGlow height={320} />
      <div className="relative">
        <PageHeader
          back
          eyebrow={`${capitalize(formatDateKey(workout.date))} · ${formatInstant(workout.startedAt)}`}
          title={workout.name}
          subtitle={groups.length ? groups.map((g) => t.groups[g]).join(' · ') : undefined}
          actions={
            <>
              {workout.status === 'completed' ? (
                <IconButton label="Compartir este entreno" onClick={() => setShareOpen(true)}>
                  <Share className="size-5" />
                </IconButton>
              ) : null}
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
        <div className="space-y-5 px-5 lg:px-0">
          {workout.status !== 'completed' || partial ? (
            <div className="flex flex-wrap gap-1.5">
              {workout.status !== 'completed' ? <Badge tone="danger">{t.workoutStatus[workout.status]}</Badge> : null}
              {partial ? <Badge tone="warning">Parcial · {totals.completedExercises}/{workout.plannedExercises} ejercicios</Badge> : null}
            </div>
          ) : null}

          <dl className="grid grid-cols-4 divide-x divide-border rounded-[24px] border border-border bg-surface/70 py-4">
            {stats.map((m) => (
              <div key={m.label} className="min-w-0 px-2 text-center">
                <dt className="text-micro font-semibold tracking-[0.08em] text-text-3 uppercase">{m.label}</dt>
                <dd className="mt-1 truncate text-[1.0625rem] leading-none font-bold tracking-[-0.02em] text-text tabular">{m.value}</dd>
              </div>
            ))}
          </dl>

          {feedback.length || workout.notes ? (
            <div className="space-y-2">
              {feedback.length ? (
                <div className="flex flex-wrap gap-2">
                  {feedback.map((f) => (
                    <span key={f} className="inline-flex h-8 items-center rounded-full border border-border bg-surface/70 px-3 text-caption font-semibold text-text">
                      {f}
                    </span>
                  ))}
                </div>
              ) : null}
              {workout.notes ? (
                <p className="flex gap-2 px-1 text-caption text-text-2">
                  <StickyNote className="mt-0.5 size-3.5 shrink-0 text-text-3" aria-hidden /> {workout.notes}
                </p>
              ) : null}
            </div>
          ) : null}

          {records && records.length ? (
            <section>
              <SectionTitle>Récords conseguidos</SectionTitle>
              <div className="rounded-[24px] border border-accent/25 bg-surface/70 p-4">
                <RecordList records={records} unit={unit} />
              </div>
            </section>
          ) : null}

          <section>
            <SectionTitle>Ejercicios</SectionTitle>
            <div className="space-y-2.5">
              {exercises.map((we) => {
                const weSets = sets.filter((s) => s.workoutExerciseId === we.id);
                const best = bestSet(weSets.filter((s) => s.type !== 'warmup'));
                let n = 0;
                return (
                  <div key={we.id} className="rounded-[24px] border border-border bg-surface/70 p-4">
                    <Link to={`/progreso/ejercicio/${we.exerciseId}`} className="flex items-center gap-3">
                      <ExerciseVisual exercise={we.snapshot} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-text">{we.snapshot.nameEs}</span>
                        <span className="block truncate text-caption text-text-2">{we.snapshot.primaryMuscles.map((m) => t.muscles[m]).join(', ') || t.categories[we.snapshot.category]}</span>
                      </span>
                      {best && we.snapshot.type !== 'cardio' ? (
                        <span className="shrink-0 text-right">
                          <span className="block font-bold text-text tabular">{describeSet(best, we.snapshot, fmt)}</span>
                          <span className="block text-micro text-text-3">mejor serie</span>
                        </span>
                      ) : null}
                      <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
                    </Link>
                    {we.snapshot.type === 'cardio' ? (
                      <p className="mt-3 text-caption text-text tabular">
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
                      <ol className="mt-3 flex flex-wrap gap-1.5">
                        {weSets.map((s) => {
                          const label = s.type === 'warmup' ? 'C' : `${++n}${t.setTypesShort[s.type]}`;
                          return (
                            <li
                              key={s.id}
                              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-surface-2 px-2.5 text-caption tabular"
                              aria-label={`Serie ${label}: ${describeSet(s, we.snapshot, fmt)}${s.rir !== null ? `, RIR ${s.rir}` : ''}`}
                            >
                              <span className={s.type === 'warmup' ? 'font-bold text-warning' : 'font-bold text-text-3'}>{label}</span>
                              <span className="font-semibold text-text">{describeSet(s, we.snapshot, fmt)}</span>
                              {s.rir !== null ? <span className="text-text-3">RIR {s.rir === 5 ? '5+' : s.rir}</span> : null}
                            </li>
                          );
                        })}
                      </ol>
                    )}
                    {we.notes ? <p className="mt-2 text-caption text-text-2">{we.notes}</p> : null}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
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
      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Compartir tu entreno"
        fileName={`athera-${workout.date}.png`}
        text={`He entrenado ${workout.name} con ATHÉRA. Pruébala:`}
        build={() => (shareData ? workoutCard(workout, shareData, { figure: prefs?.bodyFigure ?? 'male' }) : null)}
        photo={() => (shareData ? workoutPhotoGym(workout, shareData, shareRings ?? [], prefs?.bodyFigure ?? 'male') : null)}
      />
    </div>
  );
}

/** Serie más pesada (y, a igual peso, con más repeticiones). */
function bestSet(sets: ExerciseSet[]): ExerciseSet | null {
  return sets.reduce<ExerciseSet | null>((a, s) => (!a || (s.weightKg ?? 0) > (a.weightKg ?? 0) || ((s.weightKg ?? 0) === (a.weightKg ?? 0) && (s.reps ?? 0) > (a.reps ?? 0)) ? s : a), null);
}
