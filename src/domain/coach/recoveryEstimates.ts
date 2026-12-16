import { addDaysKey, hoursBetween } from '../dates';
import { classifySet, inRange, type AnalyticsInput, type EffortSettings } from '../analytics';
import { MUSCLE_SIZE, type MuscleSize } from '../muscles';
import type { RecoveryState } from '../recovery';
import type { DateKey, ExerciseSet, MuscleId } from '../types';

/**
 * Carga y recuperación por músculo, estimadas (nunca un estado fisiológico real). Documentado en
 * docs/METHODOLOGY.md.
 *
 * 1. Cada serie de trabajo deja una «dosis» en los músculos que trabaja: principal = 1,
 *    secundario = la fracción configurada (0,5 por defecto), multiplicada por lo dura que fue.
 *    Con RIR apuntado manda el RIR; sin él, se compara la serie con tu mejor marca en ese
 *    ejercicio (1RM estimado o repeticiones): cerca de tu máximo pesa como una serie al fallo,
 *    muy lejos apenas cuenta. El calentamiento no carga.
 * 2. La dosis de una sesión en un músculo abre una ventana de recuperación: más larga cuanto
 *    más grande es el músculo y más dosis recibió (y si acabaste sin energía o lo indica tu ajuste).
 * 3. Dentro de la ventana el músculo pasa por niveles según el tiempo transcurrido: una sesión
 *    dura empieza en «muy cargado», sigue en «cargado» y termina en «casi listo».
 * 4. Si vuelves a cargar un músculo antes de terminar su ventana, lo que quedaba se suma a la
 *    nueva sesión.
 * Una serie suelta (unas dominadas) no llega a la dosis mínima: no tiñe el músculo.
 */

/** Ventana de recuperación de una sesión dura estándar (unas 4 series duras), según el tamaño del músculo. */
export const BASE_WINDOW_HOURS: Record<MuscleSize, number> = { small: 36, medium: 48, large: 60 };
/** Dosis (series duras equivalentes) desde la que una sesión cuenta como dura: empieza en «muy cargado». */
export const DOSE_HEAVY = 3.5;
/** Desde aquí empieza en «cargado». */
export const DOSE_MEDIUM = 2.2;
/** Por debajo de esta dosis la sesión no tiñe el músculo de carga (una serie suelta): se ve como listo. */
export const DOSE_MIN = 1.5;
/** Cuántos días atrás se buscan tus mejores marcas para medir lo dura que fue cada serie. */
const REFERENCE_DAYS = 120;

export type FatigueLevel = 'high' | 'moderate' | 'light' | 'ready';

export interface LoadedBy {
  exerciseId: string;
  name: string;
  /** Series de trabajo de ese ejercicio. */
  sets: number;
  primary: boolean;
}

export interface RecoveryEstimate {
  muscle: MuscleId;
  /** Horas desde la última sesión que lo cargó. */
  hoursSince: number;
  /** Horas totales estimadas desde esa sesión hasta estar listo (las pasadas más las que faltan). */
  windowHours: number;
  hoursLeft: number;
  state: RecoveryState;
  level: FatigueLevel;
  /** Carga que le queda, en series duras equivalentes. */
  fatigue: number;
  /** Dosis que dejó la última sesión (series ponderadas por papel y esfuerzo). */
  lastSessionSets: number;
  /** Si en esa sesión fue músculo principal. */
  primary: boolean;
  lastSession: { workoutId: string; date: DateKey; exercises: LoadedBy[] };
}

/** Tu mejor marca reciente por ejercicio: 1RM estimado con peso o, sin peso, repeticiones. */
export type StrengthReference = Map<string, { e1rm: number; reps: number }>;

/** 1RM estimado (Epley) sin tope de repeticiones: solo se usa para comparar series del mismo ejercicio. */
const e1rm = (weightKg: number, reps: number) => weightKg * (1 + reps / 30);

