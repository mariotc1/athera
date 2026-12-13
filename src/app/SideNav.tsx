import { motion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { LogoMark, Wordmark } from '@/ui/Logo';
import { NAV_ITEMS, isNavActive } from './navigation';
import { NavDot } from './NavDot';
import { useNavNews } from './useNavNews';
import type { ReactNode } from 'react';

export function SideNav({ footer }: { footer?: ReactNode }) {
  const { pathname } = useLocation();
  const news = useNavNews();
  return (
    <aside className="sticky top-0 hidden h-dvh w-[252px] shrink-0 flex-col border-r border-border/70 bg-bg-elevated px-4 py-7 lg:flex">
      <Link to="/" className="mb-10 flex items-center gap-3 px-2">
        <LogoMark className="size-9" />
        <div className="min-w-0">
          <Wordmark />
          <p className="mt-0.5 text-[0.6875rem] font-medium tracking-[0.06em] text-text-3">Entrena con propósito</p>
        </div>
      </Link>
      <nav aria-label="Navegación principal" className="flex-1">
        <ul className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item, pathname);
            const fresh = news[item.to];
            const Icon = item.icon;
            return (
              <li key={item.to} data-tour={item.tourId}>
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
                      className="absolute inset-0 rounded-xl bg-accent-soft ring-1 ring-accent/15"
                      transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                    />
                  ) : null}
                  <span className="relative">
                    <Icon className="size-5" aria-hidden />
                    {fresh ? <NavDot className="-top-0.5 -right-1" /> : null}
                  </span>
                  <span className="relative">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-4 space-y-4">
        {footer}
        <p className="px-2 text-micro text-text-3">Datos locales. Sin cuenta. Sin ruido.</p>
      </div>
    </aside>
  );
}
