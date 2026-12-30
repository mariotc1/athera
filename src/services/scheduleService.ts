import { db } from '@/db/database';
import { planRepository, scheduleRepository } from '@/db/repositories';
import { addDaysKey, dateForWeekday, todayKey, weekStartOf } from '@/domain/dates';
import { deloadExercises, deloadMinutes, isDeloadDay, type DeloadRecord } from '@/domain/deload';
import { APP_STATE_KEYS } from '@/db/repositories/appStateRepository';
import type { DateKey, PlannedExercise, ScheduledSession, SessionKind, SessionTemplate, TrainingGroup, TrainingPlan } from '@/domain/types';
import { createId, nowIso } from '@/lib/id';

export interface SessionDraft {
  name: string;
  kind: SessionKind;
  groups: TrainingGroup[];
  customActivity?: string;
  exercises: PlannedExercise[];
  estimatedMin: number;
  notes?: string;
}

/** Ejercicios y duración de una plantilla para una fecha: en una semana de descarga, aligerados. */
function contentFor(t: SessionTemplate, date: DateKey, deloads: readonly DeloadRecord[]): Pick<ScheduledSession, 'exercises' | 'estimatedMin'> {
  return isDeloadDay(deloads, date) ? { exercises: deloadExercises(t.exercises), estimatedMin: deloadMinutes(t.estimatedMin) } : { exercises: t.exercises.map((e) => ({ ...e })), estimatedMin: t.estimatedMin };
}

