import { BrainCircuit, CalendarDays, ChartNoAxesColumnIncreasing, CircleUserRound, House, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Prefijos de ruta que activan la pestaña. */
  match: string[];
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: House, match: ['/'] },
  { to: '/plan', label: 'Plan', icon: CalendarDays, match: ['/plan', '/ejercicios'] },
  { to: '/progreso', label: 'Progreso', icon: ChartNoAxesColumnIncreasing, match: ['/progreso', '/historial'] },
  { to: '/coach', label: 'Coach', icon: BrainCircuit, match: ['/coach'] },
  { to: '/perfil', label: 'Perfil', icon: CircleUserRound, match: ['/perfil'] },
];

export function isNavActive(item: NavItem, pathname: string): boolean {
  if (item.to === '/') return pathname === '/';
  return item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}
