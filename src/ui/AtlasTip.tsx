import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Mascot, MASCOT_NAME, type MascotMood } from './Mascot';

/**
 * Ayuda contextual de Atlas: su mini avatar y un globo pequeño, con una acción opcional debajo
 * del texto. Mismo lenguaje visual que sus reacciones en el asistente; pensado para aparecer
 * solo donde resuelve una duda, sin competir con las acciones principales.
 */
export function AtlasTip({ children, action, mood = 'happy', className }: { children: ReactNode; action?: ReactNode; mood?: MascotMood; className?: string }) {
  return (
    <div className={cn('flex items-start gap-2.5', className)}>
      <Mascot mood={mood} className="mt-0.5 size-8 shrink-0" float={false} />
      <div className="min-w-0 rounded-[18px] rounded-tl-[6px] border border-border bg-surface/70 px-3.5 py-2.5">
        <p className="text-[0.9375rem] leading-snug text-text-2">
          <span className="sr-only">{MASCOT_NAME}: </span>
          {children}
        </p>
        {action ? <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{action}</div> : null}
      </div>
    </div>
  );
}

/** Acción de texto dentro de un `AtlasTip`. */
export function AtlasTipAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-9 items-center text-caption font-semibold text-accent active:opacity-70">
      {children}
    </button>
  );
}
