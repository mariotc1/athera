import type { ReactNode } from 'react';
import { Check, History, Moon, Play, Plus, WandSparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { addDaysKey, todayKey } from '@/domain/dates';
import { GROUP_MUSCLES } from '@/domain/muscles';
import type { MuscleId, ScheduledSession, Workout } from '@/domain/types';
import { formatDateKey } from '@/lib/format';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Button } from '@/ui';
import { useNow } from '@/hooks/useNow';
import { MASCOT_NAME } from '@/ui/Mascot';
import { planService } from '@/services/planService';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { MuscleThumb } from '@/features/library/components/ExerciseVisual';

/** La tarjeta de hoy: una fila con su miniatura, lo que toca y una sola acción redonda. */
function Row({ to, label, tile, eyebrow, title, sub, action, accent }: { to?: string; label: string; tile: ReactNode; eyebrow: ReactNode; title: string; sub?: ReactNode; action?: ReactNode; accent?: boolean }) {
  const body = (
    <>
      {tile}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{eyebrow}</span>
        <h2 className="mt-0.5 truncate text-[1.375rem] leading-tight font-bold tracking-[-0.03em] text-text">{title}</h2>
        {sub ? <span className="mt-0.5 block truncate text-caption text-text-2">{sub}</span> : null}
      </span>
    </>
  );
  return (
    <section aria-label="Hoy" className={cn('relative flex items-center gap-3 overflow-hidden rounded-[24px] border bg-surface p-3 pr-3.5', accent ? 'border-accent/25' : 'border-border')}>
      {accent ? <span aria-hidden className="pointer-events-none absolute -top-16 -left-10 size-44 rounded-full bg-[radial-gradient(circle,var(--hero-glow),transparent_70%)] opacity-70" /> : null}
      {to ? (
        <Link to={to} aria-label={label} className="relative flex min-w-0 flex-1 items-center gap-3.5 active:opacity-70">
          {body}
        </Link>
      ) : (
        <div className="relative flex min-w-0 flex-1 items-center gap-3.5">{body}</div>
      )}
      {action ? <span className="relative shrink-0">{action}</span> : null}
    </section>
  );
}

/** Miniatura cuadrada: la figura con los músculos de la sesión, o un icono. */
function Tile({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'accent' | 'success' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[18px]',
        tone === 'success' ? 'bg-success-soft text-success' : tone === 'accent' ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-text-2',
      )}
    >
      {children}
    </span>
  );
}

/** Botón redondo principal (empezar, reanudar) o discreto (entrenar igualmente, entrenar más). */
function RoundAction({ label, onClick, primary, children }: { label: string; onClick: () => void; primary?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center rounded-full transition-transform active:scale-90',
        primary ? 'size-14 bg-accent text-accent-text shadow-[0_10px_28px_-8px_var(--accent-glow)] ring-4 ring-accent/15' : 'size-11 border border-border bg-surface-2 text-text-2 active:text-text',
      )}
    >
      {children}
    </button>
  );
}

/** Minutos que llevas entrenando, con un pulso: se ve que el entreno sigue vivo. */
function Elapsed({ since }: { since: string }) {
  const now = useNow(30_000);
  const min = Math.max(0, Math.floor((now - Date.parse(since)) / 60_000));
  return (
    <span className="flex flex-col items-center leading-none">
      <span className="text-[1.375rem] font-bold tracking-[-0.03em] tabular">{min < 100 ? min : '99+'}</span>
      <span className="mt-1 flex items-center gap-1 text-[0.625rem] font-semibold">
        <span className="size-1.5 animate-pulse rounded-full bg-accent" />
        min
      </span>
    </span>
  );
}

/** «mañana» o el día de la semana de la próxima sesión. */
function whenLabel(date: string): string {
  return date === addDaysKey(todayKey(), 1) ? 'mañana' : formatDateKey(date, 'EEEE');
}

/**
 * El bloque principal del inicio: qué toca hoy en una sola fila y una única acción. Los ejercicios
 * están a un toque (la tarjeta abre la sesión), así queda sitio para Atlas sin hacer scroll.
 * Cubre todos los estados: en curso, planificado, hecho, descanso y sin plan.
 */
