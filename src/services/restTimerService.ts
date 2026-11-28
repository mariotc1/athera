import { APP_STATE_KEYS, appStateRepository } from '@/db/repositories';
import type { RestTimerState } from '@/domain/types';

/**
 * Temporizador de descanso persistente. Nunca acumula "ticks": guarda el instante de fin
 * (o el tiempo restante si está en pausa) y el tiempo restante se calcula siempre con el reloj real.
 * Así sobrevive a recargas, bloqueo de pantalla y a que el navegador congele la pestaña.
 */
export function remainingMs(state: RestTimerState | null | undefined, now = Date.now()): number {
  if (!state) return 0;
  if (state.pausedRemainingMs !== null) return Math.max(0, state.pausedRemainingMs);
  if (state.endsAt === null) return 0;
  return Math.max(0, state.endsAt - now);
}

export function isRunning(state: RestTimerState | null | undefined): boolean {
  return !!state && state.endsAt !== null && state.pausedRemainingMs === null;
}

const key = APP_STATE_KEYS.restTimer;

export const restTimerService = {
  get(): Promise<RestTimerState | undefined> {
    return appStateRepository.get<RestTimerState>(key);
  },

  async start(workoutId: string, workoutExerciseId: string | null, durationSec: number, now = Date.now()): Promise<RestTimerState> {
    const state: RestTimerState = { workoutId, workoutExerciseId, durationSec, endsAt: now + durationSec * 1000, pausedRemainingMs: null };
    await appStateRepository.set(key, state);
    return state;
  },

  async pause(now = Date.now()): Promise<void> {
    const s = await restTimerService.get();
    if (!s || !isRunning(s)) return;
    await appStateRepository.set(key, { ...s, pausedRemainingMs: remainingMs(s, now), endsAt: null });
  },

  async resume(now = Date.now()): Promise<void> {
    const s = await restTimerService.get();
    if (!s || s.pausedRemainingMs === null) return;
    await appStateRepository.set(key, { ...s, endsAt: now + s.pausedRemainingMs, pausedRemainingMs: null });
  },

  /** Vuelve a la duración completa (en pausa si lo estaba). */
  async reset(now = Date.now()): Promise<void> {
    const s = await restTimerService.get();
    if (!s) return;
    const full = s.durationSec * 1000;
    await appStateRepository.set(key, s.pausedRemainingMs !== null ? { ...s, pausedRemainingMs: full } : { ...s, endsAt: now + full });
  },

  async adjust(deltaSec: number, now = Date.now()): Promise<void> {
    const s = await restTimerService.get();
    if (!s) return;
    if (s.pausedRemainingMs !== null) {
      await appStateRepository.set(key, { ...s, pausedRemainingMs: Math.max(0, s.pausedRemainingMs + deltaSec * 1000) });
    } else if (s.endsAt !== null) {
      await appStateRepository.set(key, { ...s, endsAt: Math.max(now, s.endsAt + deltaSec * 1000), durationSec: Math.max(5, s.durationSec + deltaSec) });
    }
  },

  stop(): Promise<void> {
    return appStateRepository.remove(key);
  },
};
