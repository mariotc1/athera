import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef } from 'react';
import type { RestTimerState } from '@/domain/types';
import { useNow } from '@/hooks/useNow';
import { haptic, vibrate } from '@/lib/haptics';
import { showLocalNotification } from '@/lib/notify';
import { playChime } from '@/lib/sound';
import { isRunning, remainingMs, restTimerService } from '@/services/restTimerService';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

export interface RestTimerView {
  state: RestTimerState | null;
  remainingSec: number;
  running: boolean;
  finished: boolean;
  progress: number;
}

/**
 * Estado derivado del temporizador. Avisa una sola vez al terminar (sonido, vibración y,
 * si la página está oculta y hay permiso, notificación local).
 */
export function useRestTimer(): RestTimerView {
  const state = useLiveQuery(async () => (await restTimerService.get()) ?? null, []) ?? null;
  const prefs = usePreferences();
  const running = isRunning(state);
  const now = useNow(250, running);
  const remaining = remainingMs(state, now);
  const finished = !!state && running && remaining === 0;
  const notifiedFor = useRef<number | null>(null);

  useEffect(() => {
    if (!finished || !state?.endsAt || notifiedFor.current === state.endsAt) return;
    notifiedFor.current = state.endsAt;
    // Si el descanso terminó hace mucho (app en segundo plano), no se lanza un aviso tardío.
    if (Date.now() - state.endsAt > 60_000) return;
    if (prefs?.restTimerSound) playChime();
    if (prefs?.restTimerVibration) vibrate([200, 100, 200]);
    else haptic('success');
    if (document.visibilityState === 'hidden' && prefs?.notificationsEnabled) {
      void showLocalNotification('Descanso terminado', 'Es hora de la siguiente serie.');
    }
  }, [finished, state, prefs]);

  const total = (state?.durationSec ?? 0) * 1000;
  return {
    state,
    remainingSec: Math.ceil(remaining / 1000),
    running,
    finished,
    progress: total > 0 ? 1 - remaining / total : 0,
  };
}
