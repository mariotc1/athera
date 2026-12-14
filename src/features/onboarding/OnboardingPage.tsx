import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays, Eye, Lock, WandSparkles } from 'lucide-react';
import type { BodyFigure, WeightUnit } from '@/domain/types';
import { isStandalone } from '@/lib/install';
import { onboardingService, type OnboardingStart } from '@/services/onboardingService';
import { toast, useUiStore } from '@/stores/uiStore';
import { Button, Segmented, TextInput } from '@/ui';
import { LogoMark, Wordmark } from '@/ui/Logo';
import { Mascot, MascotBubble, MASCOT_NAME } from '@/ui/Mascot';
import { FigurePicker } from './components/FigurePicker';
import { InstallStep } from './components/InstallStep';
import { StepFooter, StepTitle, StepTopBar } from './components/StepLayout';
import { ValueSlides } from './components/ValueSlides';

/**
 * Onboarding corto: bienvenida, instalar (si no se usa ya instalada; en iPhone el navegador y la
 * app no comparten datos, por eso va antes que nada), la demo de la app, quién eres y cómo
 * empezar. Objetivos, nivel y días los pregunta Atlas al crear la semana: preguntarlos aquí era
 * repetirlos. Los avisos se piden en el primer descanso real, que es cuando tienen sentido.
 */
type Step = 'welcome' | 'install' | 'value' | 'name' | 'ready';
const stepsFor = (): Step[] => (['welcome', 'install', 'value', 'name', 'ready'] as const).filter((s) => s !== 'install' || !isStandalone());

export default function OnboardingPage() {
  const [ORDER] = useState(stepsFor);
  const [step, setStep] = useState<Step>('welcome');
  const [direction, setDirection] = useState(1);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [figure, setFigure] = useState<BodyFigure>('male');
  const [busy, setBusy] = useState<OnboardingStart | null>(null);
  const setPostOnboardingPath = useUiStore((s) => s.setPostOnboardingPath);

  const firstName = name.trim().split(/\s+/)[0] ?? '';
  const goTo = (next: Step) => {
    setDirection(ORDER.indexOf(next) >= ORDER.indexOf(step) ? 1 : -1);
    setStep(next);
  };
  const next = () => goTo(ORDER[ORDER.indexOf(step) + 1]!);
  const back = () => goTo(ORDER[ORDER.indexOf(step) - 1]!);

  const finish = async (start: OnboardingStart) => {
    setBusy(start);
    setPostOnboardingPath(start === 'assistant' ? '/plan/asistente' : '/');
    try {
      await onboardingService.complete({ displayName: name, weightUnit: unit, bodyFigure: figure }, start);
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
          {step !== 'welcome' ? <StepTopBar onBack={back} /> : null}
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

              {step === 'install' ? <InstallStep onNext={next} /> : null}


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
                  <div className="mt-7 flex items-center justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block text-body font-semibold text-text">Pesos del gym en</span>
                      <span className="block text-caption text-text-3">Para apuntar lo que levantas. No te preguntaremos cuánto pesas.</span>
                    </span>
                    <div className="w-[7.5rem] shrink-0">
                      <Segmented
                        options={[
                          { value: 'kg', label: 'kg' },
                          { value: 'lb', label: 'lb' },
                        ]}
                        value={unit}
                        onChange={setUnit}
                        ariaLabel="Unidad de los pesos del gym"
                      />
                    </div>
                  </div>
                  <div className="mt-6">
                    <span className="block text-body font-semibold text-text">Tu figura</span>
                    <span className="block text-caption text-text-3">Para dibujar tu mapa muscular.</span>
                    <FigurePicker value={figure} onChange={setFigure} />
                  </div>
                  <StepFooter>
                    <Button size="lg" block onClick={next}>
                      {name.trim() ? 'Continuar' : 'Prefiero no decirlo'}
                    </Button>
                  </StepFooter>
                </>
              ) : null}

              {step === 'ready' ? (
                <>
                  <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                    <Mascot mood="cheer" className="size-28" />
                    <h1 className="mt-6 text-[2rem] leading-[1.05] font-bold tracking-[-0.04em] text-text">{firstName ? `${firstName}, ¿cómo empezamos?` : '¿Cómo empezamos?'}</h1>
                    <p className="mt-3 max-w-[20rem] text-body text-text-2">Lo más rápido: te hago cinco preguntas y te preparo tu semana en un minuto. Luego la cambias como quieras.</p>
                  </div>
                  <StepFooter>
                    <Button size="lg" block loading={busy === 'assistant'} disabled={!!busy} icon={<WandSparkles className="size-5" />} onClick={() => void finish('assistant')}>
                      Crear mi semana con {MASCOT_NAME}
                    </Button>
                    <Button size="lg" block variant="secondary" loading={busy === 'demo'} disabled={!!busy} icon={<Eye className="size-5" />} onClick={() => void finish('demo')}>
                      Ver un plan de ejemplo
                    </Button>
                    <Button block variant="ghost" loading={busy === 'free'} disabled={!!busy} icon={<CalendarDays className="size-4" />} onClick={() => void finish('free')}>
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