export function strengthReference(data: AnalyticsInput, today: DateKey): StrengthReference {
  const from = addDaysKey(today, -REFERENCE_DAYS);
  const ok = new Set(data.workouts.filter((w) => w.status === 'completed' && w.date >= from && w.date <= today).map((w) => w.id));
  const ref: StrengthReference = new Map();
  for (const s of data.sets) {
    if (!ok.has(s.workoutId) || !s.completed || s.type === 'warmup' || !s.reps) continue;
    const cur = ref.get(s.exerciseId) ?? { e1rm: 0, reps: 0 };
    if (s.weightKg) cur.e1rm = Math.max(cur.e1rm, e1rm(s.weightKg, s.reps));
    cur.reps = Math.max(cur.reps, s.reps);
    ref.set(s.exerciseId, cur);
  }
  return ref;
}

/**
 * Cuánto cuenta una serie según lo dura que fue. Con RIR: al fallo o RIR ≤ 1 pesa más, con RIR
 * alto pesa menos. Sin RIR: la serie frente a tu mejor marca en ese ejercicio.
 */
export function setEffortFactor(s: Pick<ExerciseSet, 'type' | 'rir' | 'weightKg' | 'reps'>, ref?: { e1rm: number; reps: number }): number {
  if (s.type === 'failure') return 1.2;
  const drop = s.type === 'drop' ? 0.7 : 1;
  if (s.rir !== null) {
    if (s.rir <= 1) return 1.15 * drop;
    if (s.rir <= 3) return 1 * drop;
    if (s.rir <= 4) return 0.75 * drop;
    return 0.5 * drop;
  }
  const rel = !ref || !s.reps ? null : s.weightKg && ref.e1rm ? e1rm(s.weightKg, s.reps) / ref.e1rm : ref.reps ? s.reps / ref.reps : null;
  if (rel === null) return 0.9 * drop;
  if (rel >= 0.95) return 1.15 * drop;
  if (rel >= 0.85) return 1 * drop;
  if (rel >= 0.72) return 0.8 * drop;
  return 0.55 * drop;
}

function energyFactor(energy: number | null | undefined): number {
  if (energy === 1) return 1.2;
  if (energy === 2) return 1.1;
  return 1;
}

/** Horas de recuperación de una dosis en un músculo: la base de su tamaño, más larga con más dosis. */
export function windowHours(dose: number, size: MuscleSize, multiplier = 1): number {
  const scale = Math.min(1.4, Math.max(0.8, 0.7 + 0.085 * dose));
  const light = dose < DOSE_MEDIUM ? 0.6 : 1;
  return BASE_WINDOW_HOURS[size] * scale * light * multiplier;
}

/** Nivel según la dosis y la parte de la ventana que ya pasó. */
export function fatigueLevel(dose: number, elapsed: number): FatigueLevel {
  if (dose < DOSE_MIN || elapsed >= 1) return 'ready';
  if (dose >= DOSE_HEAVY) return elapsed < 0.4 ? 'high' : elapsed < 0.75 ? 'moderate' : 'light';
  if (dose >= DOSE_MEDIUM) return elapsed < 0.55 ? 'moderate' : 'light';
  return 'light';
}

const LEVEL_STATE: Record<FatigueLevel, RecoveryState> = { high: 'recent', moderate: 'recovering', light: 'recovering', ready: 'likely_ready' };

interface Session {
  end: number;
  dose: number;
  energy: number;
  workoutId: string;
  date: DateKey;
  primary: boolean;
  exercises: Map<string, LoadedBy>;
}

/**
 * Dosis de cada sesión en cada músculo (series duras equivalentes). La usan el mapa del cuerpo,
 * Atlas y las tarjetas para compartir: así el cuerpo que compartes es el que ves en Progreso.
 */
