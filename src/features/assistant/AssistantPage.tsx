import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { WandSparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generatePlan, profileProblems, type PlanProposal, type ProposedSession } from '@/domain/planner/engine';
import { placeOf } from '@/domain/planner/assistantProfile';
import { defaultPlanningProfile } from '@/domain/onboarding';
import { defaultPlannedExercise, estimateSessionMinutes } from '@/domain/planning';
import type { Exercise, PlanningProfile } from '@/domain/types';
import { createId } from '@/lib/id';
import { haptic } from '@/lib/haptics';
import { planService } from '@/services/planService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Button, IconButton, PageSkeleton } from '@/ui';
import { ExercisePicker } from '@/features/library/components/ExercisePicker';
import { useExerciseMap, useExercises } from '@/features/library/hooks/useExercises';
import { usePreferences, useUpdatePreferences } from '@/features/profile/hooks/usePreferences';
import { useActivePlan } from '@/features/planner/hooks/usePlanner';
import { StepFooter, StepTopBar } from '@/features/onboarding/components/StepLayout';
import { AtlasAsks } from './components/AtlasSays';
import { BuildingPlan } from './components/BuildingPlan';
import { PlanResult } from './components/PlanResult';
import { CardioStep, DaysStep, FocusStep, GoalStep, LimitsStep, PlaceStep, TimeStep } from './components/Steps';

/** Las siete preguntas: lo que pregunta Atlas y el componente que responde. */
const QUESTIONS = [
  '¿Qué quieres conseguir?',
  '¿Qué días vas a entrenar?',
  '¿Cuánto tiempo tienes por sesión?',
  '¿Dónde entrenas?',
  '¿Quieres darle más a algún músculo?',
  '¿Metemos cardio?',
  '¿Algo que deba tener en cuenta?',
] as const;

export default function AssistantPage() {
  const prefs = usePreferences();
  const library = useExercises();
  if (!prefs || !library) return <PageSkeleton />;
  // Lo que ya contó en el onboarding llega respondido: nunca se pregunta dos veces.
  const saved = prefs.planningProfile ?? defaultPlanningProfile({ experience: prefs.experience, objectives: prefs.objectives });
  return <Assistant initial={{ ...saved, objectives: saved.objectives.slice(0, 1) }} library={library} />;
}

type Phase = 'questions' | 'building' | 'result';
type Picker = { mode: 'avoid' } | { mode: 'swap' | 'add'; session: number; key?: string } | null;

