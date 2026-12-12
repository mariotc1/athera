import { MUSCULAR_GROUPS, UPPER_BODY_GROUPS } from '../muscles';
import { defaultPlannedExercise, estimateSessionMinutes, plannedSetsByGroup } from '../planning';
import type { Exercise, PlannedExercise, PlanningProfile, SessionKind, SplitType, TrainingGroup, Weekday } from '../types';
import { t } from '@/i18n/es';

/**
 * Motor de planificación semanal (determinista, sin IA externa).
 *
 * 1. Genera candidatos: estructuras de entrenamiento compatibles con los días disponibles,
 *    asignadas a esos días con distintos desplazamientos.
 * 2. Rellena cada sesión con ejercicios según equipamiento, preferencias, restricciones,
 *    experiencia y tiempo disponible.
 * 3. Puntúa cada candidato (penalizaciones y recompensas explícitas) y elige el mejor.
 * 4. Explica la elección en lenguaje comprensible.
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

interface SessionBlueprint {
  name: string;
  groups: TrainingGroup[];
}

interface SplitBlueprint {
  type: SplitType;
  label: string;
  sessions: SessionBlueprint[];
}

const FULL_A: SessionBlueprint = { name: 'Cuerpo completo A', groups: ['quads', 'chest', 'back', 'shoulders', 'hamstrings', 'biceps', 'triceps'] };
const FULL_B: SessionBlueprint = { name: 'Cuerpo completo B', groups: ['hamstrings', 'glutes', 'back', 'chest', 'shoulders', 'calves', 'core'] };
const FULL_C: SessionBlueprint = { name: 'Cuerpo completo C', groups: ['quads', 'glutes', 'chest', 'back', 'biceps', 'triceps', 'core'] };
const UPPER: SessionBlueprint = { name: 'Torso', groups: ['chest', 'back', 'shoulders', 'biceps', 'triceps'] };
const LOWER: SessionBlueprint = { name: 'Pierna', groups: ['quads', 'hamstrings', 'glutes', 'calves', 'core'] };
const PUSH: SessionBlueprint = { name: 'Empuje', groups: ['chest', 'shoulders', 'triceps'] };
const PULL: SessionBlueprint = { name: 'Tirón', groups: ['back', 'biceps', 'forearms'] };
const LEGS: SessionBlueprint = { name: 'Pierna', groups: ['quads', 'hamstrings', 'glutes', 'calves'] };

/** Estructuras candidatas por número de días de fuerza. */
function splitsFor(days: number): SplitBlueprint[] {
  const out: SplitBlueprint[] = [];
  if (days <= 1) out.push({ type: 'full_body', label: 'cuerpo completo', sessions: [FULL_A] });
  if (days === 2) {
    out.push({ type: 'full_body', label: 'cuerpo completo', sessions: [FULL_A, FULL_B] });
    out.push({ type: 'upper_lower', label: 'torso / pierna', sessions: [UPPER, LOWER] });
  }
  if (days === 3) {
    out.push({ type: 'full_body', label: 'cuerpo completo', sessions: [FULL_A, FULL_B, FULL_C] });
    out.push({ type: 'push_pull_legs', label: 'empuje / tirón / pierna', sessions: [PUSH, PULL, LEGS] });
    out.push({ type: 'upper_lower', label: 'torso / pierna / cuerpo completo', sessions: [UPPER, LOWER, FULL_A] });
  }
  if (days === 4) {
    out.push({ type: 'upper_lower', label: 'torso / pierna', sessions: [{ ...UPPER, name: 'Torso A' }, { ...LOWER, name: 'Pierna A' }, { ...UPPER, name: 'Torso B' }, { ...LOWER, name: 'Pierna B' }] });
    out.push({ type: 'full_body', label: 'cuerpo completo', sessions: [FULL_A, FULL_B, FULL_C, { ...FULL_A, name: 'Cuerpo completo D' }] });
    out.push({ type: 'push_pull_legs', label: 'empuje / tirón / pierna + torso', sessions: [PUSH, PULL, LEGS, UPPER] });
  }
  if (days === 5) {
    out.push({ type: 'push_pull_legs', label: 'empuje / tirón / pierna + torso / pierna', sessions: [PUSH, PULL, LEGS, UPPER, LOWER] });
    out.push({ type: 'upper_lower', label: 'torso / pierna + cuerpo completo', sessions: [{ ...UPPER, name: 'Torso A' }, { ...LOWER, name: 'Pierna A' }, FULL_B, { ...UPPER, name: 'Torso B' }, { ...LOWER, name: 'Pierna B' }] });
    out.push({
      type: 'bro_split',
      label: 'rutina dividida por grupos',
      sessions: [
        { name: 'Pecho', groups: ['chest', 'triceps'] },
        { name: 'Espalda', groups: ['back', 'biceps'] },
        { name: 'Pierna', groups: ['quads', 'hamstrings', 'glutes', 'calves'] },
        { name: 'Hombro y brazo', groups: ['shoulders', 'biceps', 'triceps'] },
        { name: 'Pierna y core', groups: ['glutes', 'hamstrings', 'core'] },
      ],
    });
  }
  if (days >= 6) {
    out.push({ type: 'push_pull_legs', label: 'empuje / tirón / pierna (×2)', sessions: [PUSH, PULL, LEGS, { ...PUSH, name: 'Empuje B' }, { ...PULL, name: 'Tirón B' }, { ...LEGS, name: 'Pierna B' }] });
    out.push({ type: 'upper_lower', label: 'torso / pierna (×3)', sessions: [UPPER, LOWER, { ...UPPER, name: 'Torso B' }, { ...LOWER, name: 'Pierna B' }, { ...UPPER, name: 'Torso C' }, { ...LOWER, name: 'Pierna C' }] });
  }
  return out;
}

