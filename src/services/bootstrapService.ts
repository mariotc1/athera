import { db } from '@/db/database';
import { seedLibrary } from '@/db/seed/seedLibrary';
import { preferencesRepository } from '@/db/repositories';
import { gamificationService } from './gamificationService';

export interface BootstrapResult {
  onboardingCompleted: boolean;
  persisted: boolean;
}

/**
 * Abre la base de datos, aplica migraciones, siembra la biblioteca y solicita
 * almacenamiento persistente (reduce el riesgo de que el navegador purgue los datos).
 */
export async function bootstrap(): Promise<BootstrapResult> {
  await db.open();
  await seedLibrary();
  const prefs = await preferencesRepository.get();
  // Revisa logros pendientes (p. ej. tras una importación). Silencioso: no bloquea el arranque.
  void gamificationService.evaluateAndPersist().catch(() => undefined);
  let persisted = false;
  try {
    if (navigator.storage?.persisted) {
      persisted = await navigator.storage.persisted();
      if (!persisted && navigator.storage.persist) persisted = await navigator.storage.persist();
    }
  } catch {
    persisted = false;
  }
  return { onboardingCompleted: prefs.onboardingCompleted, persisted };
}
