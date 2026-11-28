import { db } from '@/db/database';

/** Borra y reabre la base de datos para aislar cada test. */
export async function resetDb(): Promise<void> {
  db.close();
  await db.delete();
  await db.open();
}
