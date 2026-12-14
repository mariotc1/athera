import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BookOpen, ChevronLeft, ChevronRight, Copy, Ellipsis, Search, Share, SquarePlus, Star } from 'lucide-react';
import { cn } from '@/lib/cn';

/** La dirección pública que se escribe en el vídeo. */
const PUBLIC_HOST = 'athera-pi.vercel.app';
/** Duración de cada paso del vídeo, en milisegundos. */
const STEP_MS = 3000;

const STEPS = [
  { title: 'Abre ATHÉRA en Safari', detail: 'Escribe la dirección en la barra de abajo.' },
  { title: 'Toca ··· y luego Compartir', detail: 'Según tu versión, el botón Compartir puede estar ya en la barra.' },
  { title: 'Elige «Añadir a pantalla de inicio»', detail: 'Si no la ves, desliza la lista hacia arriba.' },
  { title: 'Pulsa «Añadir»', detail: 'Arriba a la derecha.' },
  { title: 'Lista en tu pantalla de inicio', detail: 'Ábrela desde el icono: a pantalla completa y sin conexión.' },
] as const;

/** Un toque del dedo: aparece, presiona y deja una onda. */
function Tap({ x, y, delay }: { x: string; y: string; delay: number }) {
  return (
    <motion.span aria-hidden className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2" style={{ left: x, top: y }} initial={{ opacity: 0, scale: 1.4 }} animate={{ opacity: [0, 1, 1, 0], scale: [1.4, 1, 0.85, 1] }} transition={{ delay, duration: 1, times: [0, 0.3, 0.55, 1] }}>
      <span className="block size-7 rounded-full border-2 border-white/90 bg-white/45 shadow-[0_2px_10px_rgba(0,0,0,0.35)]" />
      <motion.span className="absolute inset-0 rounded-full border-2 border-white/80" initial={{ scale: 1, opacity: 0 }} animate={{ scale: [1, 2.2], opacity: [0.8, 0] }} transition={{ delay: delay + 0.5, duration: 0.6 }} />
    </motion.span>
  );
}

