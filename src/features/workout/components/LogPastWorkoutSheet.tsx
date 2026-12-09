import { useState } from 'react';
import { CalendarCheck, ChevronRight, Dumbbell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { addDaysKey, todayKey } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { cn } from '@/lib/cn';
import { capitalize, formatDateKey } from '@/lib/format';
import { workoutService, WorkoutInProgressError, type PastWorkoutInput } from '@/services/workoutService';
import { toast } from '@/stores/uiStore';
import { Button, Sheet } from '@/ui';
import { MascotBubble } from '@/ui/Mascot';
import { sessionMeta } from '@/features/planner/planText';
import { useLoggableSessions } from '../hooks/useWorkout';

const DURATIONS = [30, 45, 60, 75, 90] as const;
const DAYS_BACK = 14;

function dayLabel(d: DateKey, today: DateKey): { top: string; bottom: string } {
  if (d === today) return { top: 'Hoy', bottom: formatDateKey(d, 'd MMM') };
  if (d === addDaysKey(today, -1)) return { top: 'Ayer', bottom: formatDateKey(d, 'd MMM') };
  return { top: capitalize(formatDateKey(d, 'EEE')), bottom: formatDateKey(d, 'd MMM') };
}

/**
 * Registrar un entreno ya hecho (hoy o en los últimos días): para quien no usa el móvil
 * mientras entrena o se olvidó de apuntarlo. Un registro de hoy termina en el momento de guardarlo.
 */
export function LogPastWorkoutSheet({
  open,
  onClose,
  initialDate,
  sessionId,
  defaultMinutes = 60,
}: {
  open: boolean;
  onClose: () => void;
  initialDate?: DateKey;
  /** Si se indica, registra esa sesión concreta (la fecha es la suya). */
  sessionId?: string;
  defaultMinutes?: number;
}) {
  const navigate = useNavigate();
  const today = todayKey();
  const [date, setDate] = useState<DateKey>(initialDate ?? today);
  const [minutes, setMinutes] = useState<number>(DURATIONS.reduce((a, b) => (Math.abs(b - defaultMinutes) < Math.abs(a - defaultMinutes) ? b : a)));
  const [busy, setBusy] = useState(false);
  const sessions = useLoggableSessions(sessionId ? null : date);
  const days = Array.from({ length: DAYS_BACK + 1 }, (_, i) => addDaysKey(today, -i));

  const start = async (target: { sessionId: string } | 'free') => {
    const past: PastWorkoutInput = { date, durationMin: minutes };
    setBusy(true);
    try {
      if (target === 'free') await workoutService.startFree('Entrenamiento', [], past);
      else await workoutService.startFromSession(target.sessionId, past);
      onClose();
      navigate('/entrenamiento');
    } catch (e) {
      if (e instanceof WorkoutInProgressError) toast.info('Termina o abandona primero el entrenamiento en curso.');
      else toast.error(e instanceof Error ? e.message : 'No se pudo empezar el registro');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Registrar un entreno">
      <div className="space-y-6">
        <MascotBubble mood="happy">¿Entrenaste sin el móvil? Sin problema: apúntalo ahora y cuenta igual para tu progreso.</MascotBubble>

        {!sessionId ? (
          <section>
            <h3 className="mb-2.5 text-caption font-semibold text-text-2">¿Qué día?</h3>
            <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="radiogroup" aria-label="Día del entreno">
              {days.map((d) => {
                const l = dayLabel(d, today);
                const active = d === date;
                return (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={capitalize(formatDateKey(d))}
                    onClick={() => setDate(d)}
                    className={cn(
                      'flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl text-caption font-semibold transition-colors',
                      active ? 'bg-accent text-accent-text' : 'bg-surface-2 text-text-2',
                    )}
                  >
                    <span>{l.top}</span>
                    <span className={cn('text-micro', active ? 'text-accent-text/75' : 'text-text-3')}>{l.bottom}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        <section>
          <h3 className="mb-2.5 text-caption font-semibold text-text-2">¿Cuánto duró?</h3>
          <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Duración">
            {DURATIONS.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={m === minutes}
                aria-label={`${m} minutos`}
                onClick={() => setMinutes(m)}
                className={cn('h-11 rounded-xl text-caption font-semibold tabular transition-colors', m === minutes ? 'bg-text text-bg' : 'bg-surface-2 text-text-2')}
              >
                {m}′
              </button>
            ))}
          </div>
        </section>

        {sessionId ? (
          <Button block size="lg" loading={busy} onClick={() => void start({ sessionId })}>
            Registrar series
          </Button>
        ) : (
          <section className="space-y-2">
            <h3 className="mb-2.5 text-caption font-semibold text-text-2">¿Qué hiciste?</h3>
            {sessions?.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={busy}
                onClick={() => void start({ sessionId: s.id })}
                className="flex w-full items-center gap-3 rounded-[20px] border border-border bg-surface/70 p-3.5 text-left active:bg-surface-2"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-soft text-accent">
                  <CalendarCheck className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-text">{s.name}</span>
                  <span className="block truncate text-caption text-text-2">Planificada · {sessionMeta(s)}</span>
                </span>
                <ChevronRight className="size-4 text-text-3" aria-hidden />
              </button>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() => void start('free')}
              className="flex w-full items-center gap-3 rounded-[20px] border border-border bg-surface/70 p-3.5 text-left active:bg-surface-2"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-surface-2 text-text-2">
                <Dumbbell className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-text">Otro entreno</span>
                <span className="block truncate text-caption text-text-2">Elige los ejercicios que hiciste</span>
              </span>
              <ChevronRight className="size-4 text-text-3" aria-hidden />
            </button>
          </section>
        )}
      </div>
    </Sheet>
  );
}
