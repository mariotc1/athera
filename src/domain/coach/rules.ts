import { addDaysKey, daysBetween, hoursBetween, weekStartOf } from '../dates';
import { exerciseProgress, groupStats, inRange, muscleStats } from '../analytics';
import { LOWER_BODY_GROUPS, MUSCLE_GROUP, MUSCULAR_GROUPS, UPPER_BODY_GROUPS } from '../muscles';
import { groupsFromSnapshots, plannedSetsByMuscle } from '../planning';
import { recoveryWindowHours } from '../recovery';
import type { MuscleId, TrainingGroup } from '../types';
import { t } from '@/i18n/es';
import type { CoachContext, CoachRule, Insight } from './types';

const groupName = (g: TrainingGroup) => t.groups[g].toLowerCase();
const completed = (ctx: CoachContext) => ctx.workouts.filter((w) => w.status === 'completed');

function lastDateForGroups(ctx: CoachContext, groups: TrainingGroup[]): string | null {
  let last: string | null = null;
  const byWorkout = new Map<string, TrainingGroup[]>();
  for (const e of ctx.exercises) {
    const gs = groupsFromSnapshots([e.snapshot]);
    byWorkout.set(e.workoutId, [...(byWorkout.get(e.workoutId) ?? []), ...gs]);
  }
  for (const w of completed(ctx)) {
    if ((byWorkout.get(w.id) ?? []).some((g) => groups.includes(g)) && (!last || w.date > last)) last = w.date;
  }
  return last;
}

/** Grupos sin trabajar en los últimos 10 días que sí se entrenaban antes (últimos 60 días). */
export const neglectedGroupsRule: CoachRule = (ctx) => {
  const recent = muscleStats(inRange(ctx, { from: addDaysKey(ctx.today, -9), to: ctx.today }), ctx.effort);
  const before = muscleStats(inRange(ctx, { from: addDaysKey(ctx.today, -60), to: addDaysKey(ctx.today, -10) }), ctx.effort);
  const recentG = groupStats(recent);
  const beforeG = groupStats(before);
  const out: Insight[] = [];
  for (const g of MUSCULAR_GROUPS) {
    const r = recentG.find((x) => x.group === g)!;
    const b = beforeG.find((x) => x.group === g)!;
    if (r.sessions > 0 || b.sessions < 2) continue;
    const last = lastDateForGroups(ctx, [g]);
    const days = last ? daysBetween(last, ctx.today) : null;
    out.push({
      id: `neglected-${g}`,
      category: 'frequency',
      severity: 'info',
      title: `Llevas ${days ?? 'varios'} días sin trabajar ${groupName(g)}`,
      message: `Antes lo entrenabas con regularidad. Si no es intencionado, valora incluirlo en tus próximas sesiones.`,
      evidence: [
        `${b.sessions} sesiones con ${groupName(g)} como grupo principal entre hace 60 y 10 días.`,
        last ? `Última sesión: hace ${days} días.` : 'Sin sesiones recientes.',
      ],
      action: { label: 'Ver plan', to: '/plan' },
      priority: 40 + Math.min(20, days ?? 0),
    });
  }
  return out;
};

/** Tren superior o inferior sin trabajar ≥ 6 días (solo si hay historial de ambos). */
export const upperLowerRule: CoachRule = (ctx) => {
  const out: Insight[] = [];
  for (const [label, groups] of [
    ['el tren superior', UPPER_BODY_GROUPS],
    ['el tren inferior', LOWER_BODY_GROUPS],
  ] as const) {
    const last = lastDateForGroups(ctx, [...groups]);
    if (!last) continue;
    const days = daysBetween(last, ctx.today);
    const anyRecent = completed(ctx).some((w) => daysBetween(w.date, ctx.today) <= 5);
    if (days < 6 || !anyRecent) continue;
    out.push({
      id: `region-${label}`,
      category: 'balance',
      severity: 'info',
      title: `Llevas varios días sin trabajar ${label}`,
      message: 'Has seguido entrenando, pero no esta zona. Puede ser intencionado; si no, intenta repartir mejor la semana.',
      evidence: [`Última sesión con ${label}: hace ${days} días.`],
      priority: 45,
    });
  }
  return out;
};

/**
 * Recuperación: compara el tiempo desde el último estímulo de cada músculo con su ventana estimada
 * y con lo planificado para hoy. Lenguaje prudente: es una estimación, no un diagnóstico.
 */