const COMPOUND_PATTERNS = new Set(['horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull', 'squat', 'hinge', 'lunge']);
const DIFFICULTY_RANK = { beginner: 0, intermediate: 1, advanced: 2 } as const;

/** Ejercicios elegibles para un grupo, ordenados por preferencia (determinista). */
function candidatesFor(group: TrainingGroup, library: readonly Exercise[], profile: PlanningProfile): Exercise[] {
  const level = DIFFICULTY_RANK[profile.experience];
  return library
    .filter((e) => {
      if (e.archived || e.type === 'cardio' || e.category === 'mobility') return false;
      if (profile.dislikedExerciseIds.includes(e.id)) return false;
      if (profile.avoidPatterns.includes(e.movementPattern)) return false;
      if (profile.equipment.length && !e.equipment.some((eq) => profile.equipment.includes(eq))) return false;
      if (DIFFICULTY_RANK[e.difficulty] > level + (profile.experience === 'beginner' ? 0 : 1)) return false;
      return e.primaryMuscles.some((m) => groupOfMuscle(m) === group);
    })
    .sort((a, b) => {
      const pref = Number(profile.preferredExerciseIds.includes(b.id)) - Number(profile.preferredExerciseIds.includes(a.id));
      if (pref) return pref;
      const comp = Number(COMPOUND_PATTERNS.has(b.movementPattern)) - Number(COMPOUND_PATTERNS.has(a.movementPattern));
      if (comp) return comp;
      const fit = Math.abs(DIFFICULTY_RANK[a.difficulty] - level) - Math.abs(DIFFICULTY_RANK[b.difficulty] - level);
      if (fit) return fit;
      return a.id.localeCompare(b.id);
    });
}

function groupOfMuscle(m: string): TrainingGroup {
  const map: Record<string, TrainingGroup> = {
    chest: 'chest', front_delts: 'shoulders', side_delts: 'shoulders', rear_delts: 'shoulders', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms',
    upper_back: 'back', lats: 'back', traps: 'back', lower_back: 'back', abs: 'core', obliques: 'core', quads: 'quads', hamstrings: 'hamstrings', glutes: 'glutes', adductors: 'quads', abductors: 'glutes', calves: 'calves',
  };
  return map[m] ?? 'full_body';
}

