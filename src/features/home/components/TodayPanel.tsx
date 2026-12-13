import type { ReactNode } from 'react';
import { Check, ChevronRight, Clock, Moon, Play, WandSparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { PlannedExercise, ScheduledSession, Workout } from '@/domain/types';
import { formatDateKey } from '@/lib/format';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Badge, Button, IconButton } from '@/ui';
import { MASCOT_NAME } from '@/ui/Mascot';
import { planService } from '@/services/planService';
import { useExerciseMap } from '@/features/library/hooks/useExercises';

/** Ejercicios visibles en la tarjeta de hoy: lo justo para saber qué toca sin empujar la semana. */
const PREVIEW = 4;

function Shell({ eyebrow, accent, children }: { eyebrow: ReactNode; accent?: boolean; children: ReactNode }) {
  return (
    <section
      aria-label="Hoy"
      className={cn('relative overflow-hidden rounded-[28px] border bg-surface p-4.5 lg:p-6', accent ? 'border-accent/25' : 'border-border')}
    >
      {accent ? (
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full bg-[radial-gradient(circle,var(--hero-glow),transparent_70%)]" />
      ) : null}
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{eyebrow}</div>
        {children}
      </div>
    </section>
  );
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="mt-1.5 text-[1.5rem] leading-[1.1] font-bold tracking-[-0.035em] text-balance text-text">{children}</h2>;
}

/**
 * El bloque principal del inicio: qué toca hoy y un único botón para hacerlo.
 * Cubre todos los estados: en curso, planificado, hecho, descanso y sin plan.
 */