export const recoveryRule: CoachRule = (ctx) => {
  const recentWindow = inRange(ctx, { from: addDaysKey(ctx.today, -4), to: ctx.today });
  const stats = muscleStats(recentWindow, ctx.effort);
  const energyByDate = new Map(completed(ctx).map((w) => [w.date, w.feedback?.energy ?? null]));
  const todaySessions = ctx.sessions.filter((s) => s.date === ctx.today && s.status === 'planned');
  const plannedToday = new Map<MuscleId, number>();
  for (const s of todaySessions) for (const [m, v] of plannedSetsByMuscle(s.exercises, s.groups, ctx.exerciseMap, ctx.effort.secondaryWeight)) plannedToday.set(m, (plannedToday.get(m) ?? 0) + v);

  const short = new Map<TrainingGroup, { hours: number; window: number; sets: number }>();
  for (const st of stats.values()) {
    if (!st.lastTrainedAt || st.lastSessionSets < 4) continue;
    const hours = hoursBetween(st.lastTrainedAt, ctx.now);
    const window = recoveryWindowHours(st.muscle, { sets: st.lastSessionSets, avgRir: st.lastSessionAvgRir, energy: energyByDate.get(st.lastTrained!) ?? null, multiplier: ctx.recoveryMultiplier });
    if (hours >= window) continue;
    if ((plannedToday.get(st.muscle) ?? 0) < 3) continue;
    const g = MUSCLE_GROUP[st.muscle];
    const prev = short.get(g);
    if (!prev || hours / window < prev.hours / prev.window) short.set(g, { hours: Math.round(hours), window, sets: st.lastSessionSets });
  }
  return [...short].map(([g, v]) => ({
    id: `recovery-${g}`,
    category: 'recovery',
    severity: 'warning',
    title: `Intervalo corto para ${groupName(g)}`,
    message: `Hoy tienes planificado ${groupName(g)} y el último estímulo fue hace ${v.hours} h. Los datos disponibles sugieren que conviene valorar un día adicional de recuperación o reducir el volumen.`,
    evidence: [
      `${v.sets} series en la última sesión de ${groupName(g)}.`,
      `Ventana orientativa estimada: ~${v.window} h (según tamaño del músculo, volumen, RIR y energía registrada).`,
    ],
    action: { label: 'Ver plan de hoy', to: '/plan' },
    priority: 80,
  }));
};

/** Trabajo intenso del mismo grupo en dos días consecutivos (últimos 7 días). */
export const consecutiveLoadRule: CoachRule = (ctx) => {
  const recent = completed(ctx).filter((w) => daysBetween(w.date, ctx.today) <= 7).sort((a, b) => a.date.localeCompare(b.date));
  const out = new Map<TrainingGroup, Insight>();
  for (let i = 1; i < recent.length; i++) {
    const a = recent[i - 1]!;
    const b = recent[i]!;
    if (daysBetween(a.date, b.date) !== 1) continue;
    const setsA = groupStats(muscleStats(inRange(ctx, { from: a.date, to: a.date }), ctx.effort));
    const setsB = groupStats(muscleStats(inRange(ctx, { from: b.date, to: b.date }), ctx.effort));
    for (const g of MUSCULAR_GROUPS) {
      const x = setsA.find((s) => s.group === g)!.workingSets;
      const y = setsB.find((s) => s.group === g)!.workingSets;
      if (x < 6 || y < 6) continue;
      const label = LOWER_BODY_GROUPS.includes(g) ? 'pierna' : groupName(g);
      out.set(g, {
        id: `consecutive-${g}-${b.date}`,
        category: 'recovery',
        severity: 'warning',
        title: `Has concentrado mucho trabajo de ${label} en días consecutivos`,
        message: 'El intervalo entre sesiones ha sido relativamente corto. Podrías acumular fatiga si repites este volumen.',
        evidence: [`${x} series el ${a.date.slice(8)}/${a.date.slice(5, 7)} y ${y} series el ${b.date.slice(8)}/${b.date.slice(5, 7)}.`],
        priority: 65,
      });
    }
  }
  return [...out.values()];
};

