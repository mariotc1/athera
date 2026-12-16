import type { AnalyticsInput } from './analytics';
import { readyWhen, sessionConflicts, trainingMoment, type MuscleStatus } from './bodyStatus';
import { LOWER_BODY_GROUPS, MUSCLE_GROUP, UPPER_BODY_GROUPS } from './muscles';
import type { Insight } from './coach/types';
import type { DateKey, MuscleId, ScheduledSession } from './types';
import { isWorkingSet } from './workoutMetrics';

/**
 * Mensaje diario de Atlas en el inicio: una sola frase útil, basada en datos.
 * Prioridad: lo que ayuda a entrenar hoy > avisos del coach > reconocimiento > contexto.
 */
export interface AtlasBrief {
  mood: 'idle' | 'happy' | 'thinking' | 'cheer';
  text: string;
  /** Datos que justifican el mensaje (se muestran al desplegar). */
  evidence?: string[];
  to: string;
}

export interface AtlasBriefInput {
  today: DateKey;
  data: AnalyticsInput;
  todaySessions: readonly ScheduledSession[];
  nextSession?: ScheduledSession;
  insights: readonly Insight[];
  exerciseName: (exerciseId: string) => string | undefined;
  formatKg: (kg: number) => string;
  /** Estado del cuerpo (ver `bodyStatus`), para avisar si hoy toca algo que aún se recupera. */
  body?: Map<MuscleId, MuscleStatus>;
  muscleName?: (m: MuscleId) => string;
  /** Series ponderadas que pide cada sesión a cada músculo (ver `plannedSetsByMuscle`). */
  plannedLoad?: (s: ScheduledSession) => ReadonlyMap<MuscleId, number>;
  now?: Date;
}

/** Mejor serie de trabajo (más peso, luego más reps) del último entreno completado con ese ejercicio. */
export function lastBestSet(exerciseId: string, data: AnalyticsInput, before: DateKey): { date: DateKey; weightKg: number; reps: number } | null {
  const workouts = data.workouts.filter((w) => w.status === 'completed' && w.date < before).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  for (const w of workouts) {
    const sets = data.sets.filter((s) => s.workoutId === w.id && s.exerciseId === exerciseId && s.completed && isWorkingSet(s) && s.weightKg != null && s.reps != null);
    if (!sets.length) continue;
    const best = sets.reduce((a, b) => (b.weightKg! > a.weightKg! || (b.weightKg === a.weightKg && b.reps! > a.reps!) ? b : a));
    return { date: w.date, weightKg: best.weightKg!, reps: best.reps! };
  }
  return null;
}

/** Cuántos mensajes como mucho va alternando Atlas en el inicio. */
export const MAX_BRIEFS = 4;

/**
 * Todo lo que Atlas tiene que decirte hoy, de lo más útil a lo menos (como mucho `MAX_BRIEFS`):
 * el inicio los va alternando para que el mensaje no sea siempre el mismo. El primero es el más
 * importante y es el que se ve al entrar.
 */