function Assistant({ initial, library }: { initial: PlanningProfile; library: Exercise[] }) {
  const navigate = useNavigate();
  const updatePrefs = useUpdatePreferences();
  const exerciseMap = useExerciseMap();
  const active = useActivePlan();
  const [profile, setProfile] = useState<PlanningProfile>(initial);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [phase, setPhase] = useState<Phase>('questions');
  const [proposal, setProposal] = useState<PlanProposal | null>(null);
  const [variant, setVariant] = useState(0);
  const [picker, setPicker] = useState<Picker>(null);
  const [saving, setSaving] = useState(false);

  const last = QUESTIONS.length - 1;
  const blocked = (step === 1 && profile.availableDays.length === 0) || (step === 3 && placeOf(profile.equipment) === null && profile.equipment.length === 0);

  const go = (next: number) => {
    setDir(next > step ? 1 : -1);
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const build = (v: number) => {
    const problems = profileProblems(profile);
    if (problems.length) {
      toast.error(problems[0]!);
      return;
    }
    haptic('medium');
    setVariant(v);
    setProposal(generatePlan(profile, library, v));
    setPhase('building');
  };
  const onBuilt = useCallback(() => {
    haptic('success');
    setPhase('result');
    window.scrollTo({ top: 0 });
  }, []);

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
        title: 'Activar tu nueva semana',
        description: `Sustituirá a «${active.plan.name}» en las sesiones futuras que no hayas cambiado. El plan anterior se conserva y podrás volver a él.`,
        confirmLabel: 'Guardar y activar',
      });
      if (!ok) return;
    }
    setSaving(true);
    try {
      // Lo que Atlas acaba de preguntar pasa a ser tu perfil (objetivos, nivel y días de tu racha).
      await updatePrefs({ planningProfile: profile, objectives: profile.objectives, experience: profile.experience, weeklyActiveTarget: profile.daysPerWeek });
      await planService.createPlan(
        { name: proposal.name, splitType: proposal.splitType, origin: 'assistant', explanation: proposal.explanation },
        proposal.sessions.map((s) => ({ weekday: s.weekday, name: s.name, kind: s.kind, groups: s.groups, exercises: s.exercises, estimatedMin: s.estimatedMin })),
      );
      haptic('success');
      toast.success('Semana guardada. Puedes cambiar cualquier sesión desde Plan.');
      navigate('/plan', { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el plan');
      setSaving(false);
    }
  };

  const pickerNode = (
    <ExercisePicker
      open={picker !== null}
      single={picker?.mode !== 'avoid'}
      title={picker?.mode === 'avoid' ? 'Ejercicios que no quieres' : picker?.mode === 'swap' ? 'Cambiar ejercicio' : 'Añadir ejercicio'}
      initialGroup={picker && 'session' in picker ? (proposal?.sessions[picker.session]?.groups[0] ?? null) : null}
      onClose={() => setPicker(null)}
      onConfirm={(list) => {
        if (picker?.mode === 'avoid') {
          const ids = list.map((e) => e.id);
          setProfile({ ...profile, dislikedExerciseIds: [...new Set([...profile.dislikedExerciseIds, ...ids])], preferredExerciseIds: profile.preferredExerciseIds.filter((x) => !ids.includes(x)) });
        } else if (picker && 'session' in picker && list[0]) {
          const pe = defaultPlannedExercise(list[0], createId(), profile.experience);
          updateSession(picker.session, (s) => ({
            ...s,
            exercises: picker.mode === 'swap' ? s.exercises.map((e) => (e.key === picker.key ? { ...pe, sets: e.sets } : e)) : [...s.exercises, pe],
          }));
        }
        setPicker(null);
      }}
    />
  );

  if (phase === 'building' && proposal) return <BuildingPlan key={variant} proposal={proposal} profile={profile} onDone={onBuilt} />;

  if (phase === 'result' && proposal) {
    return (
      <>
        <PlanResult
          proposal={proposal}
          profile={profile}
          exerciseMap={exerciseMap}
          onUpdateSession={updateSession}
          onSwap={(session, key) => setPicker({ mode: 'swap', session, key })}
          onAdd={(session) => setPicker({ mode: 'add', session })}
          onRegenerate={() => build(variant + 1)}
          onBack={() => setPhase('questions')}
          onSave={() => void save()}
          saving={saving}
        />
        {pickerNode}
      </>
    );
  }

  const stepProps = { profile, onChange: setProfile };
  const steps = [
    <GoalStep key="goal" {...stepProps} />,
    <DaysStep key="days" {...stepProps} />,
    <TimeStep key="time" {...stepProps} />,
    <PlaceStep key="place" {...stepProps} />,
    <FocusStep key="focus" {...stepProps} />,
    <CardioStep key="cardio" {...stepProps} />,
    <LimitsStep key="limits" {...stepProps} onPickAvoid={() => setPicker({ mode: 'avoid' })} exerciseName={(id) => exerciseMap?.get(id)?.nameEs} />,
  ];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-hidden px-6 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <StepTopBar
        onBack={step > 0 ? () => go(step - 1) : undefined}
        progress={{ current: step + 1, total: QUESTIONS.length }}
        trailing={
          <IconButton label="Salir del asistente" onClick={() => navigate(-1)} className="-mr-2.5">
            <X className="size-5" />
          </IconButton>
        }
      />
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div
          key={step}
          custom={dir}
          initial={{ opacity: 0, x: 28 * dir }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -28 * dir }}
          transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
          className="flex-1 pt-5"
        >
          <AtlasAsks>{QUESTIONS[step]!}</AtlasAsks>
          <div className="mt-6">{steps[step]}</div>
        </motion.div>
      </AnimatePresence>
      <StepFooter>
        {step < last ? (
          <Button block size="lg" disabled={blocked} onClick={() => go(step + 1)}>
            Continuar
          </Button>
        ) : (
          <Button block size="lg" icon={<WandSparkles className="size-5" />} onClick={() => build(0)}>
            Crear mi semana
          </Button>
        )}
      </StepFooter>
      {pickerNode}
    </div>
  );
}
