import type { Exercise } from '@/domain/types';
import { t } from '@/i18n/es';

export function exerciseSubtitle(e: Exercise): string {
  const muscles = e.type === 'cardio' ? t.categories.cardio : e.primaryMuscles.map((m) => t.muscles[m]).join(', ');
  const eq = e.equipment.map((x) => t.equipment[x]).join(' · ');
  return [muscles, eq].filter(Boolean).join(' — ');
}
