import type { ReactNode } from 'react';
import { Check, ChevronRight, Clock, Dumbbell, Moon, Play, WandSparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ScheduledSession, Workout } from '@/domain/types';
import { formatDateKey } from '@/lib/format';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Badge, Button, IconButton } from '@/ui';

function Shell({ eyebrow, accent, children }: { eyebrow: ReactNode; accent?: boolean; children: ReactNode }) {
  return (
    <section
      aria-label="Hoy"
      className={cn('relative overflow-hidden rounded-[28px] border bg-surface p-5 lg:p-6', accent ? 'border-accent/25' : 'border-border')}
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
  return <h2 className="mt-2 text-[1.75rem] leading-[1.08] font-bold tracking-[-0.035em] text-balance text-text">{children}</h2>;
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
}: {
  sessions: ScheduledSession[];
  hasPlan: boolean;
  inProgress?: Workout | null;
  onStartFree: () => void;
}) {
  const navigate = useNavigate();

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
    return (
      <Shell
        accent
        eyebrow={
          <>
            <span className="text-accent">Hoy</span>
            {main.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
            {pending.length > 1 ? <Badge>+{pending.length - 1} más</Badge> : null}
          </>
        }
      >
        <Title>{main.name}</Title>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-text-2">
          <span className="flex items-center gap-1.5">
            <Dumbbell className="size-3.5 text-text-3" aria-hidden />
            {main.exercises.length ? `${main.exercises.length} ejercicios` : t.sessionKinds[main.kind]}
          </span>
          {main.estimatedMin ? (
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-text-3" aria-hidden />~{main.estimatedMin} min
            </span>
          ) : null}
          {main.groups.length ? <span className="truncate">{main.groups.map((g) => t.groups[g]).join(' · ')}</span> : null}
        </p>
        <div className="mt-5 flex gap-2.5">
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

  if (done.length) {
    return (
      <Shell
        eyebrow={
          <span className="flex items-center gap-1.5 text-success">
            <Check className="size-3.5" strokeWidth={3} aria-hidden /> Hecho por hoy
          </span>
        }
      >
        <Title>{done.map((s) => s.name).join(' · ')}</Title>
        <div className="mt-5 flex gap-2.5">
          {done[0]?.workoutId ? (
            <Button size="lg" variant="secondary" className="flex-1 whitespace-nowrap" onClick={() => navigate(`/historial/${done[0]!.workoutId}`)}>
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
      </Shell>
    );
  }

  return (
    <Shell accent eyebrow={<span className="text-accent">Empieza aquí</span>}>
      <Title>Monta tu semana en un minuto</Title>
      <p className="mt-1.5 text-body text-text-2">Te propongo un plan con tus días y tu tiempo. Lo editas a tu gusto.</p>
      <Button size="lg" block className="mt-5" icon={<WandSparkles className="size-5" />} onClick={() => navigate('/plan/asistente')}>
        Crear mi plan
      </Button>
      <Button block variant="ghost" className="mt-1.5" onClick={onStartFree}>
        O empieza un entreno libre
      </Button>
    </Shell>
  );
}