export function atlasBriefs(input: AtlasBriefInput): AtlasBrief[] {
  const { today, data, todaySessions, nextSession, insights, exerciseName, formatKg, body, muscleName } = input;
  const pending = todaySessions.filter((s) => s.status === 'planned');
  const doneToday = data.workouts.filter((w) => w.status === 'completed' && w.date === today);
  const now = input.now ?? new Date();
  const out: AtlasBrief[] = [];
  const add = (b: AtlasBrief) => {
    if (!out.some((x) => x.text === b.text)) out.push(b);
  };

  // 0. Hoy toca un músculo que aún no ha cumplido su descanso: mejor saberlo antes de empezar.
  if (body && muscleName && input.plannedLoad) {
    for (const session of pending) {
      const tired = sessionConflicts(input.plannedLoad(session), body, trainingMoment(today, now));
      if (!tired.length) continue;
      const names = tired.slice(0, 2).map((s, i) => (i ? muscleName(s.muscle).toLowerCase() : muscleName(s.muscle)));
      add({
        mood: 'thinking',
        text: `${names.join(' y ')} ${names.length > 1 ? 'aún se recuperan' : 'aún se recupera'} (listo ${readyWhen(tired[0]!.readyAt!, now)}). Hoy, menos series o mueve ${session.name}.`,
        evidence: tired.slice(0, 3).map((s) => `${muscleName(s.muscle)}: entrenado hace ${s.hoursSince} h; suele necesitar unas ${s.windowHours} h.`),
        to: '/progreso',
      });
      break;
    }
  }

  // 1. Hoy hay sesión: la referencia a superar en el primer ejercicio con historial.
  let reference = false;
  for (const session of pending) {
    for (const pe of session.exercises) {
      const last = lastBestSet(pe.exerciseId, data, today);
      const name = exerciseName(pe.exerciseId);
      if (!last || !name) continue;
      add({
        mood: 'happy',
        text: `Tu referencia en ${name}: ${formatKg(last.weightKg)} × ${last.reps}. Hoy, una repetición más.`,
        evidence: [`Mejor serie de trabajo del ${last.date}: ${formatKg(last.weightKg)} × ${last.reps}.`],
        to: `/plan/sesion/${session.id}`,
      });
      reference = true;
      break;
    }
    if (reference) break;
  }

  // 2. Los avisos del coach importan más que cualquier mensaje genérico (como mucho dos).
  for (const warning of insights.filter((i) => i.severity === 'warning').slice(0, 2)) {
    add({ mood: 'thinking', text: warning.title, evidence: [warning.message, ...warning.evidence], to: '/coach' });
  }

  // 3. Reconocer el trabajo de hoy.
  if (doneToday.length) {
    const ids = new Set(doneToday.map((w) => w.id));
    const sets = data.sets.filter((s) => ids.has(s.workoutId) && s.completed && isWorkingSet(s)).length;
    add({ mood: 'cheer', text: `${sets} ${sets === 1 ? 'serie' : 'series'} de trabajo hoy. Buen trabajo: ahora, a recuperar.`, to: '/historial' });
  }

  // 4. Día sin sesión tras entrenar fuerte: qué conviene hoy, en una frase.
  if (body && muscleName && !pending.length) {
    const recent = [...body.values()].filter((s) => s.state === 'recent').sort((a, b) => b.hoursLeft - a.hoursLeft);
    if (recent.length) {
      const groups = new Set(recent.map((s) => MUSCLE_GROUP[s.muscle]));
      const lower = [...groups].every((g) => LOWER_BODY_GROUPS.includes(g));
      const upper = [...groups].every((g) => UPPER_BODY_GROUPS.includes(g));
      const tip = lower ? 'Si entrenas hoy, mejor tren superior.' : upper ? 'Si entrenas hoy, mejor pierna.' : 'Hoy, descanso o algo suave.';
      add({
        mood: 'idle',
        text: `${muscleName(recent[0]!.muscle)} aún se recupera (listo ${readyWhen(recent[0]!.readyAt!, now)}). ${tip}`,
        evidence: recent.slice(0, 3).map((s) => `${muscleName(s.muscle)}: entrenado hace ${s.hoursSince} h; suele necesitar unas ${s.windowHours} h.`),
        to: '/progreso',
      });
    }
  }

  if (pending[0] && !reference) add({ mood: 'happy', text: `Primera vez con ${pending[0].name}: apunta cada serie y la próxima tendrás tu referencia.`, to: `/plan/sesion/${pending[0].id}` });

  // 5. Buenas noticias (progresión, récords, constancia).
  for (const positive of insights.filter((i) => i.severity === 'positive').slice(0, 2)) {
    add({ mood: 'cheer', text: positive.title, evidence: [positive.message, ...positive.evidence], to: '/coach' });
  }

  if (nextSession && !pending.length) add({ mood: 'idle', text: `Día de recuperación. Lo siguiente: ${nextSession.name}.`, to: `/plan/sesion/${nextSession.id}` });

  if (!out.length) {
    const info = insights[0];
    if (info) add({ mood: 'idle', text: info.title, evidence: [info.message, ...info.evidence], to: '/coach' });
    else if (!data.workouts.some((w) => w.status === 'completed')) add({ mood: 'idle', text: 'Registra tu primer entreno y te daré referencias con tus propios datos.', to: '/coach' });
    else add({ mood: 'idle', text: 'Todo en orden. Sigue sumando sesiones y te contaré cómo progresas.', to: '/coach' });
  }
  return out.slice(0, MAX_BRIEFS);
}

/** El mensaje más importante de Atlas hoy (el primero de `atlasBriefs`). */
export function atlasBrief(input: AtlasBriefInput): AtlasBrief {
  return atlasBriefs(input)[0]!;
}

/** Las tres preguntas que responde Atlas en su pestaña. */
export type AtlasTopic = 'today' | 'progress' | 'improve';

/** A qué pregunta pertenece cada observación: hoy (lo que afecta a la sesión de hoy), cómo voy o qué mejorar. */
export function topicOf(insight: Insight): AtlasTopic {
  if (insight.category === 'recovery' && insight.id.startsWith('recovery-')) return 'today';
  if (insight.severity === 'positive' || insight.category === 'progression') return 'progress';
  return 'improve';
}

export interface TopicAnswer {
  mood: AtlasBrief['mood'];
  title: string;
  body: string;
}

/** «¿Cómo voy?»: lo que va a más, o si todo está estable, con los días de la semana como contexto. */
export function progressAnswer(insights: readonly Insight[], week: { days: number; target: number }): TopicAnswer {
  const mine = insights.filter((i) => topicOf(i) === 'progress');
  const ups = mine.filter((i) => i.severity === 'positive').length;
  const days = `Esta semana llevas ${week.days} de ${week.target} ${week.target === 1 ? 'día' : 'días'}.`;
  if (ups) return { mood: 'cheer', title: ups === 1 ? 'Una cosa va a más' : `${ups} cosas van a más`, body: days };
  if (mine.length) return { mood: 'thinking', title: 'Estás estable: toca un empujón', body: days };
  return { mood: 'idle', title: 'Aún no puedo compararte', body: 'Repite un ejercicio en las próximas dos semanas y te diré si subes peso o repeticiones.' };
}

/** Entrenos completados por debajo de los cuales «todo en orden» sería decir algo sin pruebas. */
export const IMPROVE_MIN_WORKOUTS = 4;

/** «¿Qué mejoro?»: cuántas cosas ajustar (avisos primero), que aún es pronto o que todo está en orden. */
export function improveAnswer(insights: readonly Insight[], completedWorkouts: number): TopicAnswer {
  const n = insights.filter((i) => topicOf(i) === 'improve').length;
  if (!n && completedWorkouts < IMPROVE_MIN_WORKOUTS) {
    return { mood: 'idle', title: 'Aún es pronto', body: 'Prefiero no opinar sin datos: con unos entrenos más veré si algún grupo se queda atrás.' };
  }
  if (!n) return { mood: 'cheer', title: 'Nada que corregir', body: 'Frecuencia, volumen y equilibrio en orden. Sigue así.' };
  return { mood: 'thinking', title: n === 1 ? 'Una cosa que ajustar' : `${n} cosas que ajustar`, body: 'Toca cada una y te enseño los datos.' };
}
