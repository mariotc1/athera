import { MUSCLE_GROUP, MUSCULAR_GROUPS, UPPER_BODY_GROUPS } from '../muscles';
import { estimateSessionMinutes, plannedSetsByGroup } from '../planning';
import type { Exercise, ExperienceLevel, MovementPattern, PlannedExercise, PlanningProfile, SessionKind, SplitType, TrainingGroup, TrainingObjective, Weekday } from '../types';
import { t } from '@/i18n/es';
import {
  BLUEPRINTS,
  blueprintForGroups,
  MAX_SETS_PER_EXERCISE,
  MAX_SETS_PER_GROUP_PER_SESSION,
  maxExercisesPerSession,
  prescribe,
  SLOTS,
  slotsForGroup,
  weeklySetTarget,
  type ExerciseRole,
  type SessionBlueprint,
  type SlotId,
} from './programming';

/**
 * Motor de planificación semanal de Atlas (determinista, sin IA externa).
 *
 * 1. Candidatos: estructuras compatibles con los días (cuerpo completo, torso / pierna,
 *    empuje / tirón / pierna, rutina dividida) asignadas a combinaciones de días espaciadas.
 * 2. Cada sesión se construye por huecos de movimiento (`programming.ts`): un press horizontal,
 *    un tirón vertical, una bisagra… con series, repeticiones y descanso según el objetivo y el
 *    papel del ejercicio, y un máximo de ejercicios según el tiempo y el nivel.
 * 3. El volumen semanal de cada músculo se lleva a su rango orientativo sumando o quitando series.
 * 4. El cardio se coloca en días libres o como bloque final reservando su tiempo de antemano.
 * 5. Cada candidato se puntúa (frecuencia, recuperación, volumen, reparto, adecuación al objetivo
 *    y al nivel) y se elige el mejor. Atlas explica la elección con su voz.
 */

export interface ProposedSession {
  weekday: Weekday;
  name: string;
  kind: SessionKind;
  groups: TrainingGroup[];
  exercises: PlannedExercise[];
  estimatedMin: number;
}

export interface ScoreItem {
  label: string;
  points: number;
}

export interface PlanProposal {
  splitType: SplitType;
  name: string;
  sessions: ProposedSession[];
  score: number;
  breakdown: ScoreItem[];
  explanation: string[];
  warnings: string[];
  variant: number;
}

interface SplitBlueprint {
  type: SplitType;
  sessions: SessionBlueprint[];
}

const B = BLUEPRINTS;

