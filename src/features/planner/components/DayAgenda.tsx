import { useState } from 'react';
import { Check, ChevronRight, History, Moon, Play, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { todayKey } from '@/domain/dates';
import type { DateKey, Exercise, ScheduledSession, Workout } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { capitalize, formatDateKey, formatDuration } from '@/lib/format';
import { Badge, Button } from '@/ui';
import { LogPastWorkoutSheet } from '@/features/workout/components/LogPastWorkoutSheet';
import { sessionMeta } from '../planText';
import { SessionStatusBadge } from './SessionStatusBadge';
import { SessionRecoveryHint } from '@/features/anatomy/components/RecoveryHints';

const PREVIEW = 4;

function setsLabel(s: ScheduledSession['exercises'][number], ex: Exercise | undefined): string {
  if (ex?.type === 'cardio') return `${s.durationMin ?? 0} min`;
  const reps = s.repsMin === s.repsMax ? `${s.repsMin}` : `${s.repsMin}–${s.repsMax}`;
  return ex?.type === 'duration' ? `${s.sets} × ${Math.round((s.durationMin ?? 0) * 60)} s` : `${s.sets} × ${reps}`;
}

/** Sesión del día seleccionado: qué incluye y la acción que toca según la fecha y su estado. */
function SessionPanel({ session, exerciseMap }: { session: ScheduledSession; exerciseMap: Map<string, Exercise> | undefined }) {
  const navigate = useNavigate();
  const [logOpen, setLogOpen] = useState(false);
  const today = todayKey();
  const inactive = ['moved', 'cancelled', 'skipped', 'abandoned'].includes(session.status);
  const overdue = session.status === 'planned' && session.date < today;
  const loggable = session.date < today && (session.status === 'planned' || session.status === 'skipped');
  const preview = session.exercises.slice(0, PREVIEW);
  const more = session.exercises.length - preview.length;

  return (
    <article className={cn('rounded-[28px] border bg-surface p-5', session.status === 'completed' ? 'border-success/30' : 'border-border', inactive && 'opacity-70')}>
      <Link to={`/plan/sesion/${session.id}`} className="block">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{t.sessionKinds[session.kind]}</span>
          {session.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
          {session.customized && session.templateId && session.status === 'planned' ? <Badge>Solo este día</Badge> : null}
          {session.status !== 'planned' || overdue ? <SessionStatusBadge status={session.status} overdue={overdue} /> : null}
        </div>
        <div className="mt-1.5 flex items-start justify-between gap-3">
          <h3 className={cn('text-[1.5rem] leading-[1.1] font-bold tracking-[-0.03em] text-text', inactive && 'line-through decoration-text-3')}>{session.name}</h3>
          <ChevronRight className="mt-1.5 size-5 shrink-0 text-text-3" aria-hidden />
        </div>
        <p className="mt-1 text-caption text-text-2">
          {sessionMeta(session)}
          {session.groups.length ? ` · ${session.groups.map((g) => t.groups[g]).join(', ')}` : ''}
        </p>
        {preview.length ? (
          <ul className="mt-4 space-y-2 border-t border-border/70 pt-4">
            {preview.map((pe, i) => {
              const ex = exerciseMap?.get(pe.exerciseId);
              return (
                <li key={pe.key} className="flex items-center gap-3 text-body">
                  <span className="w-4 text-center text-caption font-semibold text-text-3 tabular">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-text">{ex?.nameEs ?? 'Ejercicio'}</span>
                  <span className="shrink-0 text-caption text-text-2 tabular">{setsLabel(pe, ex)}</span>
                </li>
              );
            })}
            {more > 0 ? <li className="pl-7 text-caption text-text-3">+{more} más</li> : null}
          </ul>
        ) : null}
      </Link>
      <SessionRecoveryHint session={session} />

      {session.status === 'planned' && session.date === today ? (
        <Button size="lg" block className="mt-5" icon={<Play className="size-5 fill-current" />} onClick={() => navigate(`/entrenamiento?sesion=${session.id}`)}>
          Empezar
        </Button>
      ) : null}
      {session.status === 'in_progress' ? (
        <Button size="lg" block className="mt-5" icon={<Play className="size-5 fill-current" />} onClick={() => navigate('/entrenamiento')}>
          Reanudar
        </Button>
      ) : null}
      {loggable ? (
        <>
          <Button size="lg" block variant="secondary" className="mt-5" icon={<History className="size-5" />} onClick={() => setLogOpen(true)}>
            Registrar lo que hice
          </Button>
          <LogPastWorkoutSheet open={logOpen} onClose={() => setLogOpen(false)} sessionId={session.id} initialDate={session.date} defaultMinutes={session.estimatedMin} />
        </>
      ) : null}
      {session.status === 'completed' && session.workoutId ? (
        <Button size="lg" block variant="secondary" className="mt-5" onClick={() => navigate(`/historial/${session.workoutId}`)}>
          Ver entreno registrado
        </Button>
      ) : null}
    </article>
  );
}

/** Entreno hecho fuera del plan ese día (libre o registrado a posteriori). */
function FreeWorkoutRow({ workout }: { workout: Workout }) {
  return (
    <Link to={`/historial/${workout.id}`} className="flex items-center gap-4 rounded-[24px] border border-success/30 bg-surface px-5 py-4 active:bg-surface-2">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success">
        <Check className="size-5" strokeWidth={3} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-text">{workout.name}</span>
        <span className="block text-caption text-text-2">
          Completado fuera del plan{workout.durationSec ? ` · ${formatDuration(workout.durationSec)}` : ''}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
    </Link>
  );
}

/** «Sábado 12 de Diciembre»: día y mes con mayúscula inicial, como en un calendario. */
function dayTitle(date: DateKey): string {
  const [weekday, ...rest] = formatDateKey(date, "EEEE d 'de' MMMM").split(' ');
  const month = rest.pop() ?? '';
  return [capitalize(weekday ?? ''), ...rest, capitalize(month)].join(' ');
}

/**
 * Agenda del día seleccionado. Un día con sesión la muestra con su acción; un día libre es
 * descanso y, si aún no ha pasado, ofrece planificar una sesión ese día (solo ahí: en un día que
 * ya tiene sesión, añadir otra sería ruido).
 */
export function DayAgenda({
  date,
  sessions,
  freeWorkouts,
  exerciseMap,
  onAdd,
}: {
  date: DateKey;
  sessions: ScheduledSession[];
  freeWorkouts: Workout[];
  exerciseMap: Map<string, Exercise> | undefined;
  onAdd: (d: DateKey) => void;
}) {
  const today = todayKey();
  const isPast = date < today;
  return (
    <section aria-label={`Agenda del ${formatDateKey(date)}`}>
      <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
        <h2 className="text-headline font-bold text-text">
          {date === today ? <span className="mr-2 text-accent">Hoy</span> : null}
          {dayTitle(date)}
        </h2>
      </div>
      {sessions.length || freeWorkouts.length ? (
        <div className="space-y-3">
          {sessions.map((s) => (
            <SessionPanel key={s.id} session={s} exerciseMap={exerciseMap} />
          ))}
          {freeWorkouts.map((w) => (
            <FreeWorkoutRow key={w.id} workout={w} />
          ))}
        </div>
      ) : (
        <div className="rounded-[28px] border border-dashed border-border">
          <div className="flex items-center gap-4 px-5 py-6">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-text-2">
              <Moon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-text">Descanso</p>
              <p className="text-caption text-text-2">{isPast ? 'No hubo sesión este día.' : 'Recuperar también es entrenar.'}</p>
            </div>
          </div>
          {!isPast ? (
            <button
              type="button"
              onClick={() => onAdd(date)}
              aria-label={`Añadir sesión el ${formatDateKey(date)}`}
              className="flex min-h-12 w-full items-center justify-center gap-1.5 border-t border-dashed border-border text-caption font-semibold text-text-2 active:bg-surface-2"
            >
              <Plus className="size-4" aria-hidden />
              ¿Te apetece entrenar? Añade una sesión
            </button>
          ) : null}
        </div>
      )}
    </section>
  );
}
