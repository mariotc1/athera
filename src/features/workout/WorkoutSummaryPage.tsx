import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Check, Minus } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { groupsFromSnapshots } from '@/domain/planning';
import { workoutTotals } from '@/domain/workoutMetrics';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey, formatDuration, formatInt, formatVolume } from '@/lib/format';
import { cn } from '@/lib/cn';
import { workoutService } from '@/services/workoutService';
import { Badge, Button, Card, CardHeader, EmptyState, MetricCard, PageSkeleton } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useWorkoutBundle, useWorkoutRecords } from './hooks/useWorkout';
import { RecordList } from './components/RecordList';

function Delta({ current, previous, format }: { current: number; previous: number; format: (n: number) => string }) {
  const diff = current - previous;
  const pct = previous > 0 ? Math.round((diff / previous) * 100) : null;
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn('tabular inline-flex items-center gap-0.5 text-caption font-semibold', diff > 0 ? 'text-success' : diff < 0 ? 'text-warning' : 'text-text-3')}>
      <Icon className="size-3.5" aria-hidden />
      {diff === 0 ? 'igual' : `${diff > 0 ? '+' : '−'}${format(Math.abs(diff))}${pct !== null ? ` (${pct > 0 ? '+' : ''}${pct} %)` : ''}`}
    </span>
  );
}

export default function WorkoutSummaryPage() {
  const { id } = useParams();
  const bundle = useWorkoutBundle(id);
  const records = useWorkoutRecords(id);
  const prefs = usePreferences();
  const previous = useLiveQuery(() => (id ? workoutService.findPreviousComparable(id) : null), [id]);
  const navigate = useNavigate();

  if (bundle === undefined || records === undefined) return <PageSkeleton />;
  if (!bundle || bundle.workout.status !== 'completed') {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <EmptyState title="Resumen no disponible" actions={<Button onClick={() => navigate('/')}>Ir al inicio</Button>} />
      </div>
    );
  }

  const unit = prefs?.weightUnit ?? 'kg';
  const { workout, exercises, sets } = bundle;
  const totals = workoutTotals(exercises, sets);
  const groups = groupsFromSnapshots(exercises.map((e) => e.snapshot));
  const prevTotals = previous ? workoutTotals(previous.exercises, previous.sets) : null;
  const partial = workout.plannedExercises !== undefined && totals.completedExercises < workout.plannedExercises;

  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="text-center">
        <motion.div
          initial={{ scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.05 }}
          className="mx-auto flex size-16 items-center justify-center rounded-full bg-success text-white shadow-[0_10px_30px_-10px_var(--success)]"
        >
          <Check className="size-8" strokeWidth={3} />
        </motion.div>
        <p className="mt-4 text-caption font-semibold text-text-2">{capitalize(formatDateKey(workout.date))}</p>
        <h1 className="mt-1 text-display font-bold text-text">{workout.name}</h1>
        <div className="mt-2 flex justify-center gap-2">
          <Badge tone="success">Completado</Badge>
          {partial ? <Badge tone="warning">Parcial · {totals.completedExercises}/{workout.plannedExercises} ejercicios</Badge> : null}
        </div>
      </motion.div>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <MetricCard label="Duración" value={formatDuration(workout.durationSec ?? 0)} />
        <MetricCard label="Ejercicios" value={totals.completedExercises} />
        <MetricCard label="Series de trabajo" value={totals.workingSets} hint={totals.warmupSets ? `+${totals.warmupSets} de calentamiento` : undefined} />
        <MetricCard label="Repeticiones" value={formatInt(totals.totalReps)} />
        <MetricCard label="Volumen" value={totals.volumeKg ? formatVolume(totals.volumeKg, unit) : '—'} hint="Peso × repeticiones" />
        {totals.cardioSeconds ? <MetricCard label="Cardio" value={formatDuration(totals.cardioSeconds)} hint={totals.cardioDistanceKm ? `${totals.cardioDistanceKm} km` : undefined} /> : null}
      </div>

      <div className="mt-5 space-y-4">
        {records.length ? (
          <Card className="p-4">
            <CardHeader title={records.length === 1 ? 'Nuevo récord personal' : `${records.length} récords personales`} subtitle="Comparado con todo tu historial en ese ejercicio." />
            <div className="mt-3">
              <RecordList records={records} unit={unit} />
            </div>
          </Card>
        ) : null}

        {groups.length ? (
          <Card className="p-4">
            <CardHeader title="Grupos trabajados" />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {groups.map((g) => (
                <Badge key={g} tone="accent">
                  {t.groups[g]}
                </Badge>
              ))}
            </div>
          </Card>
        ) : null}

        <Card className="p-4">
          <CardHeader title="Frente a la sesión anterior" subtitle={previous ? `«${previous.workout.name}» · ${formatDateKey(previous.workout.date, "d 'de' MMMM")}` : undefined} />
          {previous && prevTotals ? (
            <dl className="mt-3 space-y-2.5">
              {[
                { label: 'Volumen', cur: totals.volumeKg, prev: prevTotals.volumeKg, fmt: (n: number) => formatVolume(n, unit) },
                { label: 'Series de trabajo', cur: totals.workingSets, prev: prevTotals.workingSets, fmt: (n: number) => formatInt(n) },
                { label: 'Repeticiones', cur: totals.totalReps, prev: prevTotals.totalReps, fmt: (n: number) => formatInt(n) },
                { label: 'Duración', cur: workout.durationSec ?? 0, prev: previous.workout.durationSec ?? 0, fmt: (n: number) => formatDuration(n) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 text-caption">
                  <dt className="text-text-2">{row.label}</dt>
                  <dd className="flex items-center gap-2">
                    <span className="tabular font-semibold text-text">{row.fmt(row.cur)}</span>
                    <Delta current={row.cur} previous={row.prev} format={row.fmt} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-caption text-text-2">Es la primera vez que registras esta sesión. La próxima vez verás aquí la comparación.</p>
          )}
        </Card>
      </div>

      <div className="mt-6 flex flex-col gap-2.5">
        <Button size="lg" block onClick={() => navigate('/', { replace: true })}>
          Volver al inicio
        </Button>
        <Button variant="secondary" block onClick={() => navigate(`/historial/${workout.id}`, { replace: true })}>
          Ver detalle del entrenamiento
        </Button>
      </div>
    </div>
  );
}
