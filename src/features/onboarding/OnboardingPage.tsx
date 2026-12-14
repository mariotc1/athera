import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Activity, BicepsFlexed, CalendarDays, Dumbbell, Eye, Flame, HeartPulse, Lock, Mountain, Sprout, Trophy, WandSparkles, Zap, type LucideIcon } from 'lucide-react';
import type { BodyFigure, ExperienceLevel, TrainingObjective, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { onboardingService, type OnboardingStart } from '@/services/onboardingService';
import { toast, useUiStore } from '@/stores/uiStore';
import { Button, Segmented, TextInput } from '@/ui';
import { LogoMark, Wordmark } from '@/ui/Logo';
import { Mascot, MascotBubble, MASCOT_NAME } from '@/ui/Mascot';
import { ChoiceCard, StepFooter, StepTitle, StepTopBar } from './components/StepLayout';
import { TrySetDemo } from './components/TrySetDemo';
import { ValueSlides } from './components/ValueSlides';

type Step = 'welcome' | 'value' | 'name' | 'goal' | 'level' | 'week' | 'try' | 'ready';
const ORDER: Step[] = ['welcome', 'value', 'name', 'goal', 'level', 'week', 'try', 'ready'];
/** Pasos con barra de progreso (las preguntas y la prueba). */
const QUESTION_STEPS: Step[] = ['name', 'goal', 'level', 'week', 'try'];

const GOALS: { value: TrainingObjective; icon: LucideIcon }[] = [
  { value: 'hypertrophy', icon: BicepsFlexed },
  { value: 'strength', icon: Dumbbell },
  { value: 'fat_loss', icon: Flame },
  { value: 'health', icon: HeartPulse },
  { value: 'endurance', icon: Activity },
  { value: 'performance', icon: Trophy },
];

const LEVELS: { value: ExperienceLevel; icon: LucideIcon; title: string; description: string }[] = [
  { value: 'beginner', icon: Sprout, title: 'Estoy empezando', description: 'O vuelvo después de un parón largo.' },
  { value: 'intermediate', icon: Zap, title: 'Entreno con regularidad', description: 'Conozco los ejercicios básicos.' },
  { value: 'advanced', icon: Mountain, title: 'Llevo años entrenando', description: 'Controlo técnica, cargas y descansos.' },
];

const SESSION_MINUTES = ['30', '45', '60', '90'] as const;

function daysTip(days: number): string {
  if (days <= 2) return 'Ideal para empezar y crear el hábito.';
  if (days <= 4) return 'Buen equilibrio entre trabajo y descanso.';
  if (days <= 6) return 'Ambicioso. Repartiré bien la carga y los descansos.';
  return 'Incluiré días suaves: descansar también es progresar.';
}

export default function OnboardingPage() {
  const [step, setStep] = useState<Step>('welcome');
  const [direction, setDirection] = useState(1);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [figure, setFigure] = useState<BodyFigure>('male');
  const [objectives, setObjectives] = useState<TrainingObjective[]>([]);
  const [experience, setExperience] = useState<ExperienceLevel | null>(null);
  const [days, setDays] = useState(3);
  const [minutes, setMinutes] = useState<(typeof SESSION_MINUTES)[number]>('60');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState<OnboardingStart | null>(null);
  const setPostOnboardingPath = useUiStore((s) => s.setPostOnboardingPath);

  const firstName = name.trim().split(/\s+/)[0] ?? '';
  const goTo = (next: Step) => {
    setDirection(ORDER.indexOf(next) >= ORDER.indexOf(step) ? 1 : -1);
    setStep(next);
  };
  const next = () => goTo(ORDER[ORDER.indexOf(step) + 1]!);
  const back = () => goTo(ORDER[ORDER.indexOf(step) - 1]!);
  const progress = QUESTION_STEPS.includes(step) ? { current: QUESTION_STEPS.indexOf(step) + 1, total: QUESTION_STEPS.length } : undefined;

  const toggleGoal = (goal: TrainingObjective) => {
    haptic('light');
    setObjectives((cur) => (cur.includes(goal) ? cur.filter((g) => g !== goal) : [...cur, goal]));
  };

  const chooseLevel = (level: ExperienceLevel) => {
    haptic('light');
    setExperience(level);
    // Respuesta única: avanza sola tras un instante para confirmar visualmente la elección.
    window.setTimeout(() => goTo('week'), 260);
  };

  const finish = async (start: OnboardingStart) => {
    setBusy(start);
    setPostOnboardingPath(start === 'assistant' ? '/plan/asistente' : '/');
    try {
      await onboardingService.complete(
        {
          displayName: name,
          weightUnit: unit,
          bodyFigure: figure,
          objectives,
          experience: experience ?? 'beginner',
          daysPerWeek: days,
          minutesPerSession: Number(minutes),
        },
        start,
      );
      if (start === 'demo') toast.info('Plan de ejemplo cargado. Lo verás marcado como «Ejemplo».');
      // La puerta de onboarding navega en cuanto las preferencias reflejan el cambio.
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-hidden px-6 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      {step === 'value' ? (
        <ValueSlides onBack={back} onDone={next} />
      ) : (
        <>
          {step !== 'welcome' ? <StepTopBar onBack={back} progress={progress} /> : null}
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: direction * 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -32 }}
              transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
              className="flex flex-1 flex-col"
            >
              {step === 'welcome' ? (
                <>
                  <div className="flex items-center gap-2.5 pt-3">
                    <LogoMark className="size-8" />
                    <Wordmark className="text-[0.95rem]" />
                  </div>
                  <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                    <div className="relative isolate">
                      <div className="absolute inset-0 -z-10 scale-125 rounded-full bg-accent/25 blur-3xl" aria-hidden />
                      <Mascot mood="happy" className="size-40" />
                    </div>
                    <h1 className="mt-10 text-[2.5rem] leading-[1.02] font-bold tracking-[-0.045em] text-text">
                      Entrena con
                      <br />
                      <span className="text-accent">propósito.</span>
                    </h1>
                    <p className="mt-4 max-w-[19rem] text-headline text-text-2">Planifica, apunta y mira cómo avanzas. Sin complicaciones.</p>
                  </div>
                  <StepFooter>
                    <Button size="lg" block onClick={next}>
                      Empezar
                    </Button>
                    <p className="flex items-center justify-center gap-1.5 pt-1 text-caption text-text-3">
                      <Lock className="size-3.5" aria-hidden />
                      Sin cuentas. Tus datos se quedan en tu dispositivo.
                    </p>
                  </StepFooter>
                </>
              ) : null}

              {step === 'name' ? (
                <>
                  <MascotBubble mood="happy" className="mt-6">
                    ¡Hola! Soy {MASCOT_NAME}, tu coach. Te acompañaré en cada entreno.
                  </MascotBubble>
                  <div className="mt-10">
                    <StepTitle>¿Cómo te llamas?</StepTitle>
                    <label htmlFor="ob-name" className="sr-only">
                      Tu nombre
                    </label>
                    <TextInput
                      id="ob-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && next()}
                      maxLength={40}
                      autoComplete="given-name"
                      enterKeyHint="next"
                      placeholder="Tu nombre"
                      className="mt-5 h-14 rounded-2xl text-[1.25rem] font-semibold"
                    />
                  </div>
                  <div className="mt-8 flex items-center justify-between gap-4">
                    <span className="text-body font-medium text-text-2">Peso en</span>
                    <Segmented
                      className="max-w-[180px]"
                      options={[
                        { value: 'kg', label: 'kg' },
                        { value: 'lb', label: 'lb' },
                      ]}
                      value={unit}
                      onChange={setUnit}
                      ariaLabel="Unidad de peso"
                    />
                  </div>
                  {/* Para dibujar tu mapa muscular con una figura como la tuya. */}
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <span className="text-body font-medium text-text-2">Tu figura</span>
                    <Segmented
                      className="max-w-[180px]"
                      options={[
                        { value: 'male', label: 'Hombre' },
                        { value: 'female', label: 'Mujer' },
                      ]}
                      value={figure}
                      onChange={setFigure}
                      ariaLabel="Figura del mapa muscular"
                    />
                  </div>
                  <StepFooter>
                    <Button size="lg" block onClick={next}>
                      {name.trim() ? 'Continuar' : 'Prefiero no decirlo'}
                    </Button>
                  </StepFooter>
                </>
              ) : null}

              {step === 'goal' ? (
                <>
                  <MascotBubble className="mt-6">{firstName ? `Encantado, ${firstName}.` : 'Encantado.'} Cuéntame qué buscas y adaptaré tu plan.</MascotBubble>
                  <div className="mt-8">
                    <StepTitle sub="Puedes elegir varios.">¿Qué quieres conseguir?</StepTitle>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {GOALS.map((g) => (
                      <ChoiceCard
                        key={g.value}
                        layout="tile"
                        selected={objectives.includes(g.value)}
                        onClick={() => toggleGoal(g.value)}
                        icon={<g.icon className="size-5" aria-hidden />}
                        title={t.objectives[g.value]}
                      />
                    ))}
                  </div>
                  <StepFooter>
                    <Button size="lg" block disabled={objectives.length === 0} onClick={next}>
                      Continuar
                    </Button>
                  </StepFooter>
                </>
              ) : null}

              {step === 'level' ? (
                <>
                  <MascotBubble mood="thinking" className="mt-6">
                    Así ajusto el volumen y los descansos a tu nivel.
                  </MascotBubble>
                  <div className="mt-8">
                    <StepTitle>¿Cuánto llevas entrenando?</StepTitle>
                  </div>
                  <div className="mt-6 space-y-3 pb-8">
                    {LEVELS.map((l) => (
                      <ChoiceCard
                        key={l.value}
                        selected={experience === l.value}
                        onClick={() => chooseLevel(l.value)}
                        icon={<l.icon className="size-5" aria-hidden />}
                        title={l.title}
                        description={l.description}
                      />
                    ))}
                  </div>
                </>
              ) : null}

              {step === 'week' ? (
                <>
                  <div className="mt-6">
                    <StepTitle>¿Cuántos días quieres entrenar?</StepTitle>
                  </div>
                  <div className="mt-8 flex flex-col items-center">
                    <p className="text-[4.5rem] leading-none font-bold tracking-[-0.05em] text-text tabular" aria-live="polite">
                      {days}
                      <span className="ml-2 text-headline font-semibold tracking-normal text-text-3">{days === 1 ? 'día' : 'días'} / semana</span>
                    </p>
                    <div className="mt-6 flex w-full justify-between gap-1.5" role="radiogroup" aria-label="Días por semana">
                      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={days === n}
                          aria-label={`${n} ${n === 1 ? 'día' : 'días'}`}
                          onClick={() => {
                            haptic('light');
                            setDays(n);
                          }}
                          className={cn(
                            'flex h-12 flex-1 items-center justify-center rounded-2xl text-headline font-bold transition-colors tabular',
                            n <= days ? 'bg-accent text-accent-text' : 'bg-surface-2 text-text-3',
                          )}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    <p className="mt-4 flex items-center gap-2 text-caption font-medium text-text-2">
                      <CalendarDays className="size-4 text-accent" aria-hidden />
                      {daysTip(days)}
                    </p>
                  </div>
                  <div className="mt-10">
                    <p className="mb-3 text-body font-semibold text-text">¿Cuánto dura una sesión?</p>
                    <Segmented
                      options={SESSION_MINUTES.map((m) => ({ value: m, label: `${m} min` }))}
                      value={minutes}
                      onChange={setMinutes}
                      ariaLabel="Duración por sesión"
                    />
                  </div>
                  <StepFooter>
                    <Button size="lg" block onClick={next}>
                      Continuar
                    </Button>
                  </StepFooter>
                </>
              ) : null}

              {step === 'try' ? (
                <>
                  <MascotBubble mood={tried ? 'cheer' : 'idle'} className="mt-6">
                    {tried ? '¡Eso es! Serie guardada y descanso en marcha. Así de rápido.' : 'Pruébalo: así se apunta una serie en el gym.'}
                  </MascotBubble>
                  <div className="mt-8">
                    <StepTitle sub={tried ? undefined : 'Ajusta el peso si quieres y pulsa completar.'}>
                      {tried ? 'Dos toques. Nada más.' : 'Apunta tu primera serie'}
                    </StepTitle>
                  </div>
                  <div className="mt-6">
                    <TrySetDemo unit={unit} done={tried} onDone={() => setTried(true)} />
                  </div>
                  <StepFooter>
                    <Button size="lg" block variant={tried ? 'primary' : 'ghost'} onClick={next}>
                      {tried ? 'Continuar' : 'Saltar'}
                    </Button>
                  </StepFooter>
                </>
              ) : null}

              {step === 'ready' ? (
                <>
                  <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                    <Mascot mood="cheer" className="size-28" />
                    <h1 className="mt-6 text-[2rem] leading-[1.05] font-bold tracking-[-0.04em] text-text">
                      {firstName ? `Todo listo, ${firstName}.` : 'Todo listo.'}
                    </h1>
                    <p className="mt-3 max-w-[20rem] text-body text-text-2">Con tus respuestas te preparo una semana a tu medida en un minuto.</p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                      {[`${days} ${days === 1 ? 'día' : 'días'} / semana`, `${minutes} min`, ...objectives.map((o) => t.objectives[o])].map((chip) => (
                        <span key={chip} className="rounded-full bg-surface-2 px-3 py-1.5 text-caption font-semibold text-text-2">
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>
                  <StepFooter>
                    <Button size="lg" block loading={busy === 'assistant'} disabled={!!busy} icon={<WandSparkles className="size-5" />} onClick={() => void finish('assistant')}>
                      Crear mi plan
                    </Button>
                    <Button size="lg" block variant="secondary" loading={busy === 'demo'} disabled={!!busy} icon={<Eye className="size-5" />} onClick={() => void finish('demo')}>
                      Ver un plan de ejemplo
                    </Button>
                    <Button block variant="ghost" loading={busy === 'free'} disabled={!!busy} onClick={() => void finish('free')}>
                      Empezar sin plan
                    </Button>
                  </StepFooter>
                </>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
