import { motion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { NAV_ITEMS, isNavActive } from './navigation';
import { NavDot } from './NavDot';
import { useNavNews } from './useNavNews';

export function BottomNav() {
  const { pathname } = useLocation();
  const news = useNavNews();
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-bg-elevated/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-125 lg:hidden"
    >
      <ul className="mx-auto flex h-[64px] max-w-lg items-stretch px-2">
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(item, pathname);
          const Icon = item.icon;
          return (
            <li key={item.to} className="flex-1" data-tour={item.tourId}>
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                aria-label={news[item.to] ? `${item.label}: ${news[item.to]}` : undefined}
                onClick={() => haptic('light')}
                className={cn(
                  'relative flex h-full flex-col items-center justify-center gap-[4px] text-[0.6875rem] font-semibold transition-colors',
                  active ? 'text-accent' : 'text-text-3 hover:text-text-2',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="absolute top-1.5 h-8 w-14 rounded-full bg-accent-soft ring-1 ring-accent/15"
                    transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                  />
                ) : null}
                <span className="relative">
                  <Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
                  {news[item.to] ? <NavDot className="-top-0.5 -right-1" /> : null}
                </span>
                <span className="relative tracking-[0.01em]">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
