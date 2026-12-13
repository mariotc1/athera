import { BrainCircuit, CalendarDays, ChartNoAxesColumnIncreasing, CircleUserRound, House, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Prefijos de ruta que activan la pestaña. */
  match: string[];
  /** Ancla para el recorrido guiado. */
  tourId: string;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: House, match: ['/'], tourId: 'nav-home' },
  { to: '/plan', label: 'Plan', icon: CalendarDays, match: ['/plan', '/ejercicios'], tourId: 'nav-plan' },
  { to: '/progreso', label: 'Progreso', icon: ChartNoAxesColumnIncreasing, match: ['/progreso', '/historial'], tourId: 'nav-progress' },
  { to: '/coach', label: 'Coach', icon: BrainCircuit, match: ['/coach', '/semana'], tourId: 'nav-coach' },
  { to: '/perfil', label: 'Perfil', icon: CircleUserRound, match: ['/perfil'], tourId: 'nav-profile' },
];

export function isNavActive(item: NavItem, pathname: string): boolean {
  if (item.to === '/') return pathname === '/';
  return item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}