/** Progresión y estancamiento por ejercicio (solo comparaciones compatibles). */
export const progressionRule: CoachRule = (ctx) => {
  const out: Insight[] = [];
  const ids = new Set(ctx.exercises.filter((e) => e.snapshot.type === 'weight_reps').map((e) => e.exerciseId));
  for (const id of ids) {
    const pts = exerciseProgress(id, ctx).filter((p) => daysBetween(p.date, ctx.today) <= 56 && p.topWeightKg !== null);
    if (pts.length < 2) continue;
    const name = ctx.exercises.find((e) => e.exerciseId === id)!.snapshot.nameEs;
    const [prev, last] = [pts[pts.length - 2]!, pts[pts.length - 1]!];
    if (daysBetween(last.date, ctx.today) > 14) continue;
    const fmt = ctx.formatKg;
    if (last.topWeightKg === prev.topWeightKg && (last.topWeightReps ?? 0) > (prev.topWeightReps ?? 0)) {
      out.push({
        id: `prog-reps-${id}`,
        category: 'progression',
        severity: 'positive',
        title: `${name}: más repeticiones con la misma carga`,
        message: 'Has aumentado las repeticiones manteniendo la carga. Es una señal positiva de progresión.',
        evidence: [`${fmt(prev.topWeightKg!)} × ${prev.topWeightReps} → ${fmt(last.topWeightKg!)} × ${last.topWeightReps}.`],
        action: { label: 'Ver progresión', to: `/progreso/ejercicio/${id}` },
        priority: 55,
      });
      continue;
    }
    if ((last.topWeightKg ?? 0) > (prev.topWeightKg ?? 0) && (last.topWeightReps ?? 0) >= (prev.topWeightReps ?? 0)) {
      out.push({
        id: `prog-load-${id}`,
        category: 'progression',
        severity: 'positive',
        title: `${name}: más carga con las mismas repeticiones`,
        message: 'Has subido el peso sin perder repeticiones respecto a la sesión anterior.',
        evidence: [`${fmt(prev.topWeightKg!)} × ${prev.topWeightReps} → ${fmt(last.topWeightKg!)} × ${last.topWeightReps}.`],
        action: { label: 'Ver progresión', to: `/progreso/ejercicio/${id}` },
        priority: 55,
      });
      continue;
    }
    if (pts.length >= 4) {
      const window = pts.slice(-4);
      const firstBest = window[0]!.bestE1rm ?? 0;
      const bestAfter = Math.max(...window.slice(1).map((p) => p.bestE1rm ?? 0));
      const span = daysBetween(window[0]!.date, last.date);
      if (firstBest > 0 && bestAfter <= firstBest * 1.01 && span >= 14) {
        out.push({
          id: `stall-${id}`,
          category: 'progression',
          severity: 'info',
          title: `${name}: rendimiento estable en las últimas sesiones`,
          message: 'No se aprecia mejora en carga, repeticiones ni 1RM estimado. Puedes probar a variar el rango de repeticiones, ajustar el volumen o revisar el descanso.',
          evidence: [`4 sesiones en ${span} días; 1RM estimado entre ${fmt(Math.min(...window.map((p) => p.bestE1rm ?? Infinity)))} y ${fmt(Math.max(...window.map((p) => p.bestE1rm ?? 0)))} (estimación).`],
          action: { label: 'Ver progresión', to: `/progreso/ejercicio/${id}` },
          priority: 35,
        });
      }
    }
  }
  return out;
};

/** Sesiones saltadas o canceladas repetidamente (últimos 28 días). */
export const skippedRule: CoachRule = (ctx) => {
  const from = addDaysKey(ctx.today, -28);
  const missed = ctx.sessions.filter((s) => s.date >= from && s.date <= ctx.today && (s.status === 'skipped' || s.status === 'cancelled'));
  if (missed.length < 3) return [];
  const names = new Map<string, number>();
  for (const s of missed) names.set(s.name, (names.get(s.name) ?? 0) + 1);
  const top = [...names].sort((a, b) => b[1] - a[1])[0]!;
  return [
    {
      id: 'skipped',
      category: 'consistency',
      severity: 'warning',
      title: `Has saltado o cancelado ${missed.length} sesiones este mes`,
      message: 'Si se repite, quizá el plan no encaja con tu disponibilidad real. Puedes moverlas a otros días o regenerar el plan con el asistente.',
      evidence: [`${missed.length} sesiones saltadas o canceladas en los últimos 28 días.`, `La más afectada: «${top[0]}» (${top[1]} ${top[1] === 1 ? 'vez' : 'veces'}).`],
      action: { label: 'Ajustar plan', to: '/plan/asistente' },
      priority: 60,
    },
  ];
};

/** Volumen semanal alto en un grupo (series de trabajo en los últimos 7 días). */
export const highVolumeRule: CoachRule = (ctx) => {
  const g = groupStats(muscleStats(inRange(ctx, { from: addDaysKey(ctx.today, -6), to: ctx.today }), ctx.effort));
  return g
    .filter((x) => x.workingSets >= 24)
    .map((x) => ({
      id: `volume-${x.group}`,
      category: 'balance' as const,
      severity: 'warning' as const,
      title: `Volumen alto acumulado en ${groupName(x.group)}`,
      message: 'Llevas muchas series de este grupo en una semana. Si notas fatiga o rendimiento a la baja, considera reducirlo.',
      evidence: [`${x.workingSets} series de trabajo en los últimos 7 días (${x.sessions} sesiones).`],
      priority: 50,
    }));
};

