import { db } from '../database';
import type { DateKey, ScheduledSession, WeeklySchedule } from '@/domain/types';

const byDateThenCreated = (a: ScheduledSession, b: ScheduledSession) =>
  a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);

export const scheduleRepository = {
  getWeek(weekStart: DateKey): Promise<WeeklySchedule | undefined> {
    return db.weeklySchedules.get(weekStart);
  },

  putWeek(week: WeeklySchedule): Promise<string> {
    return db.weeklySchedules.put(week);
  },

  listWeeks(): Promise<WeeklySchedule[]> {
    return db.weeklySchedules.toArray();
  },

  deleteWeek(weekStart: DateKey): Promise<void> {
    return db.weeklySchedules.delete(weekStart);
  },

  async listByWeek(weekStart: DateKey): Promise<ScheduledSession[]> {
    const rows = await db.scheduledSessions.where('weekStart').equals(weekStart).toArray();
    return rows.sort(byDateThenCreated);
  },

  async listByDate(date: DateKey): Promise<ScheduledSession[]> {
    const rows = await db.scheduledSessions.where('date').equals(date).toArray();
    return rows.sort(byDateThenCreated);
  },

  async listByRange(from: DateKey, to: DateKey): Promise<ScheduledSession[]> {
    const rows = await db.scheduledSessions.where('date').between(from, to, true, true).toArray();
    return rows.sort(byDateThenCreated);
  },

  listAll(): Promise<ScheduledSession[]> {
    return db.scheduledSessions.toArray();
  },

  get(id: string): Promise<ScheduledSession | undefined> {
    return db.scheduledSessions.get(id);
  },

  put(session: ScheduledSession): Promise<string> {
    return db.scheduledSessions.put(session);
  },

  bulkPut(sessions: ScheduledSession[]): Promise<string> {
    return db.scheduledSessions.bulkPut(sessions);
  },

  update(id: string, changes: Partial<ScheduledSession>): Promise<number> {
    return db.scheduledSessions.update(id, { ...changes, updatedAt: new Date().toISOString() });
  },

  delete(id: string): Promise<void> {
    return db.scheduledSessions.delete(id);
  },

  bulkDelete(ids: string[]): Promise<void> {
    return db.scheduledSessions.bulkDelete(ids);
  },
};
