import type { Discomfort, TrainingPlace } from '@/domain/planner/assistantProfile';
import type { Equipment, ExperienceLevel, TrainingGroup, TrainingObjective } from '@/domain/types';
import { maxExercisesPerSession } from '@/domain/planner/programming';
import { t } from '@/i18n/es';

/**
 * Lo que dice Atlas en el asistente. Cada pregunta tiene su frase y cada respuesta una reacción
 * que explica qué hará con ella: así el usuario entiende para qué se le pregunta.
 * Solo se promete lo que el planificador hace de verdad.
 */

export const GOAL_REACTION: Record<TrainingObjective, string> = {
  hypertrophy: 'Entre 6 y 15 repeticiones cerca del fallo, y cada músculo dos veces por semana si tus días lo permiten.',
  strength: 'Los básicos primero y pesados: pocas repeticiones con descansos largos.',
  fat_loss: 'Fuerza para conservar músculo, descansos más cortos y cardio: te propongo 2 días.',
  health: 'Cargas moderadas, sin llegar al fallo, y un día de cardio.',
  endurance: 'Más repeticiones, descansos cortos y 3 días de cardio.',
  performance: 'Básicos pesados y rápidos, con algo de cardio para tu deporte.',
};

export function daysReaction(count: number): string {
  if (count === 0) return 'Toca tus días, o elige cuántos y los reparto yo.';
  if (count === 1) return 'Un día: cuerpo completo para aprovecharlo al máximo.';
  if (count === 2) return 'Dos días de cuerpo completo, separados para que recuperes.';
  if (count === 3) return 'Tres días: el punto ideal para progresar descansando entre medias.';
  if (count === 4) return 'Cuatro días: puedo alternar torso y pierna, dos veces cada uno.';
  if (count <= 6) return `${count} días: frecuencia alta. Repartiré la carga para que nada se solape.`;
  return 'Siete días, sin descanso. Repartiré la carga lo mejor posible, pero escucha a tu cuerpo.';
}

/** Ejercicios que caben en una sesión: los mismos que usará el planificador para tu nivel. */
export function minutesReaction(minutes: number, experience: ExperienceLevel = 'intermediate'): string {
  const n = maxExercisesPerSession(minutes, experience);
  if (minutes <= 30) return `Sesiones cortas e intensas: unos ${n} ejercicios.`;
  if (minutes > 90) return `Sesiones largas: unos ${n} ejercicios con más series y descansos sin prisa. Más ejercicios no darían más resultado.`;
  return `${minutes} min dan para unos ${n} ejercicios, calentamiento incluido.`;
}

export const PLACE_REACTION: Record<TrainingPlace, string> = {
  gym: 'Usaré toda la biblioteca: máquinas, barras, poleas y más.',
  home: 'Solo mancuernas, bandas, kettlebell y tu peso.',
  bodyweight: 'Todo con tu propio peso. Se puede progresar mucho así.',
};

export function equipmentReaction(equipment: readonly Equipment[]): string {
  if (!equipment.length) return 'Marca lo que tienes y solo usaré eso.';
  return `Solo usaré: ${equipment.map((e) => t.equipment[e].toLowerCase()).join(', ')}.`;
}

export function focusReaction(groups: readonly TrainingGroup[]): string {
  if (!groups.length) return 'Equilibrado: todo por igual. Toca un músculo si quieres darle más.';
  const names = groups.map((g) => t.groups[g].toLowerCase());
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names[0];
  return `Prioridad a ${list}: irán primero en cada sesión y, si no estás empezando, con una serie extra.`;
}

export function cardioReaction(sessions: number, recommended: number): string {
  if (sessions === 0) return recommended ? `Sin cardio, como prefieras. Para tu objetivo te recomendaría ${recommended}.` : 'Sin cardio: todo el tiempo para la fuerza.';
  const fit = sessions === recommended ? ' Justo lo ideal.' : '';
  return `${sessions} ${sessions === 1 ? 'día' : 'días'} de cardio, en días libres o al final de una sesión.${fit}`;
}

export const DISCOMFORT_LABEL: Record<Discomfort, string> = {
  knees: 'Rodillas',
  lower_back: 'Zona lumbar',
  shoulders: 'Hombros',
};

export function limitsReaction(discomforts: readonly Discomfort[], avoided: number): string {
  if (!discomforts.length && !avoided) return 'Perfecto. Si algo te molesta más adelante, lo ajustamos.';
  const parts: string[] = [];
  if (discomforts.includes('knees')) parts.push('sin sentadillas ni zancadas');
  if (discomforts.includes('lower_back')) parts.push('sin pesos muertos ni cargas pesadas');
  if (discomforts.includes('shoulders')) parts.push('sin press por encima de la cabeza');
  if (avoided) parts.push(`sin ${avoided === 1 ? 'el ejercicio que no quieres' : `los ${avoided} ejercicios que no quieres`}`);
  return `Lo tendré en cuenta: ${parts.join(', ')}. Si el dolor persiste, consulta a un profesional.`;
}