export function sessionDoses(data: AnalyticsInput, effort: EffortSettings, ref: StrengthReference): Map<MuscleId, Map<string, Session>> {
  const weById = new Map(data.exercises.map((e) => [e.id, e]));
  const workoutById = new Map(data.workouts.map((w) => [w.id, w]));
  const out = new Map<MuscleId, Map<string, Session>>();
  for (const s of data.sets) {
    const we = weById.get(s.workoutExerciseId);
    const w = workoutById.get(s.workoutId);
    if (!we || !w || w.status !== 'completed' || we.snapshot.type === 'cardio') continue;
    const kind = classifySet(s, effort);
    if (kind === null || kind === 'warmup') continue;
    const factor = setEffortFactor(s, ref.get(s.exerciseId));
    const roles: [MuscleId, number, boolean][] = [
      ...we.snapshot.primaryMuscles.map((m): [MuscleId, number, boolean] => [m, 1, true]),
      ...we.snapshot.secondaryMuscles.map((m): [MuscleId, number, boolean] => [m, effort.secondaryWeight, false]),
    ];
    for (const [m, weight, primary] of roles) {
      if (weight <= 0) continue;
      const byWorkout = out.get(m) ?? new Map<string, Session>();
      const session = byWorkout.get(w.id) ?? {
        end: Date.parse(w.endedAt ?? w.startedAt),
        dose: 0,
        energy: energyFactor(w.feedback?.energy),
        workoutId: w.id,
        date: w.date,
        primary: false,
        exercises: new Map<string, LoadedBy>(),
      };
      session.dose += weight * factor;
      session.primary ||= primary;
      const ex = session.exercises.get(we.id) ?? { exerciseId: we.exerciseId, name: we.snapshot.nameEs, sets: 0, primary };
      ex.sets += 1;
      session.exercises.set(we.id, ex);
      byWorkout.set(w.id, session);
      out.set(m, byWorkout);
    }
  }
  return out;
}

export function recoveryEstimates(data: AnalyticsInput, effort: EffortSettings, multiplier: number, today: DateKey, now: Date, days = 6): RecoveryEstimate[] {
  const ref = strengthReference(data, today);
  const doses = sessionDoses(inRange(data, { from: addDaysKey(today, -days), to: today }), effort, ref);
  const t = now.getTime();
  const out: RecoveryEstimate[] = [];
  for (const [muscle, byWorkout] of doses) {
    const size = MUSCLE_SIZE[muscle];
    const sessions = [...byWorkout.values()].filter((s) => s.end <= t).sort((a, b) => a.end - b.end);
    // Encadena las sesiones: lo que quedaba de la anterior se suma a la siguiente.
    let carried: { dose: number; window: number; session: Session } | null = null;
    for (const s of sessions) {
      const left: number = carried ? carried.dose * Math.max(0, 1 - (s.end - carried.session.end) / 3_600_000 / carried.window) : 0;
      const dose: number = s.dose + left;
      carried = { dose, window: windowHours(dose, size, multiplier * s.energy), session: s };
    }
    // Por debajo de una serie entera ni siquiera cuenta como «lo trabajaste»; hasta la dosis
    // mínima se ve como listo (trabajado, sin carga que recuperar).
    if (!carried || carried.dose < 1) continue;
    const since = (t - carried.session.end) / 3_600_000;
    const hoursLeft = Math.max(0, carried.window - since);
    // Con menos de media hora por delante ya se da por listo (y nunca «casi listo» con 0 h).
    const elapsed = hoursLeft < 0.5 ? 1 : since / carried.window;
    const level = fatigueLevel(carried.dose, elapsed);
    out.push({
      muscle,
      hoursSince: Math.max(0, Math.round(hoursBetween(new Date(carried.session.end).toISOString(), now))),
      hoursLeft: Math.round(hoursLeft),
      windowHours: Math.max(1, Math.round(carried.window)),
      state: LEVEL_STATE[level],
      level,
      fatigue: Math.round(carried.dose * Math.max(0, 1 - elapsed) * 10) / 10,
      lastSessionSets: Math.round(carried.session.dose * 10) / 10,
      primary: carried.session.primary,
      lastSession: {
        workoutId: carried.session.workoutId,
        date: carried.session.date,
        exercises: [...carried.session.exercises.values()].sort((a, b) => Number(b.primary) - Number(a.primary) || b.sets - a.sets),
      },
    });
  }
  return out.sort((a, b) => b.fatigue - a.fatigue);
}
