import { db } from '../database';
import { APP_STATE_KEYS, appStateRepository } from '../repositories';
import { LIBRARY_EXERCISES } from './exercises';
import type { Exercise } from '@/domain/types';

/**
 * Versión del contenido de la biblioteca. Al incrementarla, los ejercicios integrados se
 * actualizan (los personalizados y los favoritos no se tocan).
 */
export const LIBRARY_SEED_VERSION = 1;

export async function seedLibrary(force = false): Promise<void> {
  const current = await appStateRepository.get<number>(APP_STATE_KEYS.seedVersion);
  if (!force && current === LIBRARY_SEED_VERSION) return;
  const now = new Date().toISOString();
  await db.transaction('rw', db.exercises, db.appState, async () => {
    const existing = new Map((await db.exercises.where('source').equals('library').toArray()).map((e) => [e.id, e]));
    const rows: Exercise[] = LIBRARY_EXERCISES.map((e) => ({
      ...e,
      source: 'library',
      archived: false,
      createdAt: existing.get(e.id)?.createdAt ?? now,
      updatedAt: now,
    }));
    await db.exercises.bulkPut(rows);
    // Ejercicios retirados de la biblioteca: se archivan para no romper el historial.
    const ids = new Set(rows.map((r) => r.id));
    const retired = [...existing.keys()].filter((id) => !ids.has(id));
    for (const id of retired) await db.exercises.update(id, { archived: true, updatedAt: now });
    await db.appState.put({ key: APP_STATE_KEYS.seedVersion, value: LIBRARY_SEED_VERSION });
  });
}