export function TodayPanel({
  sessions,
  hasPlan,
  inProgress,
  onStartFree,
  onPlanToday,
  freeToday = [],
}: {
  sessions: ScheduledSession[];
  hasPlan: boolean;
  inProgress?: Workout | null;
  onStartFree: () => void;
  /** Planificar una sesión hoy (día de descanso): abre «¿Qué entrenas?». */
  onPlanToday?: () => void;
  /** Entrenos de hoy fuera del plan (libres o registrados): también cuentan como hecho. */
  freeToday?: Workout[];
}) {
  const navigate = useNavigate();
  const exerciseMap = useExerciseMap();

  if (inProgress) {
    return (
      <Shell
        accent
        eyebrow={
          <span className="flex items-center gap-2 text-accent">
            <span className="size-1.5 animate-pulse rounded-full bg-accent" /> {inProgress.loggedAfter ? 'Registro a medias' : 'En curso'}
          </span>
        }
      >
        <Title>{inProgress.name}</Title>
        <p className="mt-1.5 text-body text-text-2">
          {inProgress.loggedAfter ? `Del ${formatDateKey(inProgress.date, "EEEE d 'de' MMMM")}. Tus series están guardadas.` : 'Tus series están guardadas.'}
        </p>
        <Button size="lg" block className="mt-5" icon={<Play className="size-5 fill-current" />} onClick={() => navigate('/entrenamiento')}>
          Reanudar
        </Button>
      </Shell>
    );
  }

  const pending = sessions.filter((s) => s.status === 'planned');
  const done = sessions.filter((s) => s.status === 'completed');
  const main = pending[0];

  if (main) {
    const shown = main.exercises.slice(0, PREVIEW);
    const rest = main.exercises.length - shown.length;
    return (
      <Shell
        accent
        eyebrow={
          <>
            <span className="text-accent">Hoy</span>
            {main.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
            {pending.length > 1 ? <Badge>+{pending.length - 1} más</Badge> : null}
            <span className="ml-auto flex items-center gap-1 tracking-normal normal-case">
              <Clock className="size-3.5" aria-hidden />~{main.estimatedMin} min
            </span>
          </>
        }
      >
        <Title>{main.name}</Title>
        {shown.length ? (
          <ul className="mt-2.5 space-y-1 text-caption" aria-label="Ejercicios de hoy">
            {shown.map((pe) => (
              <li key={pe.key} className="flex items-baseline gap-3">
                <span className="min-w-0 flex-1 truncate text-text-2">{exerciseMap?.get(pe.exerciseId)?.nameEs ?? 'Ejercicio'}</span>
                <span className="shrink-0 font-semibold text-text tabular">{plannedDose(pe)}</span>
              </li>
            ))}
            {rest > 0 ? <li className="text-text-3">+{rest} {rest === 1 ? 'ejercicio más' : 'ejercicios más'}</li> : null}
          </ul>
        ) : (
          <p className="mt-1.5 text-caption text-text-2">{main.groups.length ? main.groups.map((g) => t.groups[g]).join(' · ') : t.sessionKinds[main.kind]}</p>
        )}
        <div className="mt-4 flex gap-2.5">
          <Button size="lg" className="flex-1" icon={<Play className="size-5 fill-current" />} onClick={() => navigate(`/entrenamiento?sesion=${main.id}`)}>
            Empezar
          </Button>
          <IconButton label="Ver sesión" size="lg" variant="secondary" onClick={() => navigate(`/plan/sesion/${main.id}`)}>
            <ChevronRight className="size-5" />
          </IconButton>
        </div>
      </Shell>
    );
  }

  // Lo hecho hoy: sesiones del plan completadas y entrenos por tu cuenta.
  const doneToday = [...done.map((s) => ({ name: s.name, workoutId: s.workoutId })), ...freeToday.map((w) => ({ name: w.name, workoutId: w.id }))];
  if (doneToday.length) {
    return (
      <Shell
        eyebrow={
          <span className="flex items-center gap-1.5 text-success">
            <Check className="size-3.5" strokeWidth={3} aria-hidden /> Hecho por hoy
          </span>
        }
      >
        <Title>{doneToday.map((s) => s.name).join(' · ')}</Title>
        <div className="mt-5 flex gap-2.5">
          {doneToday[0]?.workoutId ? (
            <Button size="lg" variant="secondary" className="flex-1 whitespace-nowrap" onClick={() => navigate(`/historial/${doneToday[0]!.workoutId}`)}>
              Ver resumen
            </Button>
          ) : null}
          <Button size="lg" variant="ghost" className="flex-1 whitespace-nowrap" onClick={onStartFree}>
            Entrenar más
          </Button>
        </div>
      </Shell>
    );
  }

  if (hasPlan) {
    return (
      <Shell
        eyebrow={
          <span className="flex items-center gap-1.5">
            <Moon className="size-3.5" aria-hidden /> Descanso
          </span>
        }
      >
        <Title>Hoy toca recuperar</Title>
        <p className="mt-1.5 text-body text-text-2">Descansar también es progresar.</p>
        <Button size="lg" block variant="secondary" className="mt-5" icon={<Play className="size-4" />} onClick={onStartFree}>
          Entrenar igualmente
        </Button>
        {onPlanToday ? (
          <button type="button" onClick={onPlanToday} className="mt-2 flex min-h-10 w-full items-center justify-center text-caption font-semibold text-text-2 active:text-text">
            o planifica una sesión para hoy
          </button>
        ) : null}
      </Shell>
    );
  }

  return (
    <Shell accent eyebrow={<span className="text-accent">Empieza aquí</span>}>
      <Title>Planifica tu semana</Title>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Button size="lg" className="min-w-0 whitespace-nowrap" icon={<WandSparkles className="size-5" />} onClick={() => navigate('/plan/asistente')}>
          Con {MASCOT_NAME}
        </Button>
        <Button
          size="lg"
          variant="secondary"
          className="min-w-0 whitespace-nowrap"
          onClick={async () => {
            await planService.ensureActivePlan();
            navigate('/plan/semanal');
          }}
        >
          Crear mi plan
        </Button>
      </div>
      <button type="button" onClick={onStartFree} className="mt-2 flex min-h-10 w-full items-center justify-center text-caption font-semibold text-text-2 active:text-text">
        o empieza un entreno libre
      </button>
    </Shell>
  );
}

/** «4 × 8–12», «3 × 10» o «20 min»: lo que pide cada ejercicio, en una cifra. */
function plannedDose(pe: PlannedExercise): string {
  if (pe.durationMin && !pe.repsMax) return `${pe.durationMin} min`;
  const reps = pe.repsMin && pe.repsMax ? (pe.repsMin === pe.repsMax ? `${pe.repsMin}` : `${pe.repsMin}–${pe.repsMax}`) : '';
  return reps ? `${pe.sets} × ${reps}` : `${pe.sets} series`;
}
