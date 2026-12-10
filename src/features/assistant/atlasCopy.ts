import type { Discomfort, TrainingPlace } from '@/domain/planner/assistantProfile';
import type { ExperienceLevel, TrainingGroup, TrainingObjective } from '@/domain/types';
import { t } from '@/i18n/es';

/**
 * Lo que dice Atlas en el asistente. Cada pregunta tiene su frase y cada respuesta una reacción
 * que explica qué hará con ella: así el usuario entiende para qué se le pregunta.
 * Solo se promete lo que el planificador hace de verdad.
 */

export const GOAL_REACTION: Record<TrainingObjective, string> = {
  hypertrophy: 'Ganar músculo: intentaré que cada grupo se trabaje dos veces por semana si tus días lo permiten.',
  strength: 'Ganar fuerza: me centraré en los grandes grupos y en repartir bien la recuperación.',
  fat_loss: 'Perder grasa: fuerza para conservar músculo y cardio para gastar más. Te propongo 2 días.',
  health: 'Estar en forma: un poco de todo, sin pasarnos. Incluyo un día de cardio.',
  endurance: 'Resistencia: más cardio y fuerza para que el cuerpo aguante. Te propongo 3 días.',
  performance: 'Rendimiento: fuerza general y algo de cardio para complementar tu deporte.',
};

export const LEVEL_LABEL: Record<ExperienceLevel, string> = {
  beginner: 'Empiezo',
  intermediate: 'Ya entreno',
  advanced: 'Años entrenando',
};

export function daysReaction(count: number): string {
  if (count === 0) return 'Toca los días que vas a entrenar. Si dudas, elige un número y los reparto yo.';
  if (count === 1) return 'Un día: haremos cuerpo completo para aprovecharlo al máximo.';
  if (count === 2) return 'Dos días: cuerpo completo en ambos, separados para que recuperes.';
  if (count === 3) return 'Tres días: el punto ideal para progresar con descansos entre medias.';
  if (count === 4) return 'Cuatro días: puedo dividir torso y pierna y repetir cada uno.';
  if (count <= 6) return `${count} días: frecuencia alta. Repartiré la carga para que nada se solape.`;
  return 'Los siete no: necesitas al menos un día de descanso. Usaré seis y elegiré cuál descansas.';
}

/** Ejercicios aproximados que caben en una sesión (unos 9-10 minutos por ejercicio con descansos). */
export function minutesReaction(minutes: number): string {
  const n = Math.max(2, Math.round((minutes - 5) / 9.5));
  if (minutes <= 30) return `${minutes} min: sesiones cortas e intensas, unos ${n} ejercicios.`;
  return `${minutes} min dan para unos ${n} ejercicios por sesión, calentamiento incluido.`;
}

export const PLACE_REACTION: Record<TrainingPlace, string> = {
  gym: 'Gimnasio completo: elegiré entre todos los ejercicios de la biblioteca.',
  home: 'En casa: solo mancuernas, bandas, kettlebell y peso corporal.',
  bodyweight: 'Sin material: todo con tu propio peso. Se puede progresar mucho así.',
};

export function focusReaction(groups: readonly TrainingGroup[]): string {
  if (!groups.length) return 'Equilibrado: trabajaré todo por igual. Toca un músculo si quieres darle más.';
  const names = groups.map((g) => t.groups[g].toLowerCase());
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names[0];
  return `Prioridad a ${list}: irán primero en cada sesión y, si no estás empezando, con una serie extra.`;
}

export function cardioReaction(sessions: number, recommended: number): string {
  if (sessions === 0) return recommended ? `Sin cardio, como prefieras. Para tu objetivo te recomendaría ${recommended}.` : 'Sin cardio: todo el tiempo para la fuerza.';
  const fit = sessions === recommended ? ' Justo lo que te recomiendo.' : '';
  return `${sessions} ${sessions === 1 ? 'día' : 'días'} de cardio: en días libres o al final de una sesión si te sobra tiempo.${fit}`;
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