/**
 * Propuesta de ejercicios para una sesión creada a mano («¿No sabes cuáles? Te propongo unos»):
 * el mismo relleno que usa el asistente, con las preferencias de planificación del usuario.
 */
export function suggestSessionExercises(groups: readonly TrainingGroup[], minutes: number, library: readonly Exercise[], profile: PlanningProfile): PlannedExercise[] {
  const muscular = groups.filter((g) => MUSCULAR_GROUPS.includes(g) || g === 'core');
  if (!muscular.length) return [];
  return fillSession(muscular, minutes, library, new Map(library.map((e) => [e.id, e])), profile, 0, new Map());
}

/** Rellena una sesión hasta el tiempo disponible, repartiendo entre grupos (prioridades primero). */
function fillSession(groups: TrainingGroup[], minutes: number, library: readonly Exercise[], libMap: ReadonlyMap<string, Exercise>, profile: PlanningProfile, variant: number, usedInWeek: Map<string, number>): PlannedExercise[] {
  const ordered = [...groups].sort((a, b) => Number(profile.priorityGroups.includes(b)) - Number(profile.priorityGroups.includes(a)));
  const pools = new Map(ordered.map((g) => [g, candidatesFor(g, library, profile)]));
  const chosen: PlannedExercise[] = [];
  const taken = new Set<string>();
  const budget = Math.max(20, minutes - 3);
  let key = 0;
  const tryAdd = (g: TrainingGroup): boolean => {
    const pool = pools.get(g) ?? [];
    if (!pool.length) return false;
    // La variante rota el punto de partida; se evitan ejercicios ya usados en la semana si hay alternativas.
    const rotated = pool.map((_, i) => pool[(i + variant) % pool.length]!);
    const pick = rotated.find((e) => !taken.has(e.id) && !usedInWeek.has(e.id)) ?? rotated.find((e) => !taken.has(e.id));
    if (!pick) return false;
    const pe = defaultPlannedExercise(pick, `a${key++}`, profile.experience);
    if (profile.priorityGroups.includes(g) && pe.sets < 4 && profile.experience !== 'beginner') pe.sets += 1;
    const next = [...chosen, pe];
    if (estimateSessionMinutes(next, libMap) > budget && chosen.length >= 2) return false;
    chosen.push(pe);
    taken.add(pick.id);
    return true;
  };
  // Primera pasada: un ejercicio por grupo; después, más para grupos prioritarios y grandes.
  for (const g of ordered) tryAdd(g);
  let guard = 0;
  let added = true;
  while (added && guard++ < 8) {
    added = false;
    for (const g of ordered.filter((x) => profile.priorityGroups.includes(x) || ['chest', 'back', 'quads', 'hamstrings', 'glutes', 'shoulders'].includes(x))) {
      if (estimateSessionMinutes(chosen, libMap) >= budget - 6) break;
      if (tryAdd(g)) added = true;
    }
  }
  // Ordena: compuestos antes que aislamiento.
  chosen.sort((a, b) => Number(COMPOUND_PATTERNS.has(libMap.get(b.exerciseId)!.movementPattern)) - Number(COMPOUND_PATTERNS.has(libMap.get(a.exerciseId)!.movementPattern)));
  for (const c of chosen) usedInWeek.set(c.exerciseId, (usedInWeek.get(c.exerciseId) ?? 0) + 1);
  return chosen;
}

function cardioExercise(library: readonly Exercise[], profile: PlanningProfile, variant: number): Exercise | undefined {
  const pool = library
    .filter((e) => e.type === 'cardio' && !e.archived && !profile.dislikedExerciseIds.includes(e.id) && (profile.equipment.length === 0 || e.equipment.some((eq) => profile.equipment.includes(eq) || eq === 'bodyweight')))
    .sort((a, b) => Number(profile.preferredExerciseIds.includes(b.id)) - Number(profile.preferredExerciseIds.includes(a.id)) || a.id.localeCompare(b.id));
  return pool[variant % Math.max(1, pool.length)];
}