/** Barra inferior de Safari, con la dirección. */
function SafariBar({ host, typing, focused }: { host: string; typing?: boolean; focused?: boolean }) {
  return (
    <div className="absolute inset-x-2.5 bottom-3 flex items-center gap-1.5">
      <span className="flex size-7 items-center justify-center rounded-full bg-surface-2 text-text-2">
        <ChevronLeft className="size-3.5" />
      </span>
      <span className={cn('flex h-7 min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-surface-2 px-1.5 text-[0.5rem] font-medium tracking-[-0.01em] text-text', focused && 'ring-2 ring-accent')}>
        {typing ? (
          <span className="flex">
            {host.split('').map((ch, i) => (
              <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + i * 0.07, duration: 0.01 }}>
                {ch}
              </motion.span>
            ))}
            <motion.span className="ml-px w-px self-stretch bg-accent" animate={{ opacity: [1, 0, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
          </span>
        ) : (
          <span className="truncate">{host}</span>
        )}
      </span>
      <span className="flex size-7 items-center justify-center rounded-full bg-surface-2 text-text-2">
        <Ellipsis className="size-3.5" />
      </span>
    </div>
  );
}

/** La web cargada, de fondo. */
function Page({ icon, dim }: { icon: string; dim?: boolean }) {
  return (
    <div className={cn('absolute inset-0 flex flex-col items-center pt-16 transition-opacity', dim && 'opacity-40')}>
      <img src={icon} alt="" className="size-14 rounded-[22%]" />
      <span className="mt-3 text-[0.7rem] font-extrabold tracking-[0.18em] text-text">ATHÉRA</span>
      <span className="mt-1 text-[0.55rem] text-text-3">Entrena con propósito</span>
      <span className="mt-6 h-2 w-28 rounded-full bg-surface-2" />
      <span className="mt-2 h-2 w-20 rounded-full bg-surface-2" />
    </div>
  );
}

function Row({ icon, label, hot, delay = 0 }: { icon: React.ReactNode; label: string; hot?: boolean; delay?: number }) {
  return (
    <motion.span
      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-[0.6rem] font-medium text-text"
      animate={hot ? { backgroundColor: ['rgba(0,0,0,0)', 'var(--accent-soft)'] } : undefined}
      transition={{ delay, duration: 0.2 }}
    >
      {label}
      <span className="text-text-2">{icon}</span>
    </motion.span>
  );
}

function Scene({ step, host, icon }: { step: number; host: string; icon: string }) {
  if (step === 0) {
    return (
      <>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-text-3">
          <Search className="size-6" />
          <span className="text-[0.55rem]">Buscar o escribir dirección</span>
        </div>
        <SafariBar host={host} typing focused />
        <Tap x="50%" y="calc(100% - 26px)" delay={0.1} />
      </>
    );
  }
  if (step === 1) {
    return (
      <>
        <Page icon={icon} />
        <SafariBar host={host} />
        <motion.div className="absolute right-2.5 bottom-12 w-36 origin-bottom-right rounded-xl border border-border bg-surface p-1 shadow-raised" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.75, type: 'spring', stiffness: 380, damping: 26 }}>
          <Row icon={<Share className="size-3" />} label="Compartir" hot delay={1.9} />
          <Row icon={<Star className="size-3" />} label="Añadir a favoritos" />
          <Row icon={<BookOpen className="size-3" />} label="Vista lectura" />
        </motion.div>
        <Tap x="calc(100% - 24px)" y="calc(100% - 26px)" delay={0.1} />
        <Tap x="calc(100% - 82px)" y="calc(100% - 140px)" delay={1.5} />
      </>
    );
  }
  if (step === 2) {
    return (
      <>
        <Page icon={icon} dim />
        <motion.div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-border bg-surface px-2 pt-3 pb-4" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
          <div className="flex items-center gap-2 px-1">
            <img src={icon} alt="" className="size-7 rounded-[22%]" />
            <span className="min-w-0">
              <span className="block text-[0.6rem] font-semibold text-text">ATHÉRA</span>
              <span className="block truncate text-[0.5rem] text-text-3">{host}</span>
            </span>
          </div>
          <div className="mt-3 flex justify-between px-1">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="size-8 rounded-full bg-surface-2" />
            ))}
          </div>
          <div className="mt-3 rounded-xl bg-surface-2/60 p-1">
            <Row icon={<Copy className="size-3" />} label="Copiar" />
            <Row icon={<SquarePlus className="size-3" />} label="Añadir a pantalla de inicio" hot delay={1.15} />
            <Row icon={<Star className="size-3" />} label="Añadir a favoritos" />
          </div>
        </motion.div>
        <Tap x="45%" y="calc(100% - 66px)" delay={0.8} />
      </>
    );
  }
  if (step === 3) {
    return (
      <>
        <motion.div className="absolute inset-0 bg-bg px-3 pt-8" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
          <div className="flex items-center justify-between text-[0.6rem]">
            <span className="text-accent">Cancelar</span>
            <span className="font-semibold text-text">Añadir a inicio</span>
            <motion.span className="rounded-md px-1 font-bold text-accent" animate={{ backgroundColor: ['rgba(0,0,0,0)', 'var(--accent-soft)'] }} transition={{ delay: 1.3, duration: 0.2 }}>
              Añadir
            </motion.span>
          </div>
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-surface p-3">
            <img src={icon} alt="" className="size-12 rounded-[22%]" />
            <span className="min-w-0 flex-1">
              <span className="block border-b border-border pb-1 text-[0.65rem] font-semibold text-text">ATHÉRA</span>
              <span className="mt-1 block truncate text-[0.5rem] text-text-3">{host}</span>
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-surface px-3 py-2 text-[0.55rem] text-text">
            Abrir como app web
            <span className="flex h-3.5 w-6 items-center justify-end rounded-full bg-success px-0.5">
              <span className="size-2.5 rounded-full bg-white" />
            </span>
          </div>
        </motion.div>
        <Tap x="calc(100% - 22px)" y="38px" delay={0.9} />
      </>
    );
  }
  return (
    <div className="absolute inset-0 grid grid-cols-4 content-start gap-x-2.5 gap-y-3.5 px-3.5 pt-10" style={{ background: 'linear-gradient(160deg, var(--accent-soft), var(--surface-2))' }}>
      {Array.from({ length: 15 }, (_, i) =>
        i === 9 ? (
          <motion.span key={i} className="flex flex-col items-center gap-1" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.25, 1], opacity: 1 }} transition={{ delay: 0.4, duration: 0.6 }}>
            <img src={icon} alt="" className="size-10 rounded-[22%] shadow-card" />
            <span className="text-[0.45rem] font-medium text-text">ATHÉRA</span>
          </motion.span>
        ) : (
          <span key={i} className="flex flex-col items-center gap-1">
            <span className="size-10 rounded-[22%] bg-surface/80" />
            <span className="h-1 w-6 rounded-full bg-surface/80" />
          </span>
        ),
      )}
    </div>
  );
}

