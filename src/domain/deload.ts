import { exerciseProgress, type AnalyticsInput } from './analytics';
import { addDaysKey, daysBetween, weekStartOf, weekdayOf } from './dates';
import type { DateKey, IsoInstant, PlannedExercise } from './types';

/**
 * Semana de descarga: Atlas la propone solo cuando hay motivos reales y la aplica a una semana
 * concreta, sin tocar tu plan, que vuelve solo al acabar.
 *
 * Cuándo: tras un bloque constante (al menos 4 semanas seguidas cumpliendo tus días) y con una
 * segunda señal de fatiga: energía baja al acabar en varios entrenos recientes, ejercicios
 * estancados, marcas que bajan, o un bloque ya largo (6 semanas). Con 8 semanas seguidas la propone
 * por prevención. Nunca justo después de otra descarga ni si acabas de decir «ahora no».
 *
 * Qué: una semana con unas 4 de cada 10 series menos, el mismo peso (o un poco menos), dejando 3–4
 * repeticiones en reserva y entrenando los mismos días. Es la pauta habitual: baja la fatiga
 * acumulada sin perder lo ganado.
 */

/** Semanas seguidas que hacen falta para hablar de bloque. */
export const DELOAD_MIN_BLOCK = 4;
/** Bloque que ya cuenta como señal por sí mismo. */
const LONG_BLOCK = 6;
/** Bloque tras el que se propone por prevención aunque no haya otras señales. */
const PREVENTIVE_BLOCK = 8;
/** Días sin volver a proponer tras una descarga o un «ahora no». */
const COOLDOWN_AFTER_DELOAD = 42;
const COOLDOWN_AFTER_DECLINE = 21;
/** Fracción de series que se mantienen. */
export const DELOAD_SET_FACTOR = 0.6;

export interface DeloadRecord {
  id: string;
  from: DateKey;
  to: DateKey;
  status: 'active' | 'declined' | 'cancelled';
  decidedAt: IsoInstant;
}

export interface DeloadReason {
  key: 'block' | 'energy' | 'stall' | 'drop';
  /** Para una píldora: «6 semanas seguidas». */
  label: string;
  /** La prueba, en una frase. */
  detail: string;
}

export interface DeloadProposal {
  from: DateKey;
  to: DateKey;
  preventive: boolean;
  reasons: DeloadReason[];
}

export interface DeloadInput {
  today: DateKey;
  data: AnalyticsInput;
  /** Días por semana que el usuario se propone (base de la constancia). */
  weeklyTarget: number;
  history: readonly DeloadRecord[];
  /** Ejercicios estancados según el coach (observaciones `stall-*`). */
  stalledExercises: number;
}

/** La descarga en curso (si la hay) el día dado. */
export function activeDeload(history: readonly DeloadRecord[] | undefined, today: DateKey): DeloadRecord | null {
  return history?.find((d) => d.status === 'active' && d.from <= today && today <= d.to) ?? history?.find((d) => d.status === 'active' && d.from > today) ?? null;
}

export function isDeloadDay(history: readonly DeloadRecord[] | undefined, date: DateKey): boolean {
  return !!history?.some((d) => d.status === 'active' && d.from <= date && date <= d.to);
}

/** Semana que se propone: esta si es lunes o martes (desde hoy), si no la siguiente entera. */
export function deloadWindow(today: DateKey): { from: DateKey; to: DateKey } {
  const monday = weekStartOf(today);
  if (weekdayOf(today) <= 1) return { from: today, to: addDaysKey(monday, 6) };
  const next = addDaysKey(monday, 7);
  return { from: next, to: addDaysKey(next, 6) };
}

/** Semanas completas seguidas (hacia atrás desde la pasada) en las que entrenaste lo previsto. */
export function consistentWeeks(data: AnalyticsInput, today: DateKey, weeklyTarget: number): number {
  const need = Math.max(2, weeklyTarget - 1);
  const days = new Set(data.workouts.filter((w) => w.status === 'completed').map((w) => w.date));
  let weeks = 0;
  for (let start = addDaysKey(weekStartOf(today), -7); weeks < 52; start = addDaysKey(start, -7)) {
    let n = 0;
    for (let i = 0; i < 7; i++) if (days.has(addDaysKey(start, i))) n++;
    if (n < need) break;
    weeks++;
  }
  return weeks;
}

