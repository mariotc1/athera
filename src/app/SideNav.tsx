import { motion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { LogoMark, Wordmark } from '@/ui/Logo';
import { NAV_ITEMS, isNavActive } from './navigation';
import type { ReactNode } from 'react';

export function SideNav({ footer }: { footer?: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-border bg-bg-elevated px-4 py-6 lg:flex">
      <Link to="/" className="mb-8 flex items-center gap-2.5 px-2">
        <LogoMark className="size-8" />
        <Wordmark />
      </Link>
      <nav aria-label="Navegación principal" className="flex-1">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item, pathname);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex h-11 items-center gap-3 rounded-xl px-3 font-semibold transition-colors',
                    active ? 'text-accent' : 'text-text-2 hover:bg-surface-2 hover:text-text',
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="side-nav-pill"
                      className="absolute inset-0 rounded-xl bg-accent-soft"
                      transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                    />
                  ) : null}
                  <Icon className="relative size-5" aria-hidden />
                  <span className="relative">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {footer}
      <p className="mt-4 px-2 text-micro text-text-3">Train with purpose.</p>
    </aside>
  );
}