/** Estructuras candidatas por número de días de fuerza. */
function splitsFor(days: number): SplitBlueprint[] {
  const out: SplitBlueprint[] = [];
  if (days <= 1) out.push({ type: 'full_body', sessions: [{ ...B.fullA, name: 'Cuerpo completo' }] });
  if (days === 2) {
    out.push({ type: 'full_body', sessions: [B.fullA, B.fullB] });
    out.push({ type: 'upper_lower', sessions: [{ ...B.upperA, name: 'Torso' }, { ...B.lowerA, name: 'Pierna' }] });
  }
  if (days === 3) {
    out.push({ type: 'full_body', sessions: [B.fullA, B.fullB, B.fullC] });
    out.push({ type: 'push_pull_legs', sessions: [B.push, B.pull, B.legs] });
    out.push({ type: 'upper_lower', sessions: [{ ...B.upperA, name: 'Torso' }, { ...B.lowerA, name: 'Pierna' }, { ...B.fullB, name: 'Cuerpo completo' }] });
  }
  if (days === 4) {
    out.push({ type: 'upper_lower', sessions: [B.upperA, B.lowerA, B.upperB, B.lowerB] });
    out.push({ type: 'full_body', sessions: [B.fullA, B.fullB, B.fullC, { ...B.fullA, name: 'Cuerpo completo D' }] });
    out.push({ type: 'push_pull_legs', sessions: [B.push, B.pull, B.legs, { ...B.upperB, name: 'Torso' }] });
  }
  if (days === 5) {
    out.push({ type: 'push_pull_legs', sessions: [B.push, B.pull, B.legs, B.upperA, B.lowerB] });
    out.push({ type: 'upper_lower', sessions: [B.upperA, B.lowerA, { ...B.fullB, name: 'Cuerpo completo' }, B.upperB, B.lowerB] });
    out.push({ type: 'bro_split', sessions: [B.chestDay, B.backDay, B.legsDay, B.armsDay, B.posteriorDay] });
  }
  if (days >= 6) {
    out.push({ type: 'push_pull_legs', sessions: [B.push, B.pull, B.legs, { ...B.push, name: 'Empuje B' }, { ...B.pull, name: 'Tirón B' }, { ...B.lowerB, name: 'Pierna B' }] });
    out.push({ type: 'upper_lower', sessions: [B.upperA, B.lowerA, B.upperB, B.lowerB, { ...B.upperA, name: 'Torso C' }, { ...B.lowerA, name: 'Pierna C' }] });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Elección de ejercicios
// ---------------------------------------------------------------------------------------------

const DIFFICULTY_RANK = { beginner: 0, intermediate: 1, advanced: 2 } as const;
const ROLE_RANK: Record<ExerciseRole, number> = { main: 0, secondary: 1, isolation: 2 };

interface BuildContext {
  library: readonly Exercise[];
  libMap: ReadonlyMap<string, Exercise>;
  profile: PlanningProfile;
  goal: TrainingObjective;
  variant: number;
  /** Ejercicios ya usados en la semana: se busca variedad entre sesiones. */
  usedInWeek: Map<string, number>;
  /** Básico elegido para cada hueco principal: en fuerza se repite para practicarlo. */
  mainLifts: Map<SlotId, string>;
}

export function goalOf(profile: PlanningProfile): TrainingObjective {
  return profile.objectives[0] ?? 'hypertrophy';
}

function allowed(e: Exercise, profile: PlanningProfile): boolean {
  if (e.archived || e.type === 'cardio' || e.category === 'mobility') return false;
  if (profile.dislikedExerciseIds.includes(e.id)) return false;
  if (profile.avoidPatterns.includes(e.movementPattern)) return false;
  if (profile.equipment.length && !e.equipment.some((eq) => profile.equipment.includes(eq))) return false;
  // Un principiante no recibe ejercicios avanzados; los demás, hasta un nivel por encima.
  const level = DIFFICULTY_RANK[profile.experience];
  return DIFFICULTY_RANK[e.difficulty] <= level + (profile.experience === 'beginner' ? 0 : 1);
}

/**
 * Material preferido según el papel y el perfil: los básicos de fuerza con barra para quien ya
 * entrena; máquinas y mancuernas (más estables y fáciles de aprender) para quien empieza o
 * busca salud, resistencia o perder grasa.
 */
function equipmentFit(e: Exercise, role: ExerciseRole, goal: TrainingObjective, experience: ExperienceLevel): number {
  const stable = e.equipment.some((x) => x === 'machine' || x === 'cable' || x === 'dumbbell');
  if (experience === 'beginner') return stable ? 2 : 0;
  if (role === 'main' && (goal === 'strength' || goal === 'performance' || goal === 'hypertrophy')) return e.equipment.includes('barbell') ? 2 : e.type === 'bodyweight_reps' && e.difficulty !== 'beginner' ? 1 : 0;
  if (goal === 'fat_loss' || goal === 'health' || goal === 'endurance') return stable ? 1 : 0;
  return 0;
}

/** Sustitutos pensados para casa: en un gimnasio, mejor la versión con máquina, polea o pesas. */
const HOME_SUBSTITUTES = new Set(['pike-push-up', 'inverted-row', 'bodyweight-squat', 'bench-dip']);

function environmentFit(e: Exercise, profile: PlanningProfile): number {
  const gym = profile.equipment.length === 0 || profile.equipment.some((x) => x === 'machine' || x === 'cable' || x === 'barbell');
  if (!gym) return 0;
  if (e.equipment.every((x) => x === 'band')) return -3;
  return HOME_SUBSTITUTES.has(e.id) ? -2 : 0;
}

function candidatesForSlot(slot: SlotId, role: ExerciseRole, ctx: BuildContext): Exercise[] {
  const def = SLOTS[slot];
  const { profile, goal } = ctx;
  const level = DIFFICULTY_RANK[profile.experience];
  const eligible = ctx.library.filter((e) => allowed(e, profile) && def.matches(e));
  // En un gimnasio, los sustitutos de casa (bandas, remo invertido…) solo si no hay otra opción.
  const proper = eligible.filter((e) => environmentFit(e, profile) === 0);
  return (proper.length ? proper : eligible)
    .sort((a, b) => {
      const pref = Number(profile.preferredExerciseIds.includes(b.id)) - Number(profile.preferredExerciseIds.includes(a.id));
      if (pref) return pref;
      const slotPref = (def.prefer?.(b) ?? 0) + environmentFit(b, profile) - (def.prefer?.(a) ?? 0) - environmentFit(a, profile);
      if (slotPref) return slotPref;
      const eq = equipmentFit(b, role, goal, profile.experience) - equipmentFit(a, role, goal, profile.experience);
      if (eq) return eq;
      // Mejor un ejercicio de tu nivel; si no, uno más sencillo antes que uno más difícil.
      const gap = (e: Exercise) => {
        const d = DIFFICULTY_RANK[e.difficulty] - level;
        return d > 0 ? d * 2 : -d;
      };
      const fit = gap(a) - gap(b);
      if (fit) return fit;
      return a.id.localeCompare(b.id);
    });
}

/** Elige el ejercicio de un hueco (o de sus alternativas), sin repetir en la sesión. */
function pickForSlot(slot: SlotId, role: ExerciseRole, ctx: BuildContext, taken: ReadonlySet<string>, depth = 0): { exercise: Exercise; slot: SlotId } | null {
  const strengthFocus = ctx.goal === 'strength' || ctx.goal === 'performance';
  const reuse = role === 'main' && strengthFocus ? ctx.mainLifts.get(slot) : undefined;
  if (reuse && !taken.has(reuse) && ctx.libMap.get(reuse)) return { exercise: ctx.libMap.get(reuse)!, slot };
  const pool = candidatesForSlot(slot, role, ctx);
  if (pool.length) {
    // La variante («Otra propuesta») rota el punto de partida. Entre sesiones se busca variedad,
    // pero solo entre las mejores opciones: antes repetir un buen ejercicio que meter uno peor.
    const rotated = pool.map((_, i) => pool[(i + ctx.variant) % pool.length]!);
    const free = rotated.filter((e) => !taken.has(e.id));
    const pick = free.slice(0, 3).find((e) => !ctx.usedInWeek.has(e.id)) ?? free[0];
    if (pick) return { exercise: pick, slot };
  }
  if (depth > 1) return null;
  for (const alt of SLOTS[slot].fallback ?? []) {
    const r = pickForSlot(alt, role, ctx, taken, depth + 1);
    if (r) return r;
  }
  return null;
}

interface Built {
  exercises: PlannedExercise[];
  /** Hueco y papel de cada ejercicio, para equilibrar el volumen después. */
  meta: Map<string, { slot: SlotId; role: ExerciseRole; group: TrainingGroup }>;
}

/**
 * Construye una sesión hueco a hueco hasta el tiempo disponible y el máximo de ejercicios. Los
 * grupos prioritarios reciben una serie más (salvo principiantes) y van antes dentro de su nivel.
 */
function buildSession(bp: SessionBlueprint, minutes: number, ctx: BuildContext, keyPrefix: string): Built {
  const { profile, goal, libMap } = ctx;
  const included = new Set(profile.includedGroups);
  const cap = maxExercisesPerSession(minutes, profile.experience);
  const budget = Math.max(20, minutes - 3);
  const chosen: { pe: PlannedExercise; role: ExerciseRole; slot: SlotId; group: TrainingGroup; index: number }[] = [];
  const taken = new Set<string>();
  const setsByGroup = new Map<TrainingGroup, number>();
  const ordered = [...bp.slots.filter((x) => !x.optional), ...bp.slots.filter((x) => x.optional)];

  ordered.forEach((entry, index) => {
    if (chosen.length >= cap) return;
    const def = SLOTS[entry.slot];
    if (!included.has(def.group) && def.group !== 'core') return;
    if (def.group === 'core' && profile.dedicatedCore) return;
    const role = entry.role ?? def.role;
    const picked = pickForSlot(entry.slot, role, ctx, taken);
    if (!picked) return;
    const { exercise, slot } = picked;
    const finalRole = slot === entry.slot ? role : (entry.role ?? SLOTS[slot].role);
    const group = SLOTS[slot].group;
    const dose = prescribe(exercise, finalRole, goal, profile.experience);
    const priority = profile.priorityGroups.includes(group);
    const sets = Math.min(MAX_SETS_PER_EXERCISE, dose.sets + (priority && profile.experience !== 'beginner' ? 1 : 0));
    const already = setsByGroup.get(group) ?? 0;
    const room = MAX_SETS_PER_GROUP_PER_SESSION - already;
    if (room < 2) return;
    const pe: PlannedExercise = { key: `${keyPrefix}${index}`, exerciseId: exercise.id, sets: Math.min(sets, room), repsMin: dose.repsMin, repsMax: dose.repsMax, restSec: dose.restSec };
    if (exercise.type === 'duration') pe.durationMin = goal === 'endurance' ? 1 : 0.75;
    // Si no cabe, primero con menos series (nunca menos de 2); si aun así no cabe, se queda fuera.
    const fits = () => estimateSessionMinutes([...chosen.map((c) => c.pe), pe], libMap) <= budget;
    while (!fits() && pe.sets > 2) pe.sets -= 1;
    if (!fits() && chosen.length >= 1) return;
    chosen.push({ pe, role: finalRole, slot, group, index });
    taken.add(exercise.id);
    setsByGroup.set(group, already + pe.sets);
    if (finalRole === 'main' && !ctx.mainLifts.has(slot)) ctx.mainLifts.set(slot, exercise.id);
  });

  // Orden de ejecución: básicos, accesorios y aislamientos; dentro de cada nivel, prioridades primero.
  chosen.sort((a, b) => ROLE_RANK[a.role] - ROLE_RANK[b.role] || Number(profile.priorityGroups.includes(b.group)) - Number(profile.priorityGroups.includes(a.group)) || a.index - b.index);
  for (const c of chosen) ctx.usedInWeek.set(c.pe.exerciseId, (ctx.usedInWeek.get(c.pe.exerciseId) ?? 0) + 1);
  return { exercises: chosen.map((c) => c.pe), meta: new Map(chosen.map((c) => [c.pe.key, { slot: c.slot, role: c.role, group: c.group }])) };
}

/** Grupos que trabaja una sesión, a partir de sus ejercicios, en el orden del tipo de sesión. */
function sessionGroups(exercises: readonly PlannedExercise[], bp: SessionBlueprint, libMap: ReadonlyMap<string, Exercise>): TrainingGroup[] {
  const set = new Set<TrainingGroup>();
  for (const pe of exercises) for (const m of libMap.get(pe.exerciseId)?.primaryMuscles ?? []) set.add(MUSCLE_GROUP[m]);
  const order = [...bp.groups, ...MUSCULAR_GROUPS];
  return [...set].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

/**
 * Propuesta de ejercicios para una sesión creada a mano («¿No sabes cuáles? Te propongo unos»):
 * los mismos huecos, prescripción y límites que usa el asistente.
 */
export function suggestSessionExercises(groups: readonly TrainingGroup[], minutes: number, library: readonly Exercise[], profile: PlanningProfile): PlannedExercise[] {
  const muscular = groups.filter((g) => MUSCULAR_GROUPS.includes(g));
  if (!muscular.length) return [];
  const ctx: BuildContext = {
    library,
    libMap: new Map(library.map((e) => [e.id, e])),
    profile: { ...profile, includedGroups: [...new Set([...profile.includedGroups, ...muscular])], dedicatedCore: false },
    goal: goalOf(profile),
    variant: 0,
    usedInWeek: new Map(),
    mainLifts: new Map(),
  };
  // Si los grupos son los de una sesión tipo (empuje, pierna, torso…), se usa esa sesión: así un
  // «Empuje» nunca recibe trabajo de deltoide posterior.
  const key = [...muscular].sort().join();
  const known = Object.values(BLUEPRINTS).find((bp) => [...bp.groups].filter((g) => g !== 'core').sort().join() === key);
  return buildSession(known ?? blueprintForGroups(muscular), minutes, ctx, 's').exercises;
}

// ---------------------------------------------------------------------------------------------
// Volumen semanal
// ---------------------------------------------------------------------------------------------

interface Draft extends ProposedSession {
  meta: Built['meta'];
  budget: number;
}

/** Grupos grandes en los que el trabajo indirecto (como secundario) cuenta medio. */
const INDIRECT_COUNTS: ReadonlySet<TrainingGroup> = new Set(['chest', 'back', 'quads', 'hamstrings', 'glutes']);

/**
 * Series semanales por grupo, contadas como lo haría un entrenador:
 * - el músculo principal cuenta 1 serie; como secundario, 0,5, pero solo en los grupos grandes
 *   (los presses no «entrenan» los hombros y los brazos lo bastante como para contarlos ahí:
 *   por eso sus objetivos ya son más bajos);
 * - la zona lumbar cuenta como medio trabajo de espalda (un peso muerto no es un remo) y el
 *   trapecio como secundario no cuenta (unas elevaciones laterales no entrenan la espalda);
 * - en sentadillas y prensas el glúteo cuenta medio: el cuádriceps es el que manda.
 */
export function weeklyGroupSets(sessions: readonly Pick<ProposedSession, 'exercises'>[], libMap: ReadonlyMap<string, Exercise>): Map<TrainingGroup, number> {
  const total = new Map<TrainingGroup, number>();
  for (const s of sessions) {
    for (const pe of s.exercises) {
      const ex = libMap.get(pe.exerciseId);
      if (!ex || ex.type === 'cardio' || ex.category === 'mobility') continue;
      const w = new Map<TrainingGroup, number>();
      for (const m of ex.secondaryMuscles) {
        const g = MUSCLE_GROUP[m];
        if (INDIRECT_COUNTS.has(g) && m !== 'lower_back' && m !== 'traps') w.set(g, Math.max(w.get(g) ?? 0, 0.5));
      }
      for (const m of ex.primaryMuscles) {
        const g = MUSCLE_GROUP[m];
        // En sentadillas y prensas manda el cuádriceps: el glúteo trabaja, pero cuenta medio.
        const half = m === 'lower_back' || (g === 'glutes' && ex.movementPattern === 'squat');
        w.set(g, Math.max(w.get(g) ?? 0, half ? 0.5 : 1));
      }
      for (const [g, v] of w) total.set(g, (total.get(g) ?? 0) + pe.sets * v);
    }
  }
  return total;
}

function weeklySets(sessions: readonly Draft[], libMap: ReadonlyMap<string, Exercise>): Map<TrainingGroup, number> {
  return weeklyGroupSets(sessions, libMap);
}

/** Series máximas al subir volumen: los básicos aguantan más series que los accesorios. */
const SETS_CAP: Record<ExerciseRole, number> = { main: MAX_SETS_PER_EXERCISE, secondary: 4, isolation: 4 };
/** Series mínimas al recortar: nunca se deja un básico en dos series. */
const SETS_FLOOR: Record<ExerciseRole, number> = { main: 3, secondary: 3, isolation: 2 };

/**
 * Lleva cada grupo a su rango semanal: suma series donde falta (repartiéndolas, solo si cabe en
 * el tiempo) y quita series de aislamientos y accesorios donde sobra.
 */
function balanceVolume(sessions: Draft[], ctx: BuildContext): void {
  const { profile, goal, libMap } = ctx;
  const groups = profile.includedGroups.filter((g) => MUSCULAR_GROUPS.includes(g) && g !== 'forearms' && !(g === 'core' && !profile.dedicatedCore));
  const target = (g: TrainingGroup) => weeklySetTarget(g, profile.experience, goal, profile.priorityGroups.includes(g));
  const sessionGroupSets = (s: Draft, g: TrainingGroup) => s.exercises.reduce((n, pe) => n + (s.meta.get(pe.key)?.group === g ? pe.sets : 0), 0);
  const entries = () => sessions.flatMap((s) => s.exercises.map((pe) => ({ s, pe, meta: s.meta.get(pe.key)! })).filter((x) => x.meta));

  const stuck = new Set<TrainingGroup>();
  for (let guard = 0; guard < 80; guard++) {
    const totals = weeklySets(sessions, libMap);
    const short = groups.filter((g) => !stuck.has(g)).map((g) => ({ g, gap: target(g)[0] - (totals.get(g) ?? 0) })).filter((x) => x.gap > 0).sort((a, b) => b.gap - a.gap)[0];
    if (!short) break;
    const best = entries()
      .filter((x) => x.meta.group === short.g && x.pe.sets < SETS_CAP[x.meta.role] && sessionGroupSets(x.s, short.g) < MAX_SETS_PER_GROUP_PER_SESSION)
      .filter((x) => estimateSessionMinutes(x.s.exercises.map((pe) => (pe === x.pe ? { ...pe, sets: pe.sets + 1 } : pe)), libMap) <= x.s.budget)
      // Repartir: primero el ejercicio con menos series; a igualdad, el más importante.
      .sort((a, b) => a.pe.sets - b.pe.sets || ROLE_RANK[a.meta.role] - ROLE_RANK[b.meta.role])[0];
    if (best) best.pe.sets += 1;
    else if (!addExerciseFor(short.g, sessions, ctx)) stuck.add(short.g);
  }

  const done = new Set<TrainingGroup>();
  for (let guard = 0; guard < 120; guard++) {
    const totals = weeklySets(sessions, libMap);
    const over = groups.find((g) => !done.has(g) && (totals.get(g) ?? 0) > target(g)[1]);
    if (!over) break;
    const reducible = (floor: Record<ExerciseRole, number>) =>
      entries()
        .filter((x) => x.meta.group === over && x.pe.sets > floor[x.meta.role])
        .sort((a, b) => ROLE_RANK[b.meta.role] - ROLE_RANK[a.meta.role] || b.pe.sets - a.pe.sets)[0];
    // Primero series de aislamientos y accesorios; después, quitar un ejercicio sobrante; como
    // último recurso, dejar algún accesorio en dos series.
    const best = reducible(SETS_FLOOR);
    if (best) best.pe.sets -= 1;
    else if (dropExerciseFor(over, sessions, ctx)) continue;
    else {
      const last = reducible({ main: 3, secondary: 2, isolation: 2 });
      if (last) last.pe.sets -= 1;
      else done.add(over);
    }
  }
}

/**
 * Falta volumen y no caben más series en los ejercicios que hay: añade un ejercicio de ese grupo
 * en la sesión donde ya se trabaja (o la primera con hueco), si cabe en el tiempo y en el máximo
 * de ejercicios.
 */
function addExerciseFor(group: TrainingGroup, sessions: Draft[], ctx: BuildContext): boolean {
  const { profile, goal, libMap } = ctx;
  const ordered = [...sessions].filter((s) => s.kind === 'strength').sort((a, b) => Number(b.groups.includes(group)) - Number(a.groups.includes(group)));
  for (const s of ordered) {
    if (s.exercises.length >= maxExercisesPerSession(s.budget + 3, profile.experience)) continue;
    const taken = new Set(s.exercises.map((pe) => pe.exerciseId));
    for (const slot of slotsForGroup(group)) {
      const role: ExerciseRole = SLOTS[slot].role === 'main' ? 'secondary' : SLOTS[slot].role;
      const picked = pickForSlot(slot, role, ctx, taken);
      if (!picked || SLOTS[picked.slot].group !== group) continue;
      const dose = prescribe(picked.exercise, role, goal, profile.experience);
      const pe: PlannedExercise = { key: `${s.weekday}-x${s.exercises.length}`, exerciseId: picked.exercise.id, sets: dose.sets, repsMin: dose.repsMin, repsMax: dose.repsMax, restSec: dose.restSec };
      if (estimateSessionMinutes([...s.exercises, pe], libMap) > s.budget) return false;
      // Los aislamientos van al final; un accesorio, antes de ellos.
      const firstIso = s.exercises.findIndex((x) => s.meta.get(x.key)?.role === 'isolation');
      const at = role === 'isolation' || firstIso === -1 ? s.exercises.length : firstIso;
      s.exercises = [...s.exercises.slice(0, at), pe, ...s.exercises.slice(at)];
      s.meta.set(pe.key, { slot: picked.slot, role, group });
      if (!s.groups.includes(group)) s.groups = [...s.groups, group];
      ctx.usedInWeek.set(pe.exerciseId, (ctx.usedInWeek.get(pe.exerciseId) ?? 0) + 1);
      return true;
    }
  }
  return false;
}

/** Sobra volumen y no se pueden quitar más series: quita el accesorio o aislamiento menos importante. */
function groupCount(s: Draft, group: TrainingGroup): number {
  return s.exercises.filter((pe) => s.meta.get(pe.key)?.group === group).length;
}

function dropExerciseFor(group: TrainingGroup, sessions: Draft[], ctx: BuildContext): boolean {
  void ctx;
  const options = sessions
    .flatMap((s) => s.exercises.map((pe, i) => ({ s, pe, i, meta: s.meta.get(pe.key) })))
    // Nunca el básico del grupo, ni el único ejercicio del grupo en su sesión, ni las cabezas del
    // hombro que no trabaja ningún press (laterales y posteriores), ni dejar una sesión con menos
    // de cuatro ejercicios.
    .filter(
      (x) =>
        x.meta?.group === group &&
        x.meta.role !== 'main' &&
        x.meta.slot !== 'lateral_raise' &&
        x.meta.slot !== 'rear_delt' &&
        x.s.exercises.length > 4 &&
        x.s.exercises.filter((pe) => x.s.meta.get(pe.key)?.group === group).length > 1,
    )
    // Primero de la sesión que más ejercicios tiene de ese grupo (así se reparte el recorte);
    // dentro de ella, el menos importante y el último.
    .sort((a, b) => groupCount(b.s, group) - groupCount(a.s, group) || ROLE_RANK[b.meta!.role] - ROLE_RANK[a.meta!.role] || b.i - a.i);
  const victim = options[0];
  if (!victim) return false;
  victim.s.exercises = victim.s.exercises.filter((pe) => pe !== victim.pe);
  victim.s.meta.delete(victim.pe.key);
  return true;
}

// ---------------------------------------------------------------------------------------------
// Cardio
// ---------------------------------------------------------------------------------------------

/** Minutos de una sesión de cardio y de un bloque final según el objetivo. */
const CARDIO_MINUTES: Record<TrainingObjective, { session: number; finisher: number }> = {
  fat_loss: { session: 35, finisher: 20 },
  endurance: { session: 40, finisher: 20 },
  health: { session: 30, finisher: 15 },
  performance: { session: 30, finisher: 15 },
  hypertrophy: { session: 25, finisher: 15 },
  strength: { session: 25, finisher: 15 },
};

const LOW_IMPACT = new Set(['cycling', 'elliptical', 'walking', 'swimming', 'rowing-machine']);

/**
 * Actividad de cardio: con molestias de rodilla o espalda, de bajo impacto; para quien empieza o
 * busca salud, la más sencilla (caminar, elíptica, bici); con material de casa, lo que se puede
 * hacer sin máquinas.
 */
function cardioExercise(library: readonly Exercise[], profile: PlanningProfile, goal: TrainingObjective, variant: number): Exercise | undefined {
  const lowImpact = profile.avoidPatterns.some((p: MovementPattern) => p === 'squat' || p === 'lunge' || p === 'hinge');
  const gentle = profile.experience === 'beginner' || goal === 'health';
  // Lo más adecuado primero: suave para empezar; continuo y sostenible para perder grasa;
  // más exigente para resistencia.
  const order = gentle ? ['walking', 'elliptical', 'cycling'] : goal === 'endurance' ? ['running', 'treadmill-run', 'cycling', 'rowing-machine'] : ['elliptical', 'cycling', 'treadmill-run', 'rowing-machine', 'running', 'walking'];
  const fit = (e: Exercise) => {
    const i = order.indexOf(e.id);
    return i === -1 ? 0 : order.length - i;
  };
  const pool = library
    .filter((e) => e.type === 'cardio' && !e.archived && !profile.dislikedExerciseIds.includes(e.id))
    .filter((e) => profile.equipment.length === 0 || e.equipment.some((eq) => profile.equipment.includes(eq)))
    .filter((e) => !lowImpact || LOW_IMPACT.has(e.id))
    .sort((a, b) => {
      const pref = Number(profile.preferredExerciseIds.includes(b.id)) - Number(profile.preferredExerciseIds.includes(a.id));
      if (pref) return pref;
      return fit(b) - fit(a) || a.id.localeCompare(b.id);
    });
  return pool[variant % Math.max(1, pool.length)];
}

// ---------------------------------------------------------------------------------------------
// Puntuación
// ---------------------------------------------------------------------------------------------

/** ¿Hay algún ejercicio posible para el grupo con tu material, nivel y molestias? */
function groupAvailable(group: TrainingGroup, ctx: BuildContext): boolean {
  return slotsForGroup(group).some((slot) => candidatesForSlot(slot, SLOTS[slot].role, ctx).length > 0);
}

function scoreCandidate(sessions: Draft[], split: SplitType, strengthDays: number, ctx: BuildContext): { score: number; breakdown: ScoreItem[] } {
  const { profile, goal, libMap } = ctx;
  const breakdown: ScoreItem[] = [];
  const add = (label: string, points: number) => points !== 0 && breakdown.push({ label, points });
  const strength = sessions.filter((s) => s.kind !== 'cardio').sort((a, b) => a.weekday - b.weekday);
  const days = [...new Set(sessions.map((s) => s.weekday))].sort((a, b) => a - b);

  // Frecuencia: dos estímulos por semana por grupo suelen dar más que uno.
  const freq = new Map<TrainingGroup, number>();
  for (const s of strength) for (const [g, v] of plannedSetsByGroup(s.exercises, s.groups, libMap, 0.5)) if (v >= 2) freq.set(g, (freq.get(g) ?? 0) + 1);
  // Solo cuenta lo que se puede entrenar: sin material no hay curl de bíceps posible.
  const included = profile.includedGroups.filter((g) => MUSCULAR_GROUPS.includes(g) && g !== 'forearms' && g !== 'core' && groupAvailable(g, ctx));
  for (const g of included) {
    const f = freq.get(g) ?? 0;
    const priority = profile.priorityGroups.includes(g);
    // Brazos y gemelos ya trabajan en los multiarticulares: que falte su ejercicio directo pesa poco.
    const small = g === 'biceps' || g === 'triceps' || g === 'calves';
    if (f === 0) add(`${t.groups[g]} sin trabajo en la semana`, priority ? -40 : small ? -4 : -20);
    else if (f >= 2) add(`${t.groups[g]} ${f} veces por semana`, priority ? 12 : 5);
    else if (priority) add(`${t.groups[g]} (prioritario) solo 1 vez por semana`, -10);
  }

  // Volumen semanal dentro de su rango.
  const totals = weeklySets(sessions, libMap);
  for (const g of included) {
    const [min, max] = weeklySetTarget(g, profile.experience, goal, profile.priorityGroups.includes(g));
    const v = totals.get(g) ?? 0;
    if (v < min) add(`${t.groups[g]}: pocas series a la semana`, profile.priorityGroups.includes(g) ? -12 : ['biceps', 'triceps', 'calves'].includes(g) ? -2 : -6);
    else if (v > max) add(`${t.groups[g]}: demasiadas series a la semana`, -4);
    else add(`${t.groups[g]}: volumen adecuado`, 2);
  }

  // El mismo grupo exigido dos días seguidos.
  for (let i = 1; i < strength.length; i++) {
    const a = strength[i - 1]!;
    const b = strength[i]!;
    if (b.weekday - a.weekday !== 1) continue;
    const ga = plannedSetsByGroup(a.exercises, a.groups, libMap, 0.5);
    const gb = plannedSetsByGroup(b.exercises, b.groups, libMap, 0.5);
    for (const [g, v] of ga) if (v >= 4 && (gb.get(g) ?? 0) >= 4) add(`${t.groups[g]} exigido dos días seguidos`, ['quads', 'hamstrings', 'glutes', 'back', 'chest'].includes(g) ? -18 : -8);
  }

  // Concentración: cada racha de 3+ días seguidos penaliza más cuanto más larga, pero se nombra
  // una sola vez (con su longitud).
  const runs: number[] = [];
  let run = 1;
  for (let i = 1; i <= days.length; i++) {
    if (i < days.length && days[i]! - days[i - 1]! === 1) run++;
    else {
      if (run >= 3) runs.push(run);
      run = 1;
    }
  }
  if (runs.length) add(`${Math.max(...runs)} días seguidos de entrenamiento`, -6 * runs.reduce((a, r) => a + r - 2, 0));
  const gaps = days.slice(1).map((d, i) => d - days[i]!);
  if (gaps.length && gaps.every((g) => g <= 2)) add('Descansos repartidos a lo largo de la semana', 6);

  // Tiempo: pasarse del disponible es un problema; no llenarlo, no.
  for (const s of sessions) {
    const available = profile.minutesPerDay[s.weekday] ?? 60;
    if (s.estimatedMin > available + 5) add(`${s.name}: ${s.estimatedMin} min para ${available} disponibles`, -15);
  }

  // Equilibrio superior / inferior.
  const upper = UPPER_BODY_GROUPS.reduce((a, g) => a + (totals.get(g) ?? 0), 0);
  const lower = (['quads', 'hamstrings', 'glutes', 'calves'] as TrainingGroup[]).reduce((a, g) => a + (totals.get(g) ?? 0), 0);
  if (included.some((g) => ['quads', 'hamstrings', 'glutes'].includes(g)) && included.some((g) => UPPER_BODY_GROUPS.includes(g)) && upper > 0 && lower > 0) {
    const ratio = upper / lower;
    if (ratio > 3 || ratio < 0.33) add('Reparto muy desigual entre tren superior e inferior', -10);
  }

  // Estructura según nivel y objetivo.
  if (profile.experience === 'beginner' && split === 'full_body' && strengthDays <= 3) add('Cuerpo completo: lo mejor para empezar', 25);
  if (profile.experience === 'beginner' && split === 'upper_lower' && strengthDays === 4) add('Torso / pierna: buen siguiente paso', 10);
  if (split === 'bro_split') add('Cada músculo solo una vez por semana', profile.experience === 'beginner' ? -40 : -25);
  if ((goal === 'strength' || goal === 'performance') && (split === 'full_body' || split === 'upper_lower')) add('Estructura que repite los básicos', 8);

  return { score: breakdown.reduce((a, b) => a + b.points, 100), breakdown };
}

// ---------------------------------------------------------------------------------------------
// Generación
// ---------------------------------------------------------------------------------------------

/** Validación previa del perfil. Devuelve los problemas que impiden generar un plan. */
export function profileProblems(p: PlanningProfile): string[] {
  const problems: string[] = [];
  if (p.availableDays.length === 0) problems.push('Elige al menos un día disponible.');
  if (p.daysPerWeek < 1) problems.push('Indica cuántos días quieres entrenar.');
  if (p.includedGroups.filter((g) => MUSCULAR_GROUPS.includes(g)).length === 0 && !p.includeCardio) problems.push('Elige al menos un grupo muscular o incluye cardio.');
  return problems;
}

/**
 * Nombres en el orden de la semana: si un tipo de sesión se repite, «Torso A», «Torso B»…; si
 * aparece una vez, sin letra.
 */
function nameSessions(drafts: Draft[]): void {
  const baseOf = (n: string) => n.replace(/ [A-D]$/, '');
  const count = new Map<string, number>();
  for (const d of drafts) if (d.kind !== 'cardio') count.set(baseOf(d.name), (count.get(baseOf(d.name)) ?? 0) + 1);
  const seen = new Map<string, number>();
  for (const d of drafts) {
    if (d.kind === 'cardio') continue;
    const base = baseOf(d.name);
    const i = seen.get(base) ?? 0;
    seen.set(base, i + 1);
    d.name = (count.get(base) ?? 0) > 1 ? `${base} ${'ABCD'[i]}` : base;
  }
}

const isLegSession = (bp: SessionBlueprint) => bp.groups.includes('quads') || bp.groups.includes('hamstrings');

export function generatePlan(profile: PlanningProfile, library: readonly Exercise[], variant = 0): PlanProposal {
  const libMap = new Map(library.map((e) => [e.id, e]));
  const goal = goalOf(profile);
  const available = [...new Set(profile.availableDays)].sort((a, b) => a - b) as Weekday[];
  const totalDays = Math.min(profile.daysPerWeek, available.length);
  const cardioWanted = profile.includeCardio ? Math.max(0, profile.cardioSessions) : 0;
  const muscular = profile.includedGroups.some((g) => MUSCULAR_GROUPS.includes(g));
  const strengthDays = muscular ? Math.max(1, totalDays - (cardioWanted > 0 && totalDays >= 4 ? Math.min(cardioWanted, Math.floor(totalDays / 3)) : 0)) : 0;
  const warnings: string[] = [];
  if (profile.daysPerWeek > available.length) warnings.push(`Quieres entrenar ${profile.daysPerWeek} días pero solo has marcado ${available.length} disponibles; el plan usa ${available.length}.`);

  // Días de fuerza dentro de los disponibles, lo más espaciados posible.
  const combos = (arr: Weekday[], k: number): Weekday[][] => {
    if (k === 0) return [[]];
    if (arr.length < k) return [];
    const [first, ...rest] = arr;
    return [...combos(rest, k - 1).map((c) => [first!, ...c]), ...combos(rest, k)];
  };
  const spread = (c: Weekday[]) => {
    const gaps = c.slice(1).map((d, i) => d - c[i]!);
    return gaps.filter((g) => g === 1).length * 10 - Math.min(...gaps.concat(7));
  };
  const dayOptions = combos(available, strengthDays)
    .sort((a, b) => spread(a) - spread(b) || a.join().localeCompare(b.join()))
    .slice(0, 6);
  const splits: SplitBlueprint[] = muscular ? splitsFor(strengthDays) : [{ type: 'custom', sessions: [] }];
  const cardioMin = CARDIO_MINUTES[goal];

  const candidates: (PlanProposal & { drafts: Draft[] })[] = [];
  for (const split of splits) {
    for (const days of muscular ? dayOptions : [[] as Weekday[]]) {
      for (let offset = 0; offset < Math.max(1, split.sessions.length); offset++) {
        const candidateWarnings = [...warnings];
        const ctx: BuildContext = { library, libMap, profile, goal, variant, usedInWeek: new Map(), mainLifts: new Map() };
        const plan = days.map((wd, i) => ({ wd, bp: split.sessions[(i + offset) % split.sessions.length]! }));

        // Cardio: primero días libres; lo que no quepa, como bloque final de sesiones de fuerza,
        // reservando su tiempo antes de rellenarlas (mejor tras torso que tras pierna).
        const freeDays = available.filter((d) => !days.includes(d)).slice(0, Math.max(0, totalDays - days.length));
        const cardioDays = freeDays.slice(0, cardioWanted);
        let finishers = cardioWanted - cardioDays.length;
        const finisherOn = new Set<Weekday>();
        for (const p of [...plan].sort((a, b) => Number(isLegSession(a.bp)) - Number(isLegSession(b.bp)) || (profile.minutesPerDay[b.wd] ?? 60) - (profile.minutesPerDay[a.wd] ?? 60))) {
          if (finishers === 0) break;
          if ((profile.minutesPerDay[p.wd] ?? 60) - cardioMin.finisher < 30) continue;
          finisherOn.add(p.wd);
          finishers--;
        }

        const drafts: Draft[] = plan.map(({ wd, bp }) => {
          const minutes = (profile.minutesPerDay[wd] ?? 60) - (finisherOn.has(wd) ? cardioMin.finisher : 0);
          const built = buildSession(bp, minutes, ctx, `${wd}-`);
          return { weekday: wd, name: bp.name, kind: 'strength', groups: sessionGroups(built.exercises, bp, libMap), exercises: built.exercises, estimatedMin: estimateSessionMinutes(built.exercises, libMap), meta: built.meta, budget: Math.max(20, minutes - 3) };
        });
        balanceVolume(drafts, ctx);

        // Core dedicado: un bloque al final de hasta dos sesiones con margen de tiempo.
        if (profile.dedicatedCore) {
          let placed = 0;
          for (const d of [...drafts].sort((a, b) => a.estimatedMin - b.estimatedMin)) {
            if (placed >= 2) break;
            const picked = pickForSlot('core', 'isolation', ctx, new Set(d.exercises.map((e) => e.exerciseId)));
            if (!picked) break;
            const dose = prescribe(picked.exercise, 'isolation', goal, profile.experience);
            const pe: PlannedExercise = { key: `${d.weekday}-core`, exerciseId: picked.exercise.id, ...dose };
            if (picked.exercise.type === 'duration') pe.durationMin = 0.75;
            const next = [...d.exercises, pe];
            if (estimateSessionMinutes(next, libMap) > d.budget + 5) continue;
            d.exercises = next;
            d.meta.set(pe.key, { slot: 'core', role: 'isolation', group: 'core' });
            if (!d.groups.includes('core')) d.groups = [...d.groups, 'core'];
            ctx.usedInWeek.set(pe.exerciseId, 1);
            placed++;
          }
        }
        for (const d of drafts) d.estimatedMin = estimateSessionMinutes(d.exercises, libMap);

        if (cardioWanted > 0) {
          const ex = cardioExercise(library, profile, goal, variant);
          if (ex) {
            for (const d of cardioDays) {
              const minutes = Math.min(cardioMin.session, Math.max(20, (profile.minutesPerDay[d] ?? 40) - 5));
              const pe: PlannedExercise = { key: `cardio${d}`, exerciseId: ex.id, sets: 1, repsMin: 0, repsMax: 0, restSec: 0, durationMin: minutes };
              drafts.push({ weekday: d, name: `Cardio · ${ex.nameEs}`, kind: 'cardio', groups: ['cardio'], exercises: [pe], estimatedMin: estimateSessionMinutes([pe], libMap), meta: new Map(), budget: minutes });
            }
            for (const d of drafts.filter((x) => finisherOn.has(x.weekday) && x.kind === 'strength')) {
              const pe: PlannedExercise = { key: `cardio-f${d.weekday}`, exerciseId: ex.id, sets: 1, repsMin: 0, repsMax: 0, restSec: 0, durationMin: cardioMin.finisher };
              d.exercises = [...d.exercises, pe];
              d.groups = [...d.groups, 'cardio'];
              d.kind = 'mixed';
              d.estimatedMin = estimateSessionMinutes(d.exercises, libMap);
            }
            const placed = cardioDays.length + finisherOn.size;
            if (placed < cardioWanted) {
              candidateWarnings.push(
                placed
                  ? `Solo caben ${placed} de los ${cardioWanted} días de cardio. Para el resto, añade un día de entreno o alarga alguna sesión.`
                  : 'No cabe el cardio: añade un día de entreno o alarga alguna sesión.',
              );
            }
          } else {
            candidateWarnings.push('No hay ninguna actividad de cardio que encaje con tu material y tus molestias.');
          }
        }

        drafts.sort((a, b) => a.weekday - b.weekday);
        nameSessions(drafts);
        const { score, breakdown } = scoreCandidate(drafts, split.type, strengthDays, ctx);
        candidates.push({ splitType: split.type, name: '', sessions: drafts, drafts, score, breakdown, explanation: [], warnings: candidateWarnings, variant });
      }
    }
  }

  // Al regenerar, se ofrece la siguiente mejor estructura distinta para dar variedad real.
  const ranked = candidates.sort((a, b) => b.score - a.score);
  const distinct: typeof candidates = [];
  for (const c of ranked) if (!distinct.some((d) => d.splitType === c.splitType && d.sessions.map((s) => s.weekday).join() === c.sessions.map((s) => s.weekday).join())) distinct.push(c);
  const chosen = distinct[variant % Math.min(distinct.length, 3)]!;
  const sessions: ProposedSession[] = chosen.drafts.map(({ weekday, name, kind, groups, exercises, estimatedMin }) => ({ weekday, name, kind, groups, exercises, estimatedMin }));
  const proposal: PlanProposal = { splitType: chosen.splitType, name: `Plan ${t.splits[chosen.splitType].toLowerCase()}`, sessions, score: chosen.score, breakdown: chosen.breakdown, explanation: [], warnings: chosen.warnings, variant };
  proposal.explanation = explain(proposal, profile, libMap);
  return proposal;
}

// ---------------------------------------------------------------------------------------------
// Explicación (voz de Atlas)
// ---------------------------------------------------------------------------------------------

const STRUCTURE_WHY: Record<SplitType, string> = {
  full_body: 'trabajas todo el cuerpo en cada sesión, así cada músculo se entrena varias veces por semana aunque tengas pocos días',
  upper_lower: 'alternas torso y pierna: cada músculo se trabaja dos veces por semana y descansa entre medias',
  push_pull_legs: 'empuje, tirón y pierna: cada sesión se centra en unos músculos y les da tiempo de sobra',
  bro_split: 'un grupo por día: mucho trabajo en cada sesión, aunque cada músculo solo se entrena una vez por semana',
  custom: 'sesiones de cardio repartidas en tus días',
};

/** Cómo se entrena según el objetivo, con las cifras reales de la prescripción. */
function goalHow(goal: TrainingObjective, experience: ExperienceLevel): string {
  const generic = { type: 'weight_reps' as const, difficulty: 'intermediate' as const, category: 'chest' as const, primaryMuscles: [] };
  const main = prescribe(generic, 'main', goal, experience);
  const iso = prescribe(generic, 'isolation', goal, experience);
  const mainReps = `${main.repsMin}–${main.repsMax}`;
  switch (goal) {
    case 'strength':
      return `Para ganar fuerza, los básicos van primero y pesados: ${mainReps} repeticiones con ${restLabel(main.restSec)} de descanso. El resto, a ${iso.repsMin}–${iso.repsMax}.`;
    case 'performance':
      return `Para tu deporte, básicos pesados y rápidos: ${mainReps} repeticiones con ${restLabel(main.restSec)} de descanso, y accesorios para equilibrar.`;
    case 'hypertrophy':
      return `Para ganar músculo, entre ${main.repsMin} y ${iso.repsMax} repeticiones por serie, acabando cerca del fallo (que te queden 1 o 2 en la recámara).`;
    case 'fat_loss':
      return `Para perder grasa, la fuerza protege tu músculo mientras comes menos: ${main.repsMin}–${iso.repsMax} repeticiones y descansos más cortos (${restLabel(main.restSec)} en los básicos).`;
    case 'health':
      return `Para estar en forma, cargas moderadas: ${main.repsMin}–${iso.repsMax} repeticiones, sin llegar al fallo.`;
    case 'endurance':
      return `Para ganar resistencia, más repeticiones (${main.repsMin}–${iso.repsMax}) y descansos cortos, de ${restLabel(main.restSec)}.`;
  }
}

/** «3 min», «2 min y medio», «90 s». */
function restLabel(sec: number): string {
  if (sec < 120) return `${sec} s`;
  const min = sec / 60;
  if (Number.isInteger(min)) return `${min} min`;
  return Math.abs(min - Math.floor(min) - 0.5) < 0.01 ? `${Math.floor(min)} min y medio` : `${Math.round(min)} min`;
}

function listEs(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}` : (items[0] ?? '');
}

const DISCOMFORT_TEXT: Partial<Record<MovementPattern, string>> = {
  squat: 'sentadillas',
  lunge: 'zancadas',
  hinge: 'pesos muertos',
  carry: 'cargas pesadas',
  vertical_push: 'press por encima de la cabeza',
};

function explain(p: PlanProposal, profile: PlanningProfile, libMap: ReadonlyMap<string, Exercise>): string[] {
  const goal = goalOf(profile);
  const lines: string[] = [];
  const strength = p.sessions.filter((s) => s.kind !== 'cardio');
  const cardio = p.sessions.filter((s) => s.kind === 'cardio').length + p.sessions.filter((s) => s.kind === 'mixed').length;

  if (strength.length) lines.push(`${t.splits[p.splitType]} en ${strength.length} ${strength.length === 1 ? 'día' : 'días'}: ${STRUCTURE_WHY[p.splitType]}.`);

  if (strength.length) lines.push(goalHow(goal, profile.experience));

  // Volumen semanal real de los grupos grandes, con honestidad si alguno se queda corto.
  const totals = weeklyGroupSets(strength, libMap);
  const big = (['chest', 'back', 'quads', 'hamstrings', 'glutes', 'shoulders'] as TrainingGroup[]).filter((g) => profile.includedGroups.includes(g));
  const values = big.map((g) => Math.round(totals.get(g) ?? 0)).filter((v) => v > 0);
  const lacking = big.filter((g) => (totals.get(g) ?? 0) < weeklySetTarget(g, profile.experience, goal, profile.priorityGroups.includes(g))[0]);
  // Por qué se queda corto: las molestias, el material o, si no, los días y el tiempo.
  const kneeCare = profile.avoidPatterns.some((x) => x === 'squat' || x === 'lunge');
  const ctx: BuildContext = { library: [...libMap.values()], libMap, profile, goal, variant: 0, usedInWeek: new Map(), mainLifts: new Map() };
  const byDiscomfort = lacking.filter((g) => kneeCare && (g === 'quads' || g === 'glutes'));
  const byMaterial = lacking.filter((g) => !byDiscomfort.includes(g) && slotsForGroup(g).filter((slot) => candidatesForSlot(slot, SLOTS[slot].role, ctx).length > 0).length < 2);
  const short = lacking.filter((g) => !byDiscomfort.includes(g) && !byMaterial.includes(g));
  const over = big.filter((g) => (totals.get(g) ?? 0) > weeklySetTarget(g, profile.experience, goal, profile.priorityGroups.includes(g))[1] + 1);
  // El rango se calcula sin los grupos recortados por molestias (eso se explica aparte).
  const ranged = big.filter((g) => !byDiscomfort.includes(g)).map((g) => Math.round(totals.get(g) ?? 0)).filter((v) => v > 0);
  if (values.length && ranged.length) {
    const lo = Math.min(...ranged);
    const hi = Math.max(...ranged);
    const range = lo === hi ? `${lo}` : `${lo}–${hi}`;
    lines.push(
      short.length
        ? `Cada músculo grande suma ${range} series a la semana. ${listEs(short.map((g) => t.groups[g]))} se ${short.length === 1 ? 'queda' : 'quedan'} algo ${short.length === 1 ? 'corto' : 'cortos'} con tus días y tu tiempo: si puedes, añade un día o alarga alguna sesión.`
        : over.length
          ? `Cada músculo grande suma ${range} series a la semana. ${listEs(over.map((g) => t.groups[g]))} ${over.length === 1 ? 'va' : 'van'} algo por encima de lo habitual por los días que entrenas: si notas fatiga, quita una serie aquí y allá.`
          : `Cada músculo grande suma ${range} series a la semana, el rango que mejor funciona en tu nivel.`,
    );
    if (byDiscomfort.length) lines.push(`${listEs(byDiscomfort.map((g) => t.groups[g]))} ${byDiscomfort.length === 1 ? 'trabaja' : 'trabajan'} menos para cuidar tus rodillas.`);
    if (byMaterial.length) lines.push(`${listEs(byMaterial.map((g) => t.groups[g]))}: con tu material hay pocas opciones, así que ${byMaterial.length === 1 ? 'recibe' : 'reciben'} menos trabajo directo.`);
    lines.push('Cuando hagas el máximo de repeticiones en todas las series, sube un poco el peso: así se progresa.');
  }

  if (profile.priorityGroups.length) lines.push(`${listEs(profile.priorityGroups.map((g) => t.groups[g]))}: van primero en su sesión y con más series, como pediste.`);

  const restDays = 7 - new Set(p.sessions.map((s) => s.weekday)).size;
  const consecutive = p.breakdown.some((b) => /dos días seguidos/.test(b.label));
  if (restDays === 0) lines.push('Sin días de descanso, como elegiste: he repartido la carga para que ningún músculo repita al día siguiente, pero vigila cómo te recuperas.');
  else if (!consecutive) lines.push(`${restDays} ${restDays === 1 ? 'día' : 'días'} de descanso, y ningún músculo se exige dos días seguidos.`);
  else lines.push(`${restDays} ${restDays === 1 ? 'día' : 'días'} de descanso. Con tus días hay algún músculo que se repite al día siguiente: si puedes, separa esas sesiones.`);

  if (cardio) lines.push(`${cardio} ${cardio === 1 ? 'bloque' : 'bloques'} de cardio: en días libres o al final de las sesiones de torso, para que no te quite fuerza en la pierna.`);

  const avoided = profile.avoidPatterns.map((x) => DISCOMFORT_TEXT[x]).filter((x): x is string => !!x);
  if (avoided.length) lines.push(`Sin ${listEs([...new Set(avoided)])} por tus molestias. Si el dolor sigue, consulta a un profesional.`);

  // Tiempo: no se rellena por rellenar.
  const avail = Math.max(...p.sessions.map((s) => profile.minutesPerDay[s.weekday] ?? 60));
  const longest = Math.max(...p.sessions.map((s) => s.estimatedMin));
  if (avail - longest >= 20) lines.push(`Las sesiones duran hasta ${longest} min aunque tienes ${avail}: más ejercicios no darían más resultado. Usa el resto para calentar con calma o estirar.`);
  return lines;
}
