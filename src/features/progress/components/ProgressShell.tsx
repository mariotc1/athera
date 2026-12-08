import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { HeroGlow } from '@/ui';

export type ProgressView = 'body' | 'exercises' | 'history';

const VIEWS: { view: ProgressView; label: string; to: string }[] = [
  { view: 'body', label: 'Cuerpo', to: '/progreso' },
  { view: 'exercises', label: 'Ejercicios', to: '/progreso/ejercicios' },
  { view: 'history', label: 'Historial', to: '/historial' },
];

/**
 * Marco común de Progreso. El título es el propio selector: tres palabras, la activa encendida
 * y marcada con un punto de luz. Cuerpo, ejercicios e historial quedan a un toque.
 */
export function ProgressShell({ view, children }: { view: ProgressView; children: ReactNode }) {
  return (
    <div className="relative">
      <HeroGlow height={360} />
      <div className="relative">
        <header className="px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-5 lg:px-0 lg:pt-8">
          <h1 className="text-micro font-semibold tracking-[0.16em] text-text-3 uppercase">Progreso</h1>
          <nav aria-label="Vistas de progreso" className="mt-1.5 flex items-end gap-5">
            {VIEWS.map((v) => {
              const active = v.view === view;
              return (
                <Link
                  key={v.view}
                  to={v.to}
                  replace
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative pb-2.5 text-[1.5rem] leading-none font-bold tracking-[-0.035em] transition-colors',
                    active ? 'text-text' : 'text-text-3 active:text-text-2',
                  )}
                >
                  {v.label}
                  {active ? (
                    <motion.span
                      layoutId="progress-view-dot"
                      aria-hidden
                      className="absolute bottom-0 left-0 h-[3px] w-5 rounded-full bg-accent shadow-[0_0_12px_var(--accent)]"
                      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}
