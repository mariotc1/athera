import { BACKUP_TABLES, DB_SCHEMA_VERSION, db } from '@/db/database';
import { APP_STATE_KEYS, appStateRepository } from '@/db/repositories';
import { seedLibrary } from '@/db/seed/seedLibrary';
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, BACKUP_TABLE_NAMES, parseBackup, type ParsedBackup } from '@/domain/backup';
import { nowIso } from '@/lib/id';
import { scheduleService } from './scheduleService';
import { workoutService } from './workoutService';
import { gamificationService } from './gamificationService';

export const PRE_IMPORT_KEY = 'preImportBackup';

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  app: { name: string; version: string };
  tables: Record<string, unknown[]>;
}

export interface ImportReport {
  mode: 'replace' | 'merge';
  added: number;
  skippedDuplicates: number;
  counts: ParsedBackup['counts'];
}

const tables = () => BACKUP_TABLES.map((n) => db.table(n));

export const backupService = {
  async createBackup(): Promise<BackupFile> {
    const data: Record<string, unknown[]> = {};
    await db.transaction('r', tables(), async () => {
      for (const name of BACKUP_TABLES) {
        // La biblioteca integrada se vuelve a sembrar al restaurar: solo se exportan los propios.
        const rows = await db.table(name).toArray();
        data[name] = name === 'exercises' ? rows.filter((r: { source: string }) => r.source === 'custom') : rows;
      }
    });
    return { format: BACKUP_FORMAT, formatVersion: BACKUP_FORMAT_VERSION, schemaVersion: DB_SCHEMA_VERSION, exportedAt: nowIso(), app: { name: 'ATHÉRA', version: __APP_VERSION__ }, tables: data };
  },

  /** Descarga la copia como archivo JSON y registra la fecha. */
  async downloadBackup(): Promise<string> {
    const backup = await backupService.createBackup();
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const name = `athera-copia-${backup.exportedAt.slice(0, 10)}.json`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    await appStateRepository.set(APP_STATE_KEYS.lastBackupAt, backup.exportedAt);
    return name;
  },

  validate(raw: unknown): ParsedBackup {
    return parseBackup(raw, DB_SCHEMA_VERSION);
  },

  /**
   * Importa una copia ya validada.
   * - replace: sustituye todos los datos (se guarda antes una instantánea para poder deshacer).
   * - merge: añade solo los registros cuyo identificador no existe (detección de duplicados).
   */
  async importBackup(parsed: ParsedBackup, mode: 'replace' | 'merge'): Promise<ImportReport> {
    const snapshot = await backupService.createBackup();
    let added = 0;
    let skipped = 0;
    await db.transaction('rw', [...tables(), db.appState], async () => {
      await db.appState.put({ key: PRE_IMPORT_KEY, value: snapshot });
      if (mode === 'replace') {
        for (const t of tables()) await t.clear();
        await db.appState.delete(APP_STATE_KEYS.restTimer);
      }
      for (const name of BACKUP_TABLE_NAMES) {
        const table = db.table(name);
        const rows = parsed.tables[name] as Record<string, unknown>[];
        if (mode === 'replace') {
          await table.bulkPut(rows);
          added += rows.length;
          continue;
        }
        const pk = table.schema.primKey.keyPath as string;
        const existing = new Set((await table.toCollection().primaryKeys()) as string[]);
        const fresh = rows.filter((r) => !existing.has(r[pk] as string));
        skipped += rows.length - fresh.length;
        // En modo combinar nunca se importan dos entrenos "en curso" ni un segundo plan activo.
        if (name === 'workouts' && (await db.workouts.where('status').equals('in_progress').count()) > 0) {
          for (const r of fresh) if (r.status === 'in_progress') r.status = 'abandoned';
        }
        if (name === 'plans' && (await db.plans.toArray()).some((p) => p.isActive)) for (const r of fresh) r.isActive = false;
        if (name === 'preferences') continue;
        await table.bulkPut(fresh);
        added += fresh.length;
      }
    });
    await backupService.afterRestore();
    return { mode, added, skippedDuplicates: skipped, counts: parsed.counts };
  },

  /** Recalcula datos derivados tras restaurar. */
  async afterRestore(): Promise<void> {
    await seedLibrary(true);
    await workoutService.recomputeRecords();
    await scheduleService.resyncFromToday();
    await gamificationService.evaluateAndPersist();
  },

  async hasUndo(): Promise<boolean> {
    return (await appStateRepository.get(PRE_IMPORT_KEY)) !== undefined;
  },

  /** Restaura la instantánea tomada justo antes de la última importación. */
  async undoLastImport(): Promise<void> {
    const snap = await appStateRepository.get<BackupFile>(PRE_IMPORT_KEY);
    if (!snap) throw new Error('No hay ninguna importación que deshacer');
    const parsed = backupService.validate(snap);
    await db.transaction('rw', [...tables(), db.appState], async () => {
      for (const t of tables()) await t.clear();
      for (const name of BACKUP_TABLE_NAMES) await db.table(name).bulkPut(parsed.tables[name] as object[]);
      await db.appState.delete(PRE_IMPORT_KEY);
    });
    await backupService.afterRestore();
  },

  /** Borra todos los datos del usuario. La biblioteca integrada se vuelve a sembrar. */
  async resetAll(): Promise<void> {
    await db.transaction('rw', [...tables(), db.appState], async () => {
      for (const t of tables()) await t.clear();
      await db.appState.clear();
    });
    await seedLibrary(true);
  },

  async storageEstimate(): Promise<{ usage: number; quota: number; persisted: boolean } | null> {
    try {
      if (!navigator.storage?.estimate) return null;
      const e = await navigator.storage.estimate();
      const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
      return { usage: e.usage ?? 0, quota: e.quota ?? 0, persisted };
    } catch {
      return null;
    }
  },
};