/** Equilibrio empuje / tirón del tren superior (últimos 28 días). */
export const pushPullRule: CoachRule = (ctx) => {
  const s = muscleStats(inRange(ctx, { from: addDaysKey(ctx.today, -27), to: ctx.today }), ctx.effort);
  const push = (s.get('chest')?.workingSets ?? 0) + (s.get('front_delts')?.workingSets ?? 0) * 0.5;
  const pull = Math.max(s.get('lats')?.workingSets ?? 0, s.get('upper_back')?.workingSets ?? 0) + (s.get('rear_delts')?.workingSets ?? 0) * 0.5;
  if (push + pull < 20) return [];
  const ratio = pull > 0 ? push / pull : Infinity;
  if (ratio < 1.6 && ratio > 1 / 1.6) return [];
  const morePush = ratio >= 1.6;
  return [
    {
      id: 'push-pull',
      category: 'balance',
      severity: 'info',
      title: morePush ? 'Más empuje que tirón en el tren superior' : 'Más tirón que empuje en el tren superior',
      message: morePush ? 'Equilibrar con trabajo de espalda y deltoides posterior suele favorecer la salud del hombro.' : 'Podrías añadir algo de trabajo de pecho y hombro para equilibrar.',
      evidence: [`Últimos 28 días: ~${Math.round(push)} series de empuje frente a ~${Math.round(pull)} de tirón.`],
      priority: 30,
    },
  ];
};

/** Tendencia de frecuencia: últimas 3 semanas completas frente a las 3 anteriores. */
export const frequencyTrendRule: CoachRule = (ctx) => {
  const thisWeek = weekStartOf(ctx.today);
  const count = (from: string, to: string) => new Set(completed(ctx).filter((w) => w.date >= from && w.date <= to).map((w) => w.date)).size;
  const recent = count(addDaysKey(thisWeek, -21), addDaysKey(thisWeek, -1));
  const prior = count(addDaysKey(thisWeek, -42), addDaysKey(thisWeek, -22));
  if (prior >= 6 && recent <= prior * 0.6) {
    return [
      {
        id: 'freq-down',
        category: 'consistency',
        severity: 'warning',
        title: 'Tu frecuencia de entrenamiento ha disminuido',
        message: 'Has entrenado bastante menos durante las últimas tres semanas. Un plan más corto o con menos días puede ayudarte a recuperar la constancia.',
        evidence: [`${recent} días activos en las últimas 3 semanas frente a ${prior} en las 3 anteriores.`],
        action: { label: 'Revisar plan', to: '/plan' },
        priority: 58,
      },
    ];
  }
  if (prior >= 3 && recent >= prior * 1.4 && recent >= 6) {
    return [
      {
        id: 'freq-up',
        category: 'consistency',
        severity: 'positive',
        title: 'Estás entrenando con más constancia',
        message: 'Tu frecuencia ha aumentado respecto a las semanas anteriores. Recuerda mantener días de descanso.',
        evidence: [`${recent} días activos en las últimas 3 semanas frente a ${prior} en las 3 anteriores.`],
        priority: 30,
      },
    ];
  }
  return [];
};

/** Energía baja reportada de forma repetida. */
export const fatigueRule: CoachRule = (ctx) => {
  const last = completed(ctx)
    .filter((w) => w.feedback?.energy !== undefined && daysBetween(w.date, ctx.today) <= 14)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 3);
  if (last.length < 3) return [];
  const avg = last.reduce((a, w) => a + (w.feedback!.energy ?? 0), 0) / last.length;
  if (avg > 2.34) return [];
  return [
    {
      id: 'fatigue',
      category: 'recovery',
      severity: 'warning',
      title: 'Has reportado poca energía en tus últimas sesiones',
      message: 'Podrías estar acumulando fatiga. Valora una semana más ligera, dormir más o añadir un día de descanso.',
      evidence: [`Energía media de ${avg.toFixed(1).replace('.', ',')}/5 en los 3 últimos entrenamientos valorados.`],
      priority: 70,
    },
  ];
};

/** Récords recientes (últimos 7 días). */
export const recentRecordsRule: CoachRule = (ctx) => {
  const recent = ctx.records.filter((r) => daysBetween(r.achievedAt.slice(0, 10), ctx.today) <= 7);
  if (recent.length === 0) return [];
  const names = [...new Set(recent.map((r) => r.exerciseName))];
  return [
    {
      id: 'records-week',
      category: 'progression',
      severity: 'positive',
      title: recent.length === 1 ? 'Nuevo récord esta semana' : `${recent.length} récords esta semana`,
      message: 'Tu rendimiento ha superado tus mejores marcas registradas.',
      evidence: [`Ejercicios: ${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''}.`],
      action: { label: 'Ver progreso', to: '/progreso' },
      priority: 52,
    },
  ];
};

export const RULES: CoachRule[] = [
  recoveryRule,
  fatigueRule,
  consecutiveLoadRule,
  skippedRule,
  frequencyTrendRule,
  progressionRule,
  recentRecordsRule,
  highVolumeRule,
  neglectedGroupsRule,
  upperLowerRule,
  pushPullRule,
];
