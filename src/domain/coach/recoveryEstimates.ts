import { addDaysKey, hoursBetween } from '../dates';
import { classifySet, inRange, type AnalyticsInput, type EffortSettings } from '../analytics';
import { MUSCLE_SIZE, type MuscleSize } from '../muscles';
import type { RecoveryState } from '../recovery';
import type { DateKey, ExerciseSet, MuscleId } from '../types';

/**
 * Fatiga por músculo, estimada (nunca un estado fisiológico real). Documentado en docs/METHODOLOGY.md.
 *
 * Cada serie de trabajo deja una carga en los músculos que trabaja:
 * - principal = 1, secundario = la fracción configurada (0,5 por defecto);
 * - multiplicada por el esfuerzo: al fallo o RIR ≤ 1 pesa más, con RIR alto pesa menos;
 * - el calentamiento no carga.
 * Esa carga se disipa con el tiempo (vida media según el tamaño del músculo, alargada si
 * acabaste sin energía y por el multiplicador de los ajustes). La fatiga de hoy es la suma de lo
 * que queda de cada sesión, así que cinco dominadas sueltas apenas cuentan y una sesión de
 * espalda de cinco ejercicios carga mucho más y tarda más en irse.
 */

/** Horas en que se disipa la mitad de la carga, según el tamaño del músculo. */
export const FATIGUE_HALF_LIFE: Record<MuscleSize, number> = { small: 13, medium: 17, large: 21 };
/** Umbrales de fatiga en «series duras equivalentes». */
export const FATIGUE_HIGH = 6;
export const FATIGUE_MODERATE = 3.5;
/** Por debajo de esta carga el músculo se considera listo para volver a entrenarlo fuerte. */
export const FATIGUE_READY = 2;
/** Carga mínima de una sesión para tenerla en cuenta como «la que lo cargó». */
export const MIN_FATIGUE_SETS = 1;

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
  /** Fatiga actual en series duras equivalentes. */
  fatigue: number;
  /** Carga que dejó la última sesión (series ponderadas por papel y esfuerzo). */
  lastSessionSets: number;
  /** Si en esa sesión fue músculo principal. */
  primary: boolean;
  lastSession: { workoutId: string; date: DateKey; exercises: LoadedBy[] };
}

export function setEffortFactor(s: Pick<ExerciseSet, 'type' | 'rir'>): number {
  if (s.type === 'failure') return 1.2;
  const drop = s.type === 'drop' ? 0.7 : 1;
  if (s.rir === null) return 0.9 * drop;
  if (s.rir <= 1) return 1.15 * drop;
  if (s.rir <= 3) return 1 * drop;
  if (s.rir <= 4) return 0.75 * drop;
  return 0.5 * drop;
}

function energyFactor(energy: number | null | undefined): number {
  if (energy === 1) return 1.2;
  if (energy === 2) return 1.1;
  return 1;
}

export function fatigueLevel(f: number): FatigueLevel {
  if (f >= FATIGUE_HIGH) return 'high';
  if (f >= FATIGUE_MODERATE) return 'moderate';
  if (f >= FATIGUE_READY) return 'light';
  return 'ready';
}

const LEVEL_STATE: Record<FatigueLevel, RecoveryState> = { high: 'recent', moderate: 'recovering', light: 'recovering', ready: 'likely_ready' };

interface Stimulus {
  end: number;
  load: number;
  halfLife: number;
  workoutId: string;
  date: DateKey;
  primary: boolean;
  exercises: Map<string, LoadedBy>;
}

const fatigueAt = (stimuli: readonly Stimulus[], t: number) => stimuli.reduce((sum, s) => (s.end <= t ? sum + s.load * 2 ** (-(t - s.end) / 3_600_000 / s.halfLife) : sum), 0);

export function recoveryEstimates(data: AnalyticsInput, effort: EffortSettings, multiplier: number, today: DateKey, now: Date, days = 6): RecoveryEstimate[] {
  const scoped = inRange(data, { from: addDaysKey(today, -days), to: today });
  const weById = new Map(scoped.exercises.map((e) => [e.id, e]));
  const workoutById = new Map(scoped.workouts.map((w) => [w.id, w]));
  const stimuli = new Map<MuscleId, Map<string, Stimulus>>();

  for (const s of scoped.sets) {
    const we = weById.get(s.workoutExerciseId);
    const w = workoutById.get(s.workoutId);
    if (!we || !w || w.status !== 'completed' || we.snapshot.type === 'cardio') continue;
    const kind = classifySet(s, effort);
    if (kind === null || kind === 'warmup') continue;
    const factor = setEffortFactor(s);
    const roles: [MuscleId, number, boolean][] = [
      ...we.snapshot.primaryMuscles.map((m): [MuscleId, number, boolean] => [m, 1, true]),
      ...we.snapshot.secondaryMuscles.map((m): [MuscleId, number, boolean] => [m, effort.secondaryWeight, false]),
    ];
    for (const [m, weight, primary] of roles) {
      if (weight <= 0) continue;
      const byWorkout = stimuli.get(m) ?? new Map<string, Stimulus>();
      const st = byWorkout.get(w.id) ?? {
        end: Date.parse(w.endedAt ?? w.startedAt),
        load: 0,
        halfLife: FATIGUE_HALF_LIFE[MUSCLE_SIZE[m]] * energyFactor(w.feedback?.energy) * multiplier,
        workoutId: w.id,
        date: w.date,
        primary: false,
        exercises: new Map<string, LoadedBy>(),
      };
      st.load += weight * factor;
      st.primary ||= primary;
      const ex = st.exercises.get(we.id) ?? { exerciseId: we.exerciseId, name: we.snapshot.nameEs, sets: 0, primary };
      ex.sets += 1;
      st.exercises.set(we.id, ex);
      byWorkout.set(w.id, st);
      stimuli.set(m, byWorkout);
    }
  }

  const t = now.getTime();
  const out: RecoveryEstimate[] = [];
  for (const [muscle, byWorkout] of stimuli) {
    const list = [...byWorkout.values()].sort((a, b) => a.end - b.end);
    const last = [...list].reverse().find((s) => s.load >= MIN_FATIGUE_SETS && s.end <= t);
    if (!last) continue;
    const fatigue = fatigueAt(list, t);
    let hoursLeft = 0;
    if (fatigue >= FATIGUE_READY) {
      hoursLeft = 240;
      for (let h = 0.5; h <= 240; h += 0.5) {
        if (fatigueAt(list, t + h * 3_600_000) < FATIGUE_READY) {
          hoursLeft = h;
          break;
        }
      }
    }
    const hoursSince = Math.max(0, Math.round(hoursBetween(new Date(last.end).toISOString(), now)));
    const level = fatigueLevel(fatigue);
    out.push({
      muscle,
      hoursSince,
      hoursLeft: Math.round(hoursLeft),
      windowHours: Math.max(1, Math.round(hoursSince + hoursLeft)),
      state: LEVEL_STATE[level],
      level,
      fatigue: Math.round(fatigue * 10) / 10,
      lastSessionSets: Math.round(last.load * 10) / 10,
      primary: last.primary,
      lastSession: { workoutId: last.workoutId, date: last.date, exercises: [...last.exercises.values()].sort((a, b) => Number(b.primary) - Number(a.primary) || b.sets - a.sets) },
    });
  }
  return out.sort((a, b) => b.fatigue - a.fatigue);
}