function coreExercises(library: readonly Exercise[], profile: PlanningProfile, n: number): Exercise[] {
  return candidatesFor('core', library, profile).slice(0, n);
}

// ---------------------------------------------------------------------------
// Puntuación
// ---------------------------------------------------------------------------

function scoreCandidate(sessions: ProposedSession[], profile: PlanningProfile, libMap: ReadonlyMap<string, Exercise>): { score: number; breakdown: ScoreItem[] } {
  const breakdown: ScoreItem[] = [];
  const add = (label: string, points: number) => points !== 0 && breakdown.push({ label, points });
  const strength = sessions.filter((s) => s.kind === 'strength').sort((a, b) => a.weekday - b.weekday);
  const days = [...new Set(sessions.map((s) => s.weekday))].sort((a, b) => a - b);

  // Frecuencia por grupo incluido.
  const freq = new Map<TrainingGroup, number>();
  const setsBy = new Map<TrainingGroup, number>();
  for (const s of strength) {
    const byGroup = plannedSetsByGroup(s.exercises, s.groups, libMap, 0.5);
    for (const [g, v] of byGroup) {
      if (v >= 2) freq.set(g, (freq.get(g) ?? 0) + 1);
      setsBy.set(g, (setsBy.get(g) ?? 0) + v);
    }
  }
  const included = profile.includedGroups.filter((g) => MUSCULAR_GROUPS.includes(g) && g !== 'forearms');
  for (const g of included) {
    const f = freq.get(g) ?? 0;
    const priority = profile.priorityGroups.includes(g);
    if (f === 0) add(`${t.groups[g]} sin estímulo semanal`, priority ? -40 : -20);
    else if (f >= 2) add(`${t.groups[g]} ${f} veces por semana`, priority ? 12 : 5);
    else if (priority) add(`${t.groups[g]} (prioritario) solo 1 vez por semana`, -10);
  }

  // Estímulos exigentes del mismo grupo en días consecutivos.
  for (let i = 1; i < strength.length; i++) {
    const a = strength[i - 1]!;
    const b = strength[i]!;
    if (b.weekday - a.weekday !== 1) continue;
    const ga = plannedSetsByGroup(a.exercises, a.groups, libMap, 0.5);
    const gb = plannedSetsByGroup(b.exercises, b.groups, libMap, 0.5);
    for (const [g, v] of ga) {
      if (v >= 4 && (gb.get(g) ?? 0) >= 4) add(`${t.groups[g]} intenso en días consecutivos`, ['quads', 'hamstrings', 'glutes', 'back', 'chest'].includes(g) ? -18 : -8);
    }
  }

  // Concentración: cada racha de 3+ días seguidos penaliza más cuanto más larga, pero se
  // nombra una sola vez (con su longitud) para que la explicación no la repita día a día.
  const runs: number[] = [];
  let run = 1;
  for (let i = 1; i <= days.length; i++) {
    if (i < days.length && days[i]! - days[i - 1]! === 1) run++;
    else {
      if (run >= 3) runs.push(run);
      run = 1;
    }
  }
  if (runs.length) {
    const longest = Math.max(...runs);
    add(`${longest} días seguidos de entrenamiento`, -6 * runs.reduce((a, r) => a + r - 2, 0));
  }
  // Reparto: recompensa días de descanso intercalados.
  const gaps = days.slice(1).map((d, i) => d - days[i]!);
  if (gaps.length && gaps.every((g) => g <= 2)) add('Descansos repartidos a lo largo de la semana', 6);

  // Duración factible.
  for (const s of sessions) {
    const available = profile.minutesPerDay[s.weekday] ?? 60;
    if (s.estimatedMin > available + 5) add(`${s.name}: ${s.estimatedMin} min para ${available} disponibles`, -15);
    else if (s.estimatedMin >= available * 0.6) add(`${s.name} aprovecha el tiempo disponible`, 2);
  }

  // Equilibrio superior / inferior.
  const upper = UPPER_BODY_GROUPS.reduce((a, g) => a + (setsBy.get(g) ?? 0), 0);
  const lower = (['quads', 'hamstrings', 'glutes', 'calves'] as TrainingGroup[]).reduce((a, g) => a + (setsBy.get(g) ?? 0), 0);
  const wantsLower = included.some((g) => ['quads', 'hamstrings', 'glutes'].includes(g));
  const wantsUpper = included.some((g) => UPPER_BODY_GROUPS.includes(g));
  if (wantsLower && wantsUpper && upper > 0 && lower > 0) {
    const ratio = upper / lower;
    if (ratio > 3 || ratio < 0.33) add('Reparto muy desigual entre tren superior e inferior', -10);
  }

  const score = breakdown.reduce((a, b) => a + b.points, 100);
  return { score, breakdown };
}

