import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowLeft, Lightbulb, Plus, RefreshCw, ArrowLeftRight, SlidersHorizontal, Trash2, WandSparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generatePlan, profileProblems, type PlanProposal, type ProposedSession } from '@/domain/planner/engine';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import { defaultPlannedExercise, estimateSessionMinutes } from '@/domain/planning';
import { EQUIPMENT, type Exercise, type MovementPattern, type PlanningProfile, type TrainingGroup, type TrainingObjective, type Weekday } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { createId } from '@/lib/id';
import { planService } from '@/services/planService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Badge, Button, Card, Chip, ChipGroup, Field, IconButton, NumberStepper, PageSkeleton, ProgressBar, SectionTitle, Select, Switch, TextArea } from '@/ui';
import { ExercisePicker } from '@/features/library/components/ExercisePicker';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { useExerciseMap, useExercises } from '@/features/library/hooks/useExercises';
import { usePreferences, useUpdatePreferences } from '@/features/profile/hooks/usePreferences';
import { useActivePlan } from '@/features/planner/hooks/usePlanner';
import { plannedSummary } from '@/features/planner/planText';

const OBJECTIVES: TrainingObjective[] = ['hypertrophy', 'strength', 'fat_loss', 'endurance', 'health', 'performance'];
const GROUPS = MUSCULAR_GROUPS;
const AVOIDABLE: MovementPattern[] = ['squat', 'hinge', 'lunge', 'vertical_push', 'horizontal_push', 'vertical_pull', 'horizontal_pull', 'carry'];
const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

function initialProfile(saved: PlanningProfile | undefined, experience: PlanningProfile['experience'], objectives: TrainingObjective[]): PlanningProfile {
  if (saved) return saved;
  return {
    daysPerWeek: 3,
    availableDays: [0, 2, 4],
    minutesPerDay: { 0: 60, 2: 60, 4: 60 },
    objectives: objectives.length ? objectives : ['hypertrophy'],
    priorityGroups: [],
    includedGroups: GROUPS.filter((g) => g !== 'forearms'),
    includeCardio: false,
    cardioSessions: 1,
    dedicatedCore: false,
    equipment: [...EQUIPMENT],
    preferredExerciseIds: [],
    dislikedExerciseIds: [],
    experience,
    avoidPatterns: [],
  };
}

export default function AssistantPage() {
  const prefs = usePreferences();
  const library = useExercises();
  if (!prefs || !library) return <PageSkeleton />;
  return <Assistant initial={initialProfile(prefs.planningProfile, prefs.experience, prefs.objectives)} library={library} />;
}

function Step({ question, hint, children }: { question: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-6 flex gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <WandSparkles className="size-4.5" aria-hidden />
        </span>
        <div>
          <h2 className="text-title font-bold text-text">{question}</h2>
          {hint ? <p className="mt-1 text-body text-text-2">{hint}</p> : null}
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </div>
  );
}

