/**
 * Historial sintético y creíble para grabar los vídeos (nunca datos reales de nadie): cuatro
 * semanas de empuje / tirón / pierna / torso con progresión semanal, pirámides y RIR en las series
 * duras, y un día de pierna exigente ayer. Escribe footage/seed-backup.json (formato de copia de ATHÉRA).
 *
 * Uso (desde la raíz del repo): npx tsx video/seed.ts
 */
import { writeFileSync } from 'node:fs';
import { LIBRARY_EXERCISES } from '../src/db/seed/exercises';
import type { Exercise, ExerciseSnapshot } from '../src/domain/types';

const snapshotOf = (e: Exercise): ExerciseSnapshot => ({ nameEs: e.nameEs, primaryMuscles: e.primaryMuscles, secondaryMuscles: e.secondaryMuscles, category: e.category, equipment: e.equipment, type: e.type });
const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => keyOf(new Date());
const addDaysKey = (k: string, n: number) => {
  const d = new Date(`${k}T12:00:00`);
  d.setDate(d.getDate() + n);
  return keyOf(d);
};
const lib = new Map(LIBRARY_EXERCISES.map((e) => [e.id, { ...e, source: 'library', archived: false, createdAt: '', updatedAt: '' } as Exercise]));
const today = todayKey();
let seq = 0;
const id = (p: string) => `vid-${p}-${++seq}`;

type Block = [exerciseId: string, startKg: number | null, reps: number[], weeklyKg: number];
const DAYS: Record<string, { name: string; blocks: Block[] }> = {
  push: { name: 'Empuje', blocks: [['bench-press-barbell', 70, [10, 8, 6, 6], 2.5], ['incline-press-dumbbell', 26, [10, 9, 8], 1], ['shoulder-press-dumbbell', 22, [10, 9, 8], 1], ['lateral-raise-dumbbell', 10, [15, 12, 12], 0.5], ['triceps-pushdown', 30, [12, 10, 10], 2.5]] },
  pull: { name: 'Tirón', blocks: [['pull-up', null, [10, 9, 8], 0], ['barbell-row', 65, [10, 8, 8], 2.5], ['lat-pulldown', 60, [12, 10, 10], 2.5], ['rear-delt-fly-dumbbell', 9, [15, 12, 12], 0.5], ['barbell-curl', 32.5, [10, 9, 8], 1.25], ['hammer-curl', 14, [12, 10, 10], 1]] },
  legs: { name: 'Pierna', blocks: [['back-squat', 90, [8, 6, 6, 5], 2.5], ['leg-press', 160, [12, 10, 10], 10], ['leg-extension', 55, [12, 10, 10], 2.5], ['lying-leg-curl', 45, [12, 10, 10], 2.5], ['romanian-deadlift', 80, [10, 8, 8], 2.5], ['standing-calf-raise', 70, [15, 12, 12], 5]] },
  upper: { name: 'Torso', blocks: [['bench-press-dumbbell', 30, [10, 9, 8], 1], ['seated-cable-row', 60, [12, 10, 10], 2.5], ['arnold-press', 18, [10, 9, 8], 1], ['cable-fly', 15, [15, 12, 12], 1.25], ['ez-bar-curl', 30, [10, 9, 8], 1.25], ['rope-pushdown', 25, [12, 10, 10], 2.5]] },
};

const workouts: object[] = [];
const workoutExercises: object[] = [];
const exerciseSets: object[] = [];

function addWorkout(day: keyof typeof DAYS, date: string, week: number, opts: { hard?: boolean; start?: string } = {}) {
  const w = DAYS[day]!;
  const wid = id('w');
  const startedAt = new Date(`${date}T${opts.start ?? '18:30'}:00`);
  let t = startedAt.getTime();
  w.blocks.forEach(([exId, kg, reps, inc], order) => {
    const ex = lib.get(exId);
    if (!ex) throw new Error(`Falta ${exId}`);
    const weid = id('we');
    workoutExercises.push({ id: weid, workoutId: wid, exerciseId: exId, order, snapshot: snapshotOf(ex), restSec: ex.defaultRestSec, createdAt: startedAt.toISOString() });
    reps.forEach((r, i) => {
      t += (ex.defaultRestSec + 45) * 1000;
      const last = i === reps.length - 1;
      // Pirámide: sube el peso en las series pesadas; progresión semanal; última serie apretada.
      const base = kg === null ? null : kg + inc * week;
      const weight = base === null ? null : Math.round((base + (r <= 6 ? inc * 2 : 0)) * 4) / 4;
      const reps2 = kg === null ? r + Math.floor(week / 2) : r + (last && opts.hard ? 1 : 0);
      exerciseSets.push({
        id: id('s'), workoutId: wid, workoutExerciseId: weid, exerciseId: exId, order: i, type: 'working',
        weightKg: weight, reps: reps2, rir: last ? (opts.hard ? 0 : 1) : i === 0 ? 3 : 2, rpe: null, durationSec: null,
        completed: true, completedAt: new Date(t).toISOString(),
      });
    });
  });
  const endedAt = new Date(t + 4 * 60_000);
  workouts.push({
    id: wid, name: w.name, date, status: 'completed', kind: 'strength', startedAt: startedAt.toISOString(), endedAt: endedAt.toISOString(),
    durationSec: Math.round((endedAt.getTime() - startedAt.getTime()) / 1000), feedback: { energy: opts.hard ? 3 : 4 }, loggedAfter: true,
    createdAt: startedAt.toISOString(), updatedAt: endedAt.toISOString(),
  });
}

// Cuatro semanas atrás, de lunes a jueves, y la semana actual hasta ayer (pierna dura).
const weekday = (new Date(`${today}T12:00:00`).getDay() + 6) % 7;
const thisMonday = addDaysKey(today, -weekday);
for (let w = 0; w < 4; w++) {
  const monday = addDaysKey(thisMonday, -7 * (4 - w));
  addWorkout('push', monday, w);
  addWorkout('pull', addDaysKey(monday, 1), w);
  addWorkout('legs', addDaysKey(monday, 3), w);
  addWorkout('upper', addDaysKey(monday, 5), w, { start: '11:00' });
}
const yesterday = addDaysKey(today, -1);
if (weekday >= 3) addWorkout('push', addDaysKey(yesterday, -2), 4);
addWorkout('legs', yesterday, 4, { hard: true });

const backup = {
  format: 'athera-backup', formatVersion: 1, schemaVersion: 2, exportedAt: new Date().toISOString(),
  app: { name: 'ATHÉRA', version: 'video' },
  tables: { workouts, workoutExercises, exerciseSets },
};
writeFileSync(new URL('./footage/seed-backup.json', import.meta.url), JSON.stringify(backup));
console.log(`${workouts.length} entrenos · ${exerciseSets.length} series → video/footage/seed-backup.json`);