// ---------------------------------------------------------------------------
// Generación
// ---------------------------------------------------------------------------

/** Validación previa del perfil. Devuelve los problemas que impiden generar un plan. */
export function profileProblems(p: PlanningProfile): string[] {
  const problems: string[] = [];
  if (p.availableDays.length === 0) problems.push('Elige al menos un día disponible.');
  if (p.daysPerWeek < 1) problems.push('Indica cuántos días quieres entrenar.');
  if (p.includedGroups.filter((g) => MUSCULAR_GROUPS.includes(g)).length === 0 && !p.includeCardio) problems.push('Elige al menos un grupo muscular o incluye cardio.');
  return problems;
}

export function generatePlan(profile: PlanningProfile, library: readonly Exercise[], variant = 0): PlanProposal {
  const libMap = new Map(library.map((e) => [e.id, e]));
  const available = [...new Set(profile.availableDays)].sort((a, b) => a - b) as Weekday[];
  const totalDays = Math.min(profile.daysPerWeek, available.length);
  const cardioWanted = profile.includeCardio ? Math.max(0, profile.cardioSessions) : 0;
  const muscular = profile.includedGroups.some((g) => MUSCULAR_GROUPS.includes(g));
  const strengthDays = muscular ? Math.max(1, totalDays - (cardioWanted > 0 && totalDays >= 4 ? Math.min(cardioWanted, Math.floor(totalDays / 3)) : 0)) : 0;
  const warnings: string[] = [];
  if (profile.daysPerWeek > available.length) warnings.push(`Quieres entrenar ${profile.daysPerWeek} días pero solo has marcado ${available.length} disponibles; el plan usa ${available.length}.`);

  // Elegir los días de fuerza dentro de los disponibles, intentando espaciarlos.
  const daySets: Weekday[][] = [];
  const combos = (arr: Weekday[], k: number): Weekday[][] => {
    if (k === 0) return [[]];
    if (arr.length < k) return [];
    const [first, ...rest] = arr;
    return [...combos(rest, k - 1).map((c) => [first!, ...c]), ...combos(rest, k)];
  };
  for (const c of combos(available, strengthDays)) daySets.push(c);
  const spread = (c: Weekday[]) => {
    const gaps = c.slice(1).map((d, i) => d - c[i]!);
    return gaps.filter((g) => g === 1).length * 10 - Math.min(...gaps.concat(7));
  };
  daySets.sort((a, b) => spread(a) - spread(b) || a.join().localeCompare(b.join()));
  const dayOptions = daySets.slice(0, 6);

  const includedMuscular = profile.includedGroups.filter((g) => MUSCULAR_GROUPS.includes(g));
  const splits = muscular ? splitsFor(strengthDays) : [{ type: 'custom' as SplitType, label: 'cardio', sessions: [] }];

  let best: PlanProposal | null = null;
  const candidates: PlanProposal[] = [];
  for (const split of splits) {
    for (const days of muscular ? dayOptions : [[] as Weekday[]]) {
      for (let offset = 0; offset < Math.max(1, split.sessions.length); offset++) {
        // Avisos propios de este candidato: no se arrastran a los demás que se comparan.
        const candidateWarnings = [...warnings];
        const usedInWeek = new Map<string, number>();
        const sessions: ProposedSession[] = days.map((wd, i) => {
          const bp = split.sessions[(i + offset) % split.sessions.length]!;
          // Con core dedicado, el core se añade aparte como bloque específico.
          const groups = bp.groups.filter((g) => includedMuscular.includes(g) && !(g === 'core' && profile.dedicatedCore));
          const finalGroups = groups.length ? groups : includedMuscular.slice(0, 3);
          const minutes = profile.minutesPerDay[wd] ?? 60;
          const exercises = fillSession(finalGroups, minutes, library, libMap, profile, variant, usedInWeek);
          return { weekday: wd, name: bp.name, kind: 'strength', groups: finalGroups, exercises, estimatedMin: estimateSessionMinutes(exercises, libMap) };
        });

        // Core dedicado: un bloque al final de hasta dos sesiones con margen de tiempo.
        if (profile.dedicatedCore) {
          const core = coreExercises(library, profile, 2);
          let placed = 0;
          for (const s of [...sessions].sort((a, b) => a.estimatedMin - b.estimatedMin)) {
            if (placed >= 2 || !core.length) break;
            const ex = core[placed % core.length]!;
            const pe = defaultPlannedExercise(ex, `core${placed}`, profile.experience);
            const next = [...s.exercises, pe];
            if (estimateSessionMinutes(next, libMap) <= (profile.minutesPerDay[s.weekday] ?? 60) + 5) {
              s.exercises = next;
              if (!s.groups.includes('core')) s.groups = [...s.groups, 'core'];
              s.estimatedMin = estimateSessionMinutes(next, libMap);
              placed++;
            }
          }
        }

        // Cardio: primero en días disponibles sin fuerza, después como bloque final de sesiones de fuerza.
        if (cardioWanted > 0) {
          const ex = cardioExercise(library, profile, variant);
          if (ex) {
            const free = available.filter((d) => !days.includes(d));
            let remaining = cardioWanted;
            for (const d of free) {
              if (remaining === 0 || sessions.length >= totalDays) break;
              const minutes = Math.min(45, Math.max(20, (profile.minutesPerDay[d] ?? 40) - 5));
              const pe: PlannedExercise = { ...defaultPlannedExercise(ex, `cardio${d}`), durationMin: minutes };
              sessions.push({ weekday: d, name: `Cardio · ${ex.nameEs}`, kind: 'cardio', groups: ['cardio'], exercises: [pe], estimatedMin: estimateSessionMinutes([pe], libMap) });
              remaining--;
            }
            for (const s of [...sessions].filter((x) => x.kind === 'strength').sort((a, b) => a.estimatedMin - b.estimatedMin)) {
              if (remaining === 0) break;
              const slack = (profile.minutesPerDay[s.weekday] ?? 60) - s.estimatedMin;
              if (slack < 15) continue;
              const pe: PlannedExercise = { ...defaultPlannedExercise(ex, `cardio-f${s.weekday}`), durationMin: Math.min(25, slack - 5) };
              s.exercises = [...s.exercises, pe];
              s.groups = [...s.groups, 'cardio'];
              s.kind = 'mixed';
              s.estimatedMin = estimateSessionMinutes(s.exercises, libMap);
              remaining--;
            }
            if (remaining > 0) {
              const placed = cardioWanted - remaining;
              candidateWarnings.push(
                placed
                  ? `Solo caben ${placed} de los ${cardioWanted} días de cardio. Para el resto, añade un día de entreno o alarga alguna sesión.`
                  : `No cabe el cardio: añade un día de entreno o alarga alguna sesión.`,
              );
            }
          }
        }

        sessions.sort((a, b) => a.weekday - b.weekday);
        const { score, breakdown } = scoreCandidate(sessions, profile, libMap);
        const proposal: PlanProposal = { splitType: split.type, name: split.label, sessions, score, breakdown, explanation: [], warnings: candidateWarnings, variant };
        candidates.push(proposal);
        if (!best || score > best.score) best = proposal;
      }
    }
  }

  // Al regenerar, se ofrece la siguiente mejor estructura distinta (si existe) para dar variedad real.
  const ranked = candidates.sort((a, b) => b.score - a.score);
  const distinct: PlanProposal[] = [];
  for (const c of ranked) if (!distinct.some((d) => d.splitType === c.splitType && d.sessions.map((s) => s.weekday).join() === c.sessions.map((s) => s.weekday).join())) distinct.push(c);
  const chosen = distinct.length ? distinct[variant % Math.min(distinct.length, 3)]! : best!;
  chosen.explanation = explain(chosen, profile, distinct.length);
  chosen.name = planName(chosen);
  return chosen;
}