/**
 * Mini vídeo de cómo instalar en iPhone, hecho con la propia interfaz (ligero, nítido y en tu
 * tema): Safari, ··· → Compartir, «Añadir a pantalla de inicio», «Añadir» y el icono en tu
 * pantalla. Avanza solo y vuelve a empezar; los puntos saltan a un paso. Con movimiento reducido
 * no avanza solo.
 */
export function IosInstallDemo({ icon }: { icon: string }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const host = PUBLIC_HOST;

  useEffect(() => {
    if (reduce) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), step === STEPS.length - 1 ? STEP_MS + 800 : STEP_MS);
    return () => window.clearTimeout(id);
  }, [step, reduce]);

  const current = STEPS[step]!;
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[350px] w-[184px] overflow-hidden rounded-[34px] border-[5px] border-[#1d201e] bg-bg shadow-raised ring-1 ring-border" aria-hidden>
        <span className="absolute top-2 left-1/2 z-30 h-[18px] w-[62px] -translate-x-1/2 rounded-full bg-[#1d201e]" />
        <AnimatePresence mode="wait">
          <motion.div key={step} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <Scene step={step} host={host} icon={icon} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-3 flex w-full items-center gap-2">
        <button type="button" aria-label="Paso anterior" className="flex size-10 shrink-0 items-center justify-center rounded-full text-text-2 active:bg-surface-2 disabled:opacity-30" disabled={step === 0} onClick={() => setStep(step - 1)}>
          <ChevronLeft className="size-5" />
        </button>
        <div className="min-h-[4.75rem] min-w-0 flex-1 text-center" aria-live="polite">
          <p className="text-micro font-semibold tracking-[0.12em] text-accent uppercase">
            Paso {step + 1} de {STEPS.length}
          </p>
          <p className="mt-0.5 font-semibold text-text">{current.title}</p>
          <p className="mt-0.5 text-caption text-text-2">{current.detail}</p>
        </div>
        <button type="button" aria-label="Paso siguiente" className="flex size-10 shrink-0 items-center justify-center rounded-full text-text-2 active:bg-surface-2 disabled:opacity-30" disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)}>
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="mt-1 flex gap-1.5" role="tablist" aria-label="Pasos">
        {STEPS.map((s, i) => (
          <button key={s.title} type="button" role="tab" aria-selected={i === step} aria-label={`Paso ${i + 1}: ${s.title}`} onClick={() => setStep(i)} className="flex h-6 items-center px-0.5">
            <span className={cn('block h-1.5 rounded-full transition-all', i === step ? 'w-5 bg-accent' : 'w-1.5 bg-border')} />
          </button>
        ))}
      </div>
    </div>
  );
}