/** Ejercicios cuya mejor marca reciente ha bajado al menos un 5 % frente a sus sesiones anteriores. */
function droppingExercises(data: AnalyticsInput, today: DateKey): number {
  const ids = new Set(data.exercises.filter((e) => e.snapshot.type === 'weight_reps').map((e) => e.exerciseId));
  let n = 0;
  for (const id of ids) {
    const pts = exerciseProgress(id, data).filter((p) => p.bestE1rm !== null && daysBetween(p.date, today) <= 42);
    const last = pts[pts.length - 1];
    if (pts.length < 4 || !last || daysBetween(last.date, today) > 14) continue;
    const before = Math.max(...pts.slice(-4, -1).map((p) => p.bestE1rm!));
    if (last.bestE1rm! < before * 0.95) n++;
  }
  return n;
}

/** ¿Toca proponer una descarga? Devuelve la propuesta con sus motivos, o nada. */
export function deloadProposal({ today, data, weeklyTarget, history, stalledExercises }: DeloadInput): DeloadProposal | null {
  if (history.some((d) => d.status === 'active' && d.to >= today)) return null;
  if (history.some((d) => d.status !== 'declined' && daysBetween(d.to, today) < COOLDOWN_AFTER_DELOAD)) return null;
  if (history.some((d) => d.status === 'declined' && daysBetween(d.decidedAt.slice(0, 10), today) < COOLDOWN_AFTER_DECLINE)) return null;

  const block = consistentWeeks(data, today, weeklyTarget);
  if (block < DELOAD_MIN_BLOCK) return null;

  const reasons: DeloadReason[] = [];
  if (block >= LONG_BLOCK) reasons.push({ key: 'block', label: `${block} semanas seguidas`, detail: `Llevas ${block} semanas seguidas entrenando lo previsto sin aflojar.` });

  const recent = data.workouts
    .filter((w) => w.status === 'completed' && w.feedback?.energy && daysBetween(w.date, today) <= 21)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);
  const low = recent.filter((w) => (w.feedback!.energy ?? 5) <= 2).length;
  if (recent.length >= 3 && low >= 2) reasons.push({ key: 'energy', label: `Energía baja ${low} de ${recent.length}`, detail: `Acabaste con poca energía en ${low} de tus últimos ${recent.length} entrenos.` });

  if (stalledExercises >= 2) reasons.push({ key: 'stall', label: `${stalledExercises} ejercicios estancados`, detail: `${stalledExercises} ejercicios llevan varias sesiones sin mejorar ni en peso ni en repeticiones.` });

  const drops = droppingExercises(data, today);
  if (drops >= 2) reasons.push({ key: 'drop', label: `${drops} ejercicios a la baja`, detail: `En ${drops} ejercicios tu mejor marca reciente ha bajado más de un 5 %.` });

  const preventive = block >= PREVENTIVE_BLOCK && reasons.length < 2;
  if (reasons.length < 2 && !preventive) return null;
  if (preventive && !reasons.some((r) => r.key === 'block')) reasons.unshift({ key: 'block', label: `${block} semanas seguidas`, detail: `Llevas ${block} semanas seguidas entrenando lo previsto sin aflojar.` });
  return { ...deloadWindow(today), preventive, reasons };
}

/** Las sesiones de la descarga: menos series (y algo menos de cardio), mismos ejercicios y días. */
export function deloadExercises(exercises: readonly PlannedExercise[]): PlannedExercise[] {
  return exercises.map((e) => (e.durationMin && !e.repsMax ? { ...e, durationMin: Math.max(5, Math.round(e.durationMin * 0.7)) } : { ...e, sets: Math.max(1, Math.round(e.sets * DELOAD_SET_FACTOR)) }));
}

export function deloadMinutes(estimatedMin: number): number {
  return Math.max(10, Math.round((estimatedMin * 0.65) / 5) * 5);
}