function planName(p: PlanProposal): string {
  return `Plan ${t.splits[p.splitType].toLowerCase()}`;
}

function explain(p: PlanProposal, profile: PlanningProfile, alternatives: number): string[] {
  const lines: string[] = [];
  const strength = p.sessions.filter((s) => s.kind !== 'cardio');
  const dayNames = p.sessions.map((s) => t.weekdays[s.weekday]!.toLowerCase());
  lines.push(
    `Estructura de ${p.name} en ${strength.length} ${strength.length === 1 ? 'día' : 'días'} de fuerza (${dayNames.join(', ')}), adecuada para ${t.experience[profile.experience].toLowerCase()}s con tu disponibilidad.`,
  );
  const restDays = 7 - new Set(p.sessions.map((s) => s.weekday)).size;
  if (restDays === 0) lines.push('Sin días de descanso, como elegiste: la carga se reparte para no repetir músculo en días seguidos, pero vigila la fatiga.');
  else lines.push(`Deja ${restDays} ${restDays === 1 ? 'día' : 'días'} de descanso, repartidos para no concentrar todo el trabajo seguido.`);
  const rewards = p.breakdown.filter((b) => b.points > 0 && /veces por semana/.test(b.label)).map((b) => b.label.toLowerCase());
  if (rewards.length) lines.push(`Frecuencia: ${rewards.slice(0, 4).join('; ')}. Entrenar cada grupo dos veces por semana suele favorecer la progresión.`);
  if (profile.priorityGroups.length) lines.push(`Tus prioridades (${profile.priorityGroups.map((g) => t.groups[g].toLowerCase()).join(', ')}) van al principio de las sesiones y reciben una serie extra cuando el tiempo lo permite.`);
  const maxMin = Math.max(...p.sessions.map((s) => s.estimatedMin));
  const minMin = Math.min(...p.sessions.map((s) => s.estimatedMin));
  lines.push(minMin === maxMin ? `Cada sesión dura unos ${maxMin} minutos estimados, dentro del tiempo que indicaste.` : `Las sesiones duran entre ${minMin} y ${maxMin} minutos estimados, dentro del tiempo que indicaste.`);
  const penalties = [...new Set(p.breakdown.filter((b) => b.points < 0).map((b) => b.label.toLowerCase()))];
  if (penalties.length) lines.push(`Compromisos detectados: ${penalties.join('; ')}.`);
  if (profile.equipment.length) lines.push(`Solo se usan ejercicios con el equipamiento disponible (${profile.equipment.map((e) => t.equipment[e].toLowerCase()).join(', ')}).`);
  if (alternatives > 1) lines.push(`Se compararon ${alternatives} distribuciones distintas; esta obtuvo ${p.score} puntos. Puedes regenerar para ver otra alternativa.`);
  return lines;
}
