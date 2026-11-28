import { db } from '../database';
import type { BodyMeasurement, MeasurementKind } from '@/domain/types';

export const measurementRepository = {
  async listAll(): Promise<BodyMeasurement[]> {
    const rows = await db.bodyMeasurements.toArray();
    return rows.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  },

  async listByKind(kind: MeasurementKind): Promise<BodyMeasurement[]> {
    const rows = await db.bodyMeasurements.where('kind').equals(kind).toArray();
    return rows.sort((a, b) => a.date.localeCompare(b.date));
  },

  put(m: BodyMeasurement): Promise<string> {
    return db.bodyMeasurements.put(m);
  },

  delete(id: string): Promise<void> {
    return db.bodyMeasurements.delete(id);
  },
};