function fromTemplate(t: SessionTemplate, plan: TrainingPlan, date: DateKey, deloads: readonly DeloadRecord[]): ScheduledSession {
  const now = nowIso();
  return {
    id: createId(),
    date,
    weekStart: weekStartOf(date),
    planId: plan.id,
    templateId: t.id,
    name: t.name,
    kind: t.kind,
    groups: [...t.groups],
    customActivity: t.customActivity,
    ...contentFor(t, date, deloads),
    notes: t.notes,
    status: 'planned',
    customized: false,
    isDemo: plan.isDemo,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Sincroniza una semana con el plan activo, solo desde hoy en adelante:
 * - Las sesiones planificadas, no personalizadas y generadas por plantilla se actualizan en su sitio
 *   (conservan su id) o se eliminan si su plantilla ya no existe o ya no es de ese día.
 * - Se crean las sesiones que falten para las plantillas del plan activo.
 * Nunca toca sesiones pasadas, iniciadas, completadas, movidas, canceladas, saltadas ni personalizadas.
 */
async function syncWeek(weekStart: DateKey, today: DateKey): Promise<void> {
  const plan = await planRepository.getActive();
  const templates = plan ? await planRepository.listTemplates(plan.id) : [];
  const byId = new Map(templates.map((t) => [t.id, t]));
  const sessions = await scheduleRepository.listByWeek(weekStart);
  // La descarga aligera solo las sesiones de sus fechas; el plan no se toca y vuelve solo al acabar.
  const deloads = ((await db.appState.get(APP_STATE_KEYS.deloads))?.value as DeloadRecord[] | undefined) ?? [];
  const now = nowIso();

  const toDelete: string[] = [];
  const toPut: ScheduledSession[] = [];

  for (const s of sessions) {
    if (s.date < today || s.status !== 'planned' || s.customized || !s.templateId) continue;
    const tpl = byId.get(s.templateId);
    if (!tpl || !plan || dateForWeekday(weekStart, tpl.weekday) !== s.date) {
      toDelete.push(s.id);
      continue;
    }
    toPut.push({
      ...s,
      planId: plan.id,
      name: tpl.name,
      kind: tpl.kind,
      groups: [...tpl.groups],
      customActivity: tpl.customActivity,
      ...contentFor(tpl, s.date, deloads),
      notes: tpl.notes,
      isDemo: plan.isDemo,
      updatedAt: now,
    });
  }

  if (plan) {
    const deleted = new Set(toDelete);
    for (const tpl of templates) {
      const date = dateForWeekday(weekStart, tpl.weekday);
      if (date < today) continue;
      // Una sesión movida, cancelada o editada conserva su fila en la fecha original, así que no se recrea.
      const exists = sessions.some((s) => s.templateId === tpl.id && !deleted.has(s.id) && s.date === date);
      if (!exists) toPut.push(fromTemplate(tpl, plan, date, deloads));
    }
  }

  await scheduleRepository.bulkDelete(toDelete);
  await scheduleRepository.bulkPut(toPut);
  await scheduleRepository.putWeek({ weekStart, planId: plan?.id ?? null, materializedAt: now });
}

export const scheduleService = {
  /** Garantiza que la semana está materializada y al día con el plan activo. */
  async ensureWeek(weekStart: DateKey, today = todayKey()): Promise<void> {
    if (addDaysKey(weekStart, 6) < today) return; // semanas pasadas: no se inventan sesiones
    await db.transaction('rw', [db.plans, db.sessionTemplates, db.scheduledSessions, db.weeklySchedules, db.appState], () => syncWeek(weekStart, today));
  },

  /** Propaga cambios del plan a las semanas ya materializadas (desde la actual). */
  async resyncFromToday(today = todayKey()): Promise<void> {
    const current = weekStartOf(today);
    await db.transaction('rw', [db.plans, db.sessionTemplates, db.scheduledSessions, db.weeklySchedules, db.appState], async () => {
      const weeks = (await scheduleRepository.listWeeks()).map((w) => w.weekStart).filter((w) => w >= current);
      if (!weeks.includes(current)) weeks.push(current);
      for (const w of weeks) await syncWeek(w, today);
    });
  },

  /** Crea una sesión puntual (no se repite cada semana). */
  async createOneOff(date: DateKey, draft: SessionDraft, isDemo = false): Promise<ScheduledSession> {
    const now = nowIso();
    const session: ScheduledSession = {
      id: createId(),
      date,
      weekStart: weekStartOf(date),
      planId: null,
      templateId: null,
      ...draft,
      status: 'planned',
      customized: true,
      isDemo,
      createdAt: now,
      updatedAt: now,
    };
    await scheduleRepository.put(session);
    return session;
  },

  /** Edita solo esta sesión; deja de sincronizarse con el plan. */
  async updateSession(id: string, draft: SessionDraft): Promise<void> {
    await scheduleRepository.update(id, { ...draft, customized: true });
  },

  /** Deshace un cambio puntual: la sesión vuelve a ser la de tu plan (y a seguirlo). */
  async revertToPlan(id: string): Promise<void> {
    const s = await scheduleRepository.get(id);
    if (!s?.templateId || s.status !== 'planned') return;
    await scheduleRepository.update(id, { customized: false });
    await scheduleService.ensureWeek(s.weekStart);
  },

  /** Duplica una sesión en otra fecha como sesión puntual. */
  async duplicateSession(id: string, date: DateKey): Promise<ScheduledSession> {
    const s = await scheduleRepository.get(id);
    if (!s) throw new Error('La sesión no existe');
    return scheduleService.createOneOff(date, {
      name: s.name,
      kind: s.kind,
      groups: [...s.groups],
      customActivity: s.customActivity,
      exercises: s.exercises.map((e) => ({ ...e, key: createId() })),
      estimatedMin: s.estimatedMin,
      notes: s.notes,
    }, s.isDemo);
  },

  /**
   * Mueve una sesión: la original queda marcada como «movida» (trazabilidad) y se crea
   * una sesión equivalente en la nueva fecha.
   */
  async moveSession(id: string, to: DateKey): Promise<ScheduledSession> {
    return db.transaction('rw', db.scheduledSessions, async () => {
      const s = await scheduleRepository.get(id);
      if (!s) throw new Error('La sesión no existe');
      if (s.status !== 'planned') throw new Error('Solo se pueden mover sesiones planificadas');
      if (s.date === to) return s;
      const now = nowIso();
      const moved: ScheduledSession = {
        ...s,
        id: createId(),
        date: to,
        weekStart: weekStartOf(to),
        movedFrom: s.date,
        movedTo: undefined,
        originSessionId: s.id,
        customized: true,
        status: 'planned',
        createdAt: now,
        updatedAt: now,
      };
      await scheduleRepository.put(moved);
      await scheduleRepository.update(s.id, { status: 'moved', movedTo: to });
      return moved;
    });
  },

  async setStatus(id: string, status: 'cancelled' | 'skipped', reason?: string): Promise<void> {
    const s = await scheduleRepository.get(id);
    if (!s) throw new Error('La sesión no existe');
    if (s.status !== 'planned') throw new Error('Solo se pueden modificar sesiones planificadas');
    await scheduleRepository.update(id, { status, statusReason: reason });
  },

  /** Deshace una cancelación o un salto. */
  async restore(id: string): Promise<void> {
    const s = await scheduleRepository.get(id);
    if (!s || (s.status !== 'cancelled' && s.status !== 'skipped')) return;
    await scheduleRepository.update(id, { status: 'planned', statusReason: undefined });
  },

  /**
   * Elimina una sesión planificada. Si procede de una plantilla, se conserva como «cancelada»
   * para que la sincronización no la vuelva a crear.
   */
  async deleteSession(id: string): Promise<void> {
    const s = await scheduleRepository.get(id);
    if (!s) return;
    if (s.status === 'completed' || s.status === 'in_progress') throw new Error('No se puede eliminar una sesión ya iniciada o completada');
    if (s.templateId && s.status === 'planned') await scheduleRepository.update(id, { status: 'cancelled', statusReason: 'Eliminada' });
    else await scheduleRepository.delete(id);
  },
};