function Assistant({ initial, library }: { initial: PlanningProfile; library: Exercise[] }) {
  const navigate = useNavigate();
  const updatePrefs = useUpdatePreferences();
  const exerciseMap = useExerciseMap();
  const active = useActivePlan();
  const [profile, setProfile] = useState<PlanningProfile>(initial);
  const [step, setStep] = useState(0);
  const [sameTime, setSameTime] = useState(() => new Set(Object.values(initial.minutesPerDay)).size <= 1);
  const [proposal, setProposal] = useState<PlanProposal | null>(null);
  const [variant, setVariant] = useState(0);
  const [picker, setPicker] = useState<{ mode: 'prefer' | 'avoid' } | { mode: 'swap' | 'add'; session: number; key?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<PlanningProfile>) => setProfile((x) => ({ ...x, ...p }));

  const STEPS = 7;
  const problems = profileProblems(profile);

  const toggleDay = (d: Weekday) => {
    const days = profile.availableDays.includes(d) ? profile.availableDays.filter((x) => x !== d) : [...profile.availableDays, d].sort((a, b) => a - b);
    const minutes = { ...profile.minutesPerDay };
    if (!(d in minutes)) minutes[d] = Object.values(profile.minutesPerDay)[0] ?? 60;
    set({ availableDays: days as Weekday[], minutesPerDay: minutes, daysPerWeek: Math.min(Math.max(profile.daysPerWeek, 1), Math.max(days.length, 1)) });
  };

  const generate = (v: number) => {
    if (problems.length) {
      toast.error(problems[0]!);
      return;
    }
    setVariant(v);
    setProposal(generatePlan(profile, library, v));
    window.scrollTo({ top: 0 });
  };

  const updateSession = (i: number, fn: (s: ProposedSession) => ProposedSession) => {
    if (!proposal || !exerciseMap) return;
    const sessions = proposal.sessions.map((s, idx) => {
      if (idx !== i) return s;
      const next = fn(s);
      return { ...next, estimatedMin: estimateSessionMinutes(next.exercises, exerciseMap) };
    });
    setProposal({ ...proposal, sessions: sessions.sort((a, b) => a.weekday - b.weekday) });
  };

  const save = async () => {
    if (!proposal) return;
    if (active?.plan) {
      const ok = await confirmAction({
        title: 'Activar el nuevo plan',
        description: `Sustituirá a «${active.plan.name}» en las sesiones futuras aún no modificadas. Tu plan actual se conserva y podrás volver a activarlo.`,
        confirmLabel: 'Guardar y activar',
      });
      if (!ok) return;
    }
    setSaving(true);
    try {
      await updatePrefs({ planningProfile: profile });
      await planService.createPlan(
        { name: proposal.name, splitType: proposal.splitType, origin: 'assistant', explanation: proposal.explanation },
        proposal.sessions.map((s) => ({ weekday: s.weekday, name: s.name, kind: s.kind, groups: s.groups, exercises: s.exercises, estimatedMin: s.estimatedMin })),
      );
      toast.success('Plan guardado. Puedes editarlo como cualquier otro plan.');
      navigate('/plan', { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el plan');
      setSaving(false);
    }
  };

  const steps: ReactNode[] = [
    <Step key="days" question="¿Qué días puedes entrenar?" hint="Marca los días en los que normalmente tienes tiempo.">
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={profile.availableDays.includes(d)}
            onClick={() => toggleDay(d)}
            className={cn('flex h-14 flex-col items-center justify-center rounded-2xl border text-caption font-bold', profile.availableDays.includes(d) ? 'border-accent bg-accent text-accent-text' : 'border-border bg-surface text-text-2')}
          >
            {t.weekdaysShort[d]}
          </button>
        ))}
      </div>
      <Field label="¿Cuántos de esos días quieres entrenar?" hint="El asistente elegirá los mejores días para repartir la recuperación.">
        <NumberStepper label="días por semana" value={profile.daysPerWeek} min={1} max={Math.max(1, profile.availableDays.length)} onChange={(daysPerWeek) => set({ daysPerWeek })} suffix="días" />
      </Field>
    </Step>,
    <Step key="time" question="¿Cuánto tiempo tienes cada día?" hint="Incluye el calentamiento. Las sesiones se ajustarán a este tiempo.">
      <Card className="px-4">
        <Switch checked={sameTime} onChange={setSameTime} label="El mismo tiempo todos los días" />
      </Card>
      {sameTime ? (
        <NumberStepper
          label="minutos por sesión"
          suffix="min"
          step={5}
          min={20}
          max={180}
          value={profile.minutesPerDay[profile.availableDays[0] ?? 0] ?? 60}
          onChange={(v) => set({ minutesPerDay: Object.fromEntries(profile.availableDays.map((d) => [d, v])) })}
        />
      ) : (
        <div className="space-y-2.5">
          {profile.availableDays.map((d) => (
            <div key={d} className="grid grid-cols-[6rem_1fr] items-center gap-3">
              <span className="font-medium text-text">{t.weekdays[d]}</span>
              <NumberStepper label={`minutos el ${t.weekdays[d]}`} suffix="min" step={5} min={20} max={180} value={profile.minutesPerDay[d] ?? 60} onChange={(v) => set({ minutesPerDay: { ...profile.minutesPerDay, [d]: v } })} />
            </div>
          ))}
        </div>
      )}
    </Step>,
    <Step key="goals" question="¿Cuál es tu objetivo principal?">
      <ChipGroup options={OBJECTIVES.map((o) => ({ value: o, label: t.objectives[o] }))} value={profile.objectives} onChange={(objectives) => set({ objectives })} />
      <Field label="Tu experiencia">
        <Select value={profile.experience} onChange={(e) => set({ experience: e.target.value as PlanningProfile['experience'] })} aria-label="Experiencia">
          {(['beginner', 'intermediate', 'advanced'] as const).map((x) => (
            <option key={x} value={x}>
              {t.experience[x]}
            </option>
          ))}
        </Select>
      </Field>
    </Step>,
    <Step key="groups" question="¿Qué quieres trabajar?" hint="Desmarca lo que no quieras entrenar. Después, elige si algo es prioritario.">
      <Field label="Grupos a trabajar">
        <ChipGroup options={GROUPS.map((g) => ({ value: g, label: t.groups[g] }))} value={profile.includedGroups} onChange={(includedGroups) => set({ includedGroups, priorityGroups: profile.priorityGroups.filter((g) => includedGroups.includes(g)) })} />
      </Field>
      <Field label="Prioridades (opcional)" hint="Recibirán más frecuencia y volumen.">
        <ChipGroup options={profile.includedGroups.filter((g) => GROUPS.includes(g)).map((g) => ({ value: g, label: t.groups[g] }))} value={profile.priorityGroups} onChange={(priorityGroups: TrainingGroup[]) => set({ priorityGroups: priorityGroups.slice(0, 3) })} />
      </Field>
    </Step>,
    <Step key="cardio" question="¿Incluimos cardio y core?">
      <Card className="divide-y divide-border px-4">
        <Switch
          checked={profile.includeCardio}
          onChange={(includeCardio) => set({ includeCardio, includedGroups: includeCardio ? [...new Set([...profile.includedGroups, 'cardio' as TrainingGroup])] : profile.includedGroups.filter((g) => g !== 'cardio') })}
          label="Incluir cardio"
          description="En días libres o como bloque final si hay tiempo."
        />
        {profile.includeCardio ? (
          <div className="py-3">
            <NumberStepper label="sesiones de cardio" value={profile.cardioSessions} min={1} max={6} onChange={(cardioSessions) => set({ cardioSessions })} suffix="sesiones" />
          </div>
        ) : null}
        <Switch checked={profile.dedicatedCore} onChange={(dedicatedCore) => set({ dedicatedCore })} label="Trabajo de core específico" description="Añade bloques de abdominales y oblicuos." />
      </Card>
    </Step>,
    <Step key="equipment" question="¿Qué material tienes disponible?" hint="Solo se propondrán ejercicios que puedas hacer.">
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => set({ equipment: [...EQUIPMENT] })}>
          Gimnasio completo
        </Button>
        <Button size="sm" variant="secondary" onClick={() => set({ equipment: ['bodyweight', 'dumbbell', 'band'] })}>
          En casa
        </Button>
      </div>
      <ChipGroup options={EQUIPMENT.map((e) => ({ value: e, label: t.equipment[e] }))} value={profile.equipment} onChange={(equipment) => set({ equipment })} />
      {profile.equipment.length === 0 ? <p className="text-caption text-warning">Sin material seleccionado se considerará cualquier ejercicio.</p> : null}
    </Step>,
    <Step key="prefs" question="¿Preferencias o limitaciones?" hint="Opcional. Ayuda a ajustar la selección de ejercicios.">
      <ExerciseList title="Ejercicios que prefieres" ids={profile.preferredExerciseIds} map={exerciseMap} onRemove={(id) => set({ preferredExerciseIds: profile.preferredExerciseIds.filter((x) => x !== id) })} onAdd={() => setPicker({ mode: 'prefer' })} />
      <ExerciseList title="Ejercicios que no quieres hacer" ids={profile.dislikedExerciseIds} map={exerciseMap} onRemove={(id) => set({ dislikedExerciseIds: profile.dislikedExerciseIds.filter((x) => x !== id) })} onAdd={() => setPicker({ mode: 'avoid' })} />
      <Field label="Movimientos que debes evitar" hint="Por ejemplo, por una lesión o una molestia.">
        <ChipGroup options={AVOIDABLE.map((p) => ({ value: p, label: t.patterns[p] }))} value={profile.avoidPatterns} onChange={(avoidPatterns) => set({ avoidPatterns })} />
      </Field>
      <Field label="Otras restricciones (nota)" htmlFor="a-note" hint="Se guarda con tu perfil; el asistente no la interpreta automáticamente.">
        <TextArea id="a-note" rows={2} value={profile.constraintsNote ?? ''} onChange={(e) => set({ constraintsNote: e.target.value })} />
      </Field>
    </Step>,
  ];

  if (proposal) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-32 lg:px-0 lg:pt-8">
        <div className="mb-4 flex items-center justify-between">
          <Button variant="ghost" size="sm" icon={<SlidersHorizontal className="size-4" />} onClick={() => setProposal(null)}>
            Ajustar respuestas
          </Button>
          <Button variant="ghost" size="sm" icon={<RefreshCw className="size-4" />} onClick={() => generate(variant + 1)}>
            Regenerar
          </Button>
        </div>
        <Badge tone="accent">Propuesta · {proposal.score} puntos</Badge>
        <h1 className="mt-2 text-display font-bold text-text">{proposal.name}</h1>
        <p className="mt-1 text-body text-text-2">Revisa, ajusta y guarda. Después podrás editarlo como cualquier plan.</p>

        {proposal.warnings.length ? (
          <div className="mt-5 space-y-2">
            {proposal.warnings.map((w) => (
              <p key={w} className="flex gap-2 rounded-2xl bg-warning-soft px-3 py-2.5 text-caption text-text">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {w}
              </p>
            ))}
          </div>
        ) : null}

        <section className="mt-6">
          <SectionTitle>Por qué esta distribución</SectionTitle>
          <Card className="space-y-2.5 p-4">
            {proposal.explanation.map((line) => (
              <p key={line} className="flex gap-2.5 text-caption text-text">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                {line}
              </p>
            ))}
          </Card>
        </section>

        <section className="mt-6 space-y-3">
          <SectionTitle>Semana propuesta</SectionTitle>
          {proposal.sessions.map((s, i) => (
            <Card key={`${s.weekday}-${s.name}`} className="p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-text">{s.name}</p>
                  <p className="text-caption text-text-2">
                    {s.groups.map((g) => t.groups[g]).join(' · ')} · ~{s.estimatedMin} min
                    {s.estimatedMin > (profile.minutesPerDay[s.weekday] ?? 60) + 5 ? <span className="text-warning"> (supera tu tiempo)</span> : null}
                  </p>
                </div>
                <Select aria-label={`Día de ${s.name}`} value={s.weekday} onChange={(e) => updateSession(i, (x) => ({ ...x, weekday: Number(e.target.value) as Weekday }))} className="h-10 w-28 text-caption">
                  {WEEKDAYS.map((d) => (
                    <option key={d} value={d}>
                      {t.weekdays[d]}
                    </option>
                  ))}
                </Select>
              </div>
              <ul className="mt-3 space-y-1.5">
                {s.exercises.map((pe) => {
                  const ex = exerciseMap?.get(pe.exerciseId);
                  return (
                    <li key={pe.key} className="flex items-center gap-2.5">
                      {ex ? <ExerciseVisual exercise={ex} size="sm" /> : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-caption font-semibold text-text">{ex?.nameEs}</span>
                        <span className="tabular block text-micro text-text-3">{plannedSummary(pe, ex)}</span>
                      </span>
                      <IconButton label={`Cambiar ${ex?.nameEs ?? 'ejercicio'}`} size="sm" onClick={() => setPicker({ mode: 'swap', session: i, key: pe.key })}>
                        <ArrowLeftRight className="size-4" />
                      </IconButton>
                      <IconButton label={`Quitar ${ex?.nameEs ?? 'ejercicio'}`} size="sm" variant="danger" onClick={() => updateSession(i, (x) => ({ ...x, exercises: x.exercises.filter((e) => e.key !== pe.key) }))}>
                        <Trash2 className="size-4" />
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
              <Button size="sm" variant="ghost" className="mt-2" icon={<Plus className="size-4" />} onClick={() => setPicker({ mode: 'add', session: i })}>
                Añadir ejercicio
              </Button>
            </Card>
          ))}
        </section>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-elevated/90 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:left-[248px]">
          <div className="mx-auto max-w-2xl">
            <Button block size="lg" loading={saving} onClick={() => void save()}>
              Guardar plan
            </Button>
          </div>
        </div>

        <ExercisePicker
          open={picker?.mode === 'swap' || picker?.mode === 'add'}
          single
          title={picker?.mode === 'swap' ? 'Cambiar ejercicio' : 'Añadir ejercicio'}
          initialGroup={picker && 'session' in picker ? (proposal.sessions[picker.session]?.groups[0] ?? null) : null}
          onClose={() => setPicker(null)}
          onConfirm={([ex]) => {
            if (!ex || !picker || !('session' in picker)) return;
            const pe = defaultPlannedExercise(ex, createId(), profile.experience);
            updateSession(picker.session, (s) => ({
              ...s,
              exercises: picker.mode === 'swap' ? s.exercises.map((e) => (e.key === picker.key ? { ...pe, sets: e.sets } : e)) : [...s.exercises, pe],
            }));
            setPicker(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] lg:px-0 lg:pt-8">
      <div className="flex items-center gap-3">
        <IconButton label={step === 0 ? 'Salir del asistente' : 'Paso anterior'} onClick={() => (step === 0 ? navigate(-1) : setStep(step - 1))} className="-ml-2">
          {step === 0 ? <X className="size-5" /> : <ArrowLeft className="size-5" />}
        </IconButton>
        <ProgressBar value={step + 1} max={STEPS} label="Progreso del asistente" />
        <span className="tabular w-10 text-right text-caption font-semibold text-text-3">
          {step + 1}/{STEPS}
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="flex-1 pt-8 pb-32">
          {steps[step]}
        </motion.div>
      </AnimatePresence>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-elevated/90 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:left-[248px]">
        <div className="mx-auto max-w-xl">
          {step < STEPS - 1 ? (
            <Button block size="lg" disabled={step === 0 && profile.availableDays.length === 0} onClick={() => setStep(step + 1)}>
              Continuar
            </Button>
          ) : (
            <Button block size="lg" icon={<WandSparkles className="size-5" />} onClick={() => generate(0)}>
              Generar mi plan
            </Button>
          )}
        </div>
      </div>
      <ExercisePicker
        open={picker?.mode === 'prefer' || picker?.mode === 'avoid'}
        title={picker?.mode === 'avoid' ? 'Ejercicios a evitar' : 'Ejercicios preferidos'}
        onClose={() => setPicker(null)}
        onConfirm={(list) => {
          const ids = list.map((e) => e.id);
          if (picker?.mode === 'avoid') set({ dislikedExerciseIds: [...new Set([...profile.dislikedExerciseIds, ...ids])], preferredExerciseIds: profile.preferredExerciseIds.filter((x) => !ids.includes(x)) });
          else set({ preferredExerciseIds: [...new Set([...profile.preferredExerciseIds, ...ids])], dislikedExerciseIds: profile.dislikedExerciseIds.filter((x) => !ids.includes(x)) });
          setPicker(null);
        }}
      />
    </div>
  );
}

function ExerciseList({ title, ids, map, onRemove, onAdd }: { title: string; ids: string[]; map: Map<string, Exercise> | undefined; onRemove: (id: string) => void; onAdd: () => void }) {
  return (
    <Field label={title}>
      <div className="flex flex-wrap gap-2">
        {ids.map((id) => (
          <Chip key={id} selected onClick={() => onRemove(id)} icon={<X className="size-3.5" />}>
            {map?.get(id)?.nameEs ?? id}
          </Chip>
        ))}
        <Chip onClick={onAdd} icon={<Plus className="size-3.5" />}>
          Añadir
        </Chip>
      </div>
    </Field>
  );
}
