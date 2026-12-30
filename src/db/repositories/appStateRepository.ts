import { db } from '../database';

export const appStateRepository = {
  async get<T>(key: string): Promise<T | undefined> {
    const row = await db.appState.get(key);
    return row?.value as T | undefined;
  },

  async set<T>(key: string, value: T): Promise<void> {
    await db.appState.put({ key, value });
  },

  async remove(key: string): Promise<void> {
    await db.appState.delete(key);
  },
};

export const APP_STATE_KEYS = {
  seedVersion: 'seedVersion',
  restTimer: 'restTimer',
  lastBackupAt: 'lastBackupAt',
  /** Recorrido guiado pendiente tras el onboarding. */
  tourPending: 'tourPending',
  /** Último resumen semanal visto: semana y entrenos que tenía (ver `weeklyReview.reviewEntryState`). */
  weeklyReviewSeen: 'weeklyReviewSeen',
  /** Ya se preguntó por los avisos del descanso (se pregunta una vez, en el primer descanso). */
  notifyAsked: 'notifyAsked',
  /** Ya se completó alguna serie: deja de mostrarse la pista «toca ✓ para guardarla». */
  tickHintSeen: 'tickHintSeen',
  /** Semanas de descarga aceptadas, rechazadas o terminadas antes (ver `domain/deload.ts`). */
  deloads: 'deloads',
} as const;
