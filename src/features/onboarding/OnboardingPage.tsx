import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, CalendarPlus, Eye, HardDrive, LineChart, Sparkles, WandSparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ExperienceLevel, TrainingObjective, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { planService } from '@/services/planService';
import { useUpdatePreferences } from '@/features/profile/hooks/usePreferences';
import { toast } from '@/stores/uiStore';
import { Button, ChipGroup, Field, IconButton, NumberStepper, Segmented, TextInput } from '@/ui';
import { LogoMark, Wordmark } from '@/ui/Logo';

const OBJECTIVES: TrainingObjective[] = ['hypertrophy', 'strength', 'fat_loss', 'endurance', 'health', 'performance'];
const STEPS = 4;

export default function OnboardingPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [experience, setExperience] = useState<ExperienceLevel>('intermediate');
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [objectives, setObjectives] = useState<TrainingObjective[]>([]);
  const [target, setTarget] = useState(3);
  const [busy, setBusy] = useState(false);
  const updatePreferences = useUpdatePreferences();

  const finish = async (path: 'assistant' | 'manual' | 'demo' | 'skip') => {
    setBusy(true);
    try {
      await updatePreferences({
        displayName: name.trim(),
        experience,
        weightUnit: unit,
        objectives,
        weeklyActiveTarget: target,
        onboardingCompleted: true,
      });
      if (path === 'demo') {
        await planService.createDemoPlan();
        toast.info('Plan de ejemplo cargado. Está marcado como «Ejemplo» y puedes eliminarlo cuando quieras.');
        navigate('/plan', { replace: true });
      } else if (path === 'manual') {
        await planService.ensureActivePlan();
        navigate('/plan/semanal', { replace: true });
      } else if (path === 'assistant') navigate('/plan/asistente', { replace: true });
      else navigate('/', { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-2">
      <div className="flex h-11 items-center gap-3">
        {step > 0 ? (
          <IconButton label="Atrás" onClick={() => setStep(step - 1)} className="-ml-2">
            <ArrowLeft className="size-5" />
          </IconButton>
        ) : (
          <span className="size-11" />
        )}
        <div className="flex flex-1 gap-1.5" aria-label={`Paso ${step + 1} de ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={cn('h-1 flex-1 rounded-full transition-colors', i <= step ? 'bg-accent' : 'bg-surface-3')} />
          ))}
        </div>
        <span className="size-11" />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          className="flex flex-1 flex-col pt-8"
        >
          {step === 0 ? (
            <>
              <div className="flex items-center gap-3">
                <LogoMark className="size-12" />
                <Wordmark className="text-xl" />
              </div>
              <h1 className="mt-8 text-[2.5rem] leading-[1.02] font-bold tracking-[-0.04em] text-text">Train with purpose.</h1>
              <p className="mt-4 text-headline text-text-2">Planifica tu semana, registra cada serie y entiende cómo progresas.</p>
              <ul className="mt-7 space-y-4">
                {[
                  { icon: CalendarPlus, title: 'Qué entrenar hoy', body: 'Un plan semanal flexible que puedes mover, saltar o regenerar.' },
                  { icon: LineChart, title: 'Cómo progresas', body: 'Fuerza, volumen y frecuencia calculados solo con tus datos reales.' },
                  { icon: Sparkles, title: 'Qué mejorar', body: 'Un coach local que explica cada observación con evidencia.' },
                ].map((f) => (
                  <li key={f.title} className="flex gap-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <f.icon className="size-5" aria-hidden />
                    </span>
                    <span>
                      <span className="block font-semibold text-text">{f.title}</span>
                      <span className="block text-caption text-text-2">{f.body}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-7 flex gap-2.5 rounded-2xl bg-surface-2 p-3.5 text-caption text-text-2">
                <HardDrive className="mt-0.5 size-4 shrink-0" aria-hidden />
                Tus datos se guardan solo en este dispositivo. No hay cuentas ni sincronización: haz copias de seguridad desde Perfil.
              </p>
              <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-bg from-70% to-transparent pt-6 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                <Button size="lg" block onClick={() => setStep(1)}>
                  Empezar
                </Button>
              </div>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <h1 className="text-title font-bold text-text">Sobre ti</h1>
              <p className="mt-1 text-body text-text-2">Lo usamos para personalizar sugerencias. Puedes cambiarlo después.</p>
              <div className="mt-8 space-y-6">
                <Field label="¿Cómo te llamas? (opcional)" htmlFor="ob-name">
                  <TextInput id="ob-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="Tu nombre" />
                </Field>
                <Field label="Experiencia entrenando">
                  <Segmented
                    options={(['beginner', 'intermediate', 'advanced'] as const).map((v) => ({ value: v, label: t.experience[v] }))}
                    value={experience}
                    onChange={setExperience}
                    ariaLabel="Experiencia"
                  />
                </Field>
                <Field label="Unidad de peso">
                  <Segmented
                    options={[
                      { value: 'kg', label: 'Kilogramos (kg)' },
                      { value: 'lb', label: 'Libras (lb)' },
                    ]}
                    value={unit}
                    onChange={setUnit}
                    ariaLabel="Unidad de peso"
                  />
                </Field>
              </div>
              <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-bg from-70% to-transparent pt-6 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                <Button size="lg" block onClick={() => setStep(2)}>
                  Continuar
                </Button>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <h1 className="text-title font-bold text-text">Tus objetivos</h1>
              <p className="mt-1 text-body text-text-2">Elige uno o varios.</p>
              <div className="mt-8 space-y-7">
                <ChipGroup options={OBJECTIVES.map((o) => ({ value: o, label: t.objectives[o] }))} value={objectives} onChange={setObjectives} />
                <Field label="Días activos por semana" hint="Tu racha cuenta semanas cumpliendo este objetivo, así los días de descanso nunca la rompen.">
                  <NumberStepper label="días activos por semana" value={target} min={1} max={7} onChange={setTarget} suffix="días" />
                </Field>
              </div>
              <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-bg from-70% to-transparent pt-6 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                <Button size="lg" block onClick={() => setStep(3)}>
                  Continuar
                </Button>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <h1 className="text-title font-bold text-text">¿Cómo quieres empezar?</h1>
              <p className="mt-1 text-body text-text-2">Siempre podrás cambiar de plan más adelante.</p>
              <div className="mt-8 space-y-2.5">
                {[
                  { key: 'assistant' as const, icon: WandSparkles, title: 'Crear mi plan con el asistente', body: 'Unas preguntas y te propone una semana razonada y editable.' },
                  { key: 'manual' as const, icon: CalendarPlus, title: 'Crear mi plan desde cero', body: 'Tú decides las sesiones de cada día.' },
                  { key: 'demo' as const, icon: Eye, title: 'Explorar con un plan de ejemplo', body: 'Datos de muestra claramente marcados como «Ejemplo».' },
                ].map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    disabled={busy}
                    onClick={() => void finish(o.key)}
                    className="flex w-full items-center gap-3.5 rounded-[20px] border border-border bg-surface p-4 text-left shadow-card active:bg-surface-2 disabled:opacity-50"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-soft text-accent">
                      <o.icon className="size-5" aria-hidden />
                    </span>
                    <span>
                      <span className="block font-semibold text-text">{o.title}</span>
                      <span className="block text-caption text-text-2">{o.body}</span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-bg from-70% to-transparent pt-6 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                <Button variant="ghost" block disabled={busy} onClick={() => void finish('skip')}>
                  Ahora no, ir al inicio
                </Button>
              </div>
            </>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