export function TodayPanel({
  sessions,
  hasPlan,
  inProgress,
  onStartFree,
  next,
  deload,
  freeToday = [],
}: {
  sessions: ScheduledSession[];
  hasPlan: boolean;
  inProgress?: Workout | null;
  onStartFree: () => void;
  /** La próxima sesión planificada (para el descanso y lo hecho). */
  next?: ScheduledSession;
  /** Entrenos de hoy fuera del plan (libres o registrados): también cuentan como hecho. */
  freeToday?: Workout[];
  /** Hoy cae en una semana de descarga. */
  deload?: boolean;
}) {
  const navigate = useNavigate();
  const exerciseMap = useExerciseMap();
  const nextLine = next ? `Siguiente: ${next.name}, ${whenLabel(next.date)}` : undefined;

  if (inProgress) {
    return (
      <Row
        accent
        to="/entrenamiento"
        label={`Reanudar ${inProgress.name}`}
        tile={
          <Tile tone="accent">
            {inProgress.loggedAfter ? <History className="size-7" /> : <Elapsed since={inProgress.startedAt} />}
          </Tile>
        }
        eyebrow={<span className="text-accent">{inProgress.loggedAfter ? 'Registro a medias' : 'En curso'}</span>}
        title={inProgress.name}
        sub={inProgress.loggedAfter ? `Del ${formatDateKey(inProgress.date, "d 'de' MMMM")} · tus series están guardadas` : 'Tus series están guardadas'}
        action={
          <RoundAction primary label="Reanudar" onClick={() => navigate('/entrenamiento')}>
            <Play className="size-5 translate-x-px fill-current" />
          </RoundAction>
        }
      />
    );
  }

  const pending = sessions.filter((s) => s.status === 'planned');
  const done = sessions.filter((s) => s.status === 'completed');
  const main = pending[0];

  if (main) {
    const fromExercises = [...new Set(main.exercises.flatMap((pe) => exerciseMap?.get(pe.exerciseId)?.primaryMuscles ?? []))];
    const muscles: MuscleId[] = fromExercises.length ? fromExercises : main.groups.flatMap((g) => GROUP_MUSCLES[g]);
    const groups = main.groups.length ? main.groups.map((g) => t.groups[g]).join(' · ') : t.sessionKinds[main.kind];
    const count = main.exercises.length;
    return (
      <Row
        accent
        to={`/plan/sesion/${main.id}`}
        label={`Ver sesión: ${main.name}`}
        tile={<Tile>{muscles.length ? <MuscleThumb primary={muscles} secondary={[]} /> : <Play className="size-6" />}</Tile>}
        eyebrow={
          <>
            <span className="text-accent">{deload ? 'Descarga' : 'Hoy'}</span>
            <span className="whitespace-nowrap">· {main.estimatedMin} min</span>
            {main.isDemo ? <span className="whitespace-nowrap">· Ejemplo</span> : pending.length > 1 ? <span className="whitespace-nowrap">· +{pending.length - 1} más</span> : null}
          </>
        }
        title={main.name}
        sub={main.groups.length || !count ? groups : `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`}
        action={
          <RoundAction primary label="Empezar" onClick={() => navigate(`/entrenamiento?sesion=${main.id}`)}>
            <Play className="size-5 translate-x-px fill-current" />
          </RoundAction>
        }
      />
    );
  }

  // Lo hecho hoy: sesiones del plan completadas y entrenos por tu cuenta.
  const doneToday = [...done.map((s) => ({ name: s.name, workoutId: s.workoutId })), ...freeToday.map((w) => ({ name: w.name, workoutId: w.id }))];
  if (doneToday.length) {
    const id = doneToday[0]?.workoutId;
    return (
      <Row
        to={id ? `/historial/${id}` : undefined}
        label={`Ver resumen: ${doneToday.map((s) => s.name).join(', ')}`}
        tile={
          <Tile tone="success">
            <Check className="size-7" strokeWidth={2.75} />
          </Tile>
        }
        eyebrow={<span className="text-success">Hecho por hoy</span>}
        title={doneToday.map((s) => s.name).join(' · ')}
        sub={nextLine ?? 'Toca para ver el resumen'}
        action={
          <RoundAction label="Entrenar más" onClick={onStartFree}>
            <Plus className="size-5" />
          </RoundAction>
        }
      />
    );
  }

  if (hasPlan) {
    return (
      <Row
        to={next ? `/plan/sesion/${next.id}` : undefined}
        label={next ? `Descanso. Ver la siguiente sesión: ${next.name}` : 'Descanso'}
        tile={
          <Tile>
            <Moon className="size-7" />
          </Tile>
        }
        eyebrow="Hoy"
        title="Descanso"
        sub="Recuperar también suma"
        action={
          <RoundAction label="Entrenar igualmente" onClick={onStartFree}>
            <Play className="size-4.5 translate-x-px" />
          </RoundAction>
        }
      />
    );
  }

  return (
    <section aria-label="Hoy" className="relative overflow-hidden rounded-[28px] border border-accent/25 bg-surface p-4.5 lg:p-6">
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full bg-[radial-gradient(circle,var(--hero-glow),transparent_70%)]" />
      <div className="relative">
        <p className="text-micro font-semibold tracking-[0.14em] text-accent uppercase">Empieza aquí</p>
        <h2 className="mt-1.5 text-[1.5rem] leading-[1.1] font-bold tracking-[-0.035em] text-balance text-text">Planifica tu semana</h2>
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
      </div>
    </section>
  );
}
