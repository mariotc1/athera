import { useState } from 'react';
import { Check, Dumbbell, HeartPulse, Plus, Target } from 'lucide-react';
import { todayKey, weekStartOf } from '@/domain/dates';
import { goalLabel, weeklyGoalProgress, type GoalProgress } from '@/domain/goals';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import { customGoals, MAX_CUSTOM_GOALS } from '@/domain/weekRings';
import type { GoalType, TrainingGroup, WeeklyGoal } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { gamificationService } from '@/services/gamificationService';
import { confirmAction, toast } from '@/stores/uiStore';
import { AtlasTip, Button, Chip, HeroGlow, InlineStepper, PageHeader, PageSkeleton, Sheet } from '@/ui';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { useActivePlan, useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { WeekRings, WeekRingsInfo } from '@/features/home/components/WeekRings';
import { useWeekRings } from '@/features/home/hooks/useHome';
import { usePreferences, useUpdatePreferences } from './hooks/usePreferences';

const KINDS: { type: Exclude<GoalType, 'active_days'>; icon: typeof Target; title: string; hint: string }[] = [
  { type: 'strength_sessions', icon: Dumbbell, title: 'Sesiones de fuerza', hint: 'Por ejemplo, 3 a la semana' },
  { type: 'cardio_sessions', icon: HeartPulse, title: 'Sesiones de cardio', hint: 'Por ejemplo, 2 a la semana' },
  { type: 'group_sessions', icon: Target, title: 'Un músculo', hint: 'Por ejemplo, pierna 2 días' },
];

const GROUPS: TrainingGroup[] = MUSCULAR_GROUPS.filter((g) => g !== 'forearms');

function GoalRow({ p, onClick }: { p: GoalProgress; onClick: () => void }) {
  const pct = Math.min(1, p.current / p.target);
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-surface-2">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', p.met ? 'bg-[var(--ring-sets)] text-[#08151a]' : 'bg-surface-2 text-text-3')}>
        {p.met ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <span className="text-caption font-bold tabular">{p.current}</span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text first-letter:uppercase">{p.label}</span>
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2">
          <span className="block h-full rounded-full bg-[var(--ring-sets)]" style={{ width: `${pct * 100}%` }} />
        </span>
      </span>
      <span className="shrink-0 text-caption font-semibold text-text-2 tabular">
        {Math.min(p.current, p.target)}/{p.target}
      </span>
    </button>
  );
}

/**
 * Tus objetivos de la semana: los tres anillos en grande, los dos fijos (días, que ajustas, y
 * minutos, que salen de tu plan) y hasta cuatro objetivos propios con su progreso. Si alguno se
 * escapa, Atlas lo dice en el resumen del domingo.
 */
export default function GoalsPage() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const data = useTrainingData();
  const active = useActivePlan();
  const weekStart = weekStartOf(todayKey());
  const sessions = useWeekSessions(weekStart);
  const rings = useWeekRings(prefs, weekStart, sessions);
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState<Exclude<GoalType, 'active_days'>>('strength_sessions');
  const [target, setTarget] = useState(2);
  const [group, setGroup] = useState<TrainingGroup>('quads');
  const [editing, setEditing] = useState<WeeklyGoal | null>(null);
  if (!prefs || !data || !rings || !active) return <PageSkeleton />;

  const goals = customGoals(data.goals);
  const progress = weeklyGoalProgress(goals, weekStart, data);
  const minutes = rings.find((r) => r.key === 'minutes')!;
  const add = async () => {
    try {
      await gamificationService.addGoal(type, target, type === 'group_sessions' ? group : undefined);
      setAdding(false);
      toast.success('Objetivo añadido');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo añadir');
    }
  };

  return (
    <div className="relative">
      <HeroGlow height={320} />
      <div className="relative pb-6">
        <PageHeader
          back
          eyebrow={
            <span className="inline-flex items-center gap-2.5">
              Esta semana
              <WeekRingsInfo rings={rings} />
            </span>
          }
          title="Tus objetivos"
        />
        <div className="space-y-6 px-5 lg:max-w-2xl lg:px-0">
          <WeekRings rings={rings} link={false} />

          <section aria-label="Fijos">
            <h2 className="mb-2 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Fijos</h2>
            <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-surface/70">
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold" style={{ color: 'var(--ring-days)' }}>Días a la semana</span>
                  <span className="block text-caption text-text-2">Tu racha cuenta las semanas que lo cumples.</span>
                </span>
                <InlineStepper label="días a la semana" unit="días" value={prefs.weeklyActiveTarget} min={1} max={7} onChange={(weeklyActiveTarget) => void update({ weeklyActiveTarget })} />
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold" style={{ color: 'var(--ring-minutes)' }}>Minutos a la semana</span>
                  <span className="block text-caption text-text-2">
                    {minutes.targetSource === 'manual' ? (
                      <button type="button" onClick={() => void update({ weeklyMinutesTarget: null })} className="font-semibold text-accent">
                        Volver a los de tu plan
                      </button>
                    ) : minutes.targetSource === 'plan' ? (
                      'Según tu plan. Cámbialo si te viene mejor otro.'
                    ) : minutes.targetSource === 'profile' ? (
                      'Según tu tiempo por sesión. Cámbialo si quieres.'
                    ) : (
                      'Ponte un objetivo de minutos.'
                    )}
                  </span>
                </span>
                <InlineStepper
                  label="minutos a la semana"
                  unit="min"
                  value={minutes.target ?? prefs.weeklyActiveTarget * 45}
                  step={15}
                  min={30}
                  max={1200}
                  onChange={(weeklyMinutesTarget) => void update({ weeklyMinutesTarget })}
                />
              </div>
            </div>
          </section>

          <section aria-label="Tus objetivos">
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="text-micro font-semibold tracking-[0.14em] uppercase" style={{ color: 'var(--ring-sets)' }}>
                Tuyos · {goals.length}/{MAX_CUSTOM_GOALS}
              </h2>
              {goals.length < MAX_CUSTOM_GOALS ? (
                <button type="button" onClick={() => setAdding(true)} className="flex min-h-9 items-center gap-1 text-caption font-semibold text-accent">
                  <Plus className="size-4" aria-hidden /> Añadir
                </button>
              ) : null}
            </div>
            {progress.length ? (
              <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-surface/70">
                {progress.map((p) => (
                  <GoalRow key={p.goal.id} p={p} onClick={() => setEditing(p.goal)} />
                ))}
              </div>
            ) : (
              <button type="button" onClick={() => setAdding(true)} className="flex w-full flex-col items-center gap-1 rounded-[24px] border-2 border-dashed border-border px-4 py-6 text-center active:bg-surface-2">
                <Plus className="size-5 text-accent" aria-hidden />
                <span className="font-semibold text-text">Añade tu primer objetivo</span>
                <span className="text-caption text-text-2">Dos días de pierna, tres de fuerza, dos de cardio…</span>
              </button>
            )}
          </section>

          <AtlasTip>Si alguno se te escapa, te lo digo en tu resumen del domingo. Cumplirlos todos suma para la medalla Semanas perfectas.</AtlasTip>
        </div>
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Nuevo objetivo" footer={<Button block size="lg" onClick={() => void add()}>Añadir objetivo</Button>}>
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo de objetivo">
            {KINDS.map((k) => (
              <button
                key={k.type}
                type="button"
                role="radio"
                aria-checked={type === k.type}
                onClick={() => setType(k.type)}
                className={cn('flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-[18px] border p-2 text-center', type === k.type ? 'border-accent bg-accent-soft' : 'border-border bg-surface/70')}
              >
                <k.icon className={cn('size-5', type === k.type ? 'text-accent' : 'text-text-2')} aria-hidden />
                <span className="text-caption leading-tight font-semibold text-text">{k.title}</span>
              </button>
            ))}
          </div>
          {type === 'group_sessions' ? (
            <div className="flex flex-wrap gap-2">
              {GROUPS.map((g) => (
                <Chip key={g} selected={group === g} onClick={() => setGroup(g)}>
                  {t.groups[g]}
                </Chip>
              ))}
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-text">{type === 'group_sessions' ? 'Días a la semana' : 'Sesiones a la semana'}</span>
            <InlineStepper label="veces por semana" value={target} min={1} max={7} onChange={setTarget} />
          </div>
          <p className="text-caption text-text-2">
            Objetivo: <span className="font-semibold text-text">{goalLabel({ id: '', type, target, group: type === 'group_sessions' ? group : undefined, active: true, createdAt: '' })}</span> a la semana.
          </p>
        </div>
      </Sheet>

      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing ? goalLabel(editing) : ''}>
        {editing ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-text">Veces por semana</span>
              <InlineStepper
                label="veces por semana"
                value={editing.target}
                min={1}
                max={7}
                onChange={(v) => {
                  void gamificationService.updateGoalTarget(editing.id, v);
                  setEditing({ ...editing, target: v });
                }}
              />
            </div>
            <Button
              variant="danger"
              block
              onClick={async () => {
                if (!(await confirmAction({ title: '¿Quitar este objetivo?', confirmLabel: 'Quitar', destructive: true }))) return;
                await gamificationService.deleteGoal(editing.id);
                setEditing(null);
              }}
            >
              Quitar objetivo
            </Button>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
