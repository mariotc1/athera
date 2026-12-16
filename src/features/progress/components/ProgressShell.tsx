import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { HeroGlow, PageHeader } from '@/ui';

export type ProgressView = 'body' | 'exercises' | 'history';

const VIEWS: { view: ProgressView; label: string; to: string }[] = [
  { view: 'body', label: 'Cuerpo', to: '/progreso' },
  { view: 'exercises', label: 'Ejercicios', to: '/progreso/ejercicios' },
  { view: 'history', label: 'Historial', to: '/historial' },
];

/**
 * Marco común de Progreso: el mismo título que el resto de secciones y, debajo, las tres vistas
 * como palabras; la activa se enciende y lleva una línea de luz. Todo queda a un toque.
 */
export function ProgressShell({ view, children, actions }: { view: ProgressView; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="relative">
      <HeroGlow height={360} />
      <div className="relative">
        <PageHeader title="Progreso" className="pb-2" actions={actions} />
        <nav aria-label="Vistas de progreso" className="flex gap-6 px-5 pb-5 lg:px-0">
          {VIEWS.map((v) => {
            const active = v.view === view;
            return (
              <Link
                key={v.view}
                to={v.to}
                replace
                aria-current={active ? 'page' : undefined}
                className={cn('relative flex min-h-11 items-center text-[1.0625rem] font-semibold tracking-[-0.01em] transition-colors', active ? 'text-text' : 'text-text-3 active:text-text-2')}
              >
                {v.label}
                {active ? (
                  <motion.span
                    layoutId="progress-view-dot"
                    aria-hidden
                    className="absolute bottom-1 left-0 h-[3px] w-4 rounded-full bg-accent shadow-[0_0_12px_var(--accent)]"
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>
        {children}
      </div>
    </div>
  );
}
