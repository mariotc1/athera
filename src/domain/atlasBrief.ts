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

export function atlasBrief(input: AtlasBriefInput): AtlasBrief {
  const { today, data, todaySessions, nextSession, insights, exerciseName, formatKg, body, muscleName } = input;
  const pending = todaySessions.filter((s) => s.status === 'planned');
  const doneToday = data.workouts.filter((w) => w.status === 'completed' && w.date === today);
  const warning = insights.find((i) => i.severity === 'warning');

  const now = input.now ?? new Date();

  // 0. Hoy toca un músculo que aún no ha cumplido su descanso: mejor saberlo antes de empezar.
  if (body && muscleName && input.plannedLoad) {
    for (const session of pending) {
      const tired = sessionConflicts(input.plannedLoad(session), body, trainingMoment(today, now));
      if (!tired.length) continue;
      const names = tired.slice(0, 2).map((s, i) => (i ? muscleName(s.muscle).toLowerCase() : muscleName(s.muscle)));
      return {
        mood: 'thinking',
        text: `${names.join(' y ')} ${names.length > 1 ? 'aún se recuperan' : 'aún se recupera'} (listo ${readyWhen(tired[0]!.readyAt!, now)}). Hoy, menos series o mueve ${session.name}.`,
        evidence: tired.slice(0, 3).map((s) => `${muscleName(s.muscle)}: entrenado hace ${s.hoursSince} h; suele necesitar unas ${s.windowHours} h.`),
        to: '/progreso',
      };
    }
  }

  // 1. Hoy hay sesión: recuerda la referencia a superar en el primer ejercicio con historial.
  for (const session of pending) {
    for (const pe of session.exercises) {
      const last = lastBestSet(pe.exerciseId, data, today);
      const name = exerciseName(pe.exerciseId);
      if (!last || !name) continue;
      return {
        mood: 'happy',
        text: `Tu referencia en ${name}: ${formatKg(last.weightKg)} × ${last.reps}. Hoy, una repetición más.`,
        evidence: [`Mejor serie de trabajo del ${last.date}: ${formatKg(last.weightKg)} × ${last.reps}.`],
        to: `/plan/sesion/${session.id}`,
      };
    }
  }

  // 2. Un aviso del coach importa más que cualquier mensaje genérico.
  if (warning) return { mood: 'thinking', text: warning.title, evidence: [warning.message, ...warning.evidence], to: '/coach' };

  // 3. Reconocer el trabajo de hoy.
  if (doneToday.length) {
    const ids = new Set(doneToday.map((w) => w.id));
    const sets = data.sets.filter((s) => ids.has(s.workoutId) && s.completed && isWorkingSet(s)).length;
    return { mood: 'cheer', text: `${sets} ${sets === 1 ? 'serie' : 'series'} de trabajo hoy. Buen trabajo: ahora, a recuperar.`, to: '/historial' };
  }

  // 4. Día sin sesión tras entrenar fuerte: qué conviene hoy, en una frase.
  if (body && muscleName && !pending.length) {
    const recent = [...body.values()].filter((s) => s.state === 'recent').sort((a, b) => b.hoursLeft - a.hoursLeft);
    if (recent.length) {
      const groups = new Set(recent.map((s) => MUSCLE_GROUP[s.muscle]));
      const lower = [...groups].every((g) => LOWER_BODY_GROUPS.includes(g));
      const upper = [...groups].every((g) => UPPER_BODY_GROUPS.includes(g));
      const tip = lower ? 'Si entrenas hoy, mejor tren superior.' : upper ? 'Si entrenas hoy, mejor pierna.' : 'Hoy, descanso o algo suave.';
      return {
        mood: 'idle',
        text: `${muscleName(recent[0]!.muscle)} aún se recupera (listo ${readyWhen(recent[0]!.readyAt!, now)}). ${tip}`,
        evidence: recent.slice(0, 3).map((s) => `${muscleName(s.muscle)}: entrenado hace ${s.hoursSince} h; suele necesitar unas ${s.windowHours} h.`),
        to: '/progreso',
      };
    }
  }

  if (pending[0]) return { mood: 'happy', text: `Primera vez con ${pending[0].name}: apunta cada serie y la próxima tendrás tu referencia.`, to: `/plan/sesion/${pending[0].id}` };

  const positive = insights.find((i) => i.severity === 'positive') ?? insights[0];
  if (positive) return { mood: positive.severity === 'positive' ? 'cheer' : 'idle', text: positive.title, evidence: [positive.message, ...positive.evidence], to: '/coach' };

  if (nextSession) return { mood: 'idle', text: `Día de recuperación. Lo siguiente: ${nextSession.name}.`, to: `/plan/sesion/${nextSession.id}` };

  if (!data.workouts.some((w) => w.status === 'completed')) {
    return { mood: 'idle', text: 'Registra tu primer entreno y te daré referencias con tus propios datos.', to: '/coach' };
  }
  return { mood: 'idle', text: 'Todo en orden. Sigue sumando sesiones y te contaré cómo progresas.', to: '/coach' };
}

/** Resumen de la pantalla del coach: cuántos avisos y buenas noticias hay, en una frase. */
export function coachHeadline(insights: readonly Insight[], hasData: boolean): { mood: AtlasBrief['mood']; title: string; body: string } {
  if (!hasData) {
    return { mood: 'idle', title: 'Aún no tengo datos', body: 'Registra tus entrenos y analizaré frecuencia, recuperación y progresión, siempre con pruebas.' };
  }
  const warnings = insights.filter((i) => i.severity === 'warning').length;
  const positives = insights.filter((i) => i.severity === 'positive').length;
  if (warnings) {
    const good = positives ? ` y ${positives} ${positives === 1 ? 'buena noticia' : 'buenas noticias'}` : '';
    return { mood: 'thinking', title: `${warnings} ${warnings === 1 ? 'cosa que revisar' : 'cosas que revisar'}${good}`, body: 'Empieza por los avisos: son los que más pueden ayudarte esta semana.' };
  }
  if (positives) return { mood: 'cheer', title: `${positives} ${positives === 1 ? 'buena noticia' : 'buenas noticias'}`, body: 'Vas por buen camino. Te dejo el detalle y los datos que lo respaldan.' };
  return { mood: 'happy', title: 'Todo en orden', body: 'Tu frecuencia, volumen y progresión no muestran nada que ajustar ahora mismo.' };
}
