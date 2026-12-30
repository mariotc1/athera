import { APP_STATE_KEYS, appStateRepository } from '@/db/repositories';
import { addDaysKey, todayKey } from '@/domain/dates';
import type { DeloadRecord } from '@/domain/deload';
import type { DateKey } from '@/domain/types';
import { createId, nowIso } from '@/lib/id';
import { scheduleService } from './scheduleService';

/**
 * Las semanas de descarga que propone Atlas: aceptarla aligera las sesiones de esas fechas (el
 * plan no cambia), rechazarla la aparca unas semanas y terminarla antes devuelve el plan normal.
 */
export const deloadService = {
  async history(): Promise<DeloadRecord[]> {
    return (await appStateRepository.get<DeloadRecord[]>(APP_STATE_KEYS.deloads)) ?? [];
  },

  async accept(window: { from: DateKey; to: DateKey }): Promise<DeloadRecord> {
    const record: DeloadRecord = { id: createId(), ...window, status: 'active', decidedAt: nowIso() };
    await appStateRepository.set(APP_STATE_KEYS.deloads, [...(await deloadService.history()), record]);
    await scheduleService.resyncFromToday();
    return record;
  },

  async decline(window: { from: DateKey; to: DateKey }): Promise<void> {
    const record: DeloadRecord = { id: createId(), ...window, status: 'declined', decidedAt: nowIso() };
    await appStateRepository.set(APP_STATE_KEYS.deloads, [...(await deloadService.history()), record]);
  },

  /** Termina la descarga antes de tiempo: desde hoy vuelve el plan normal. */
  async cancel(id: string, today = todayKey()): Promise<void> {
    const next = (await deloadService.history()).map((d): DeloadRecord => {
      if (d.id !== id) return d;
      // Si ya había empezado, cuenta como hecha hasta ayer; si no, como un «ahora no».
      return d.from < today ? { ...d, status: 'active', to: addDaysKey(today, -1) } : { ...d, status: 'declined', decidedAt: nowIso() };
    });
    await appStateRepository.set(APP_STATE_KEYS.deloads, next);
    await scheduleService.resyncFromToday(today);
  },
};
