import { ChevronRight, Clock, Dumbbell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { todayKey } from '@/domain/dates';
import type { ScheduledSession } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey } from '@/lib/format';
import { cn } from '@/lib/cn';
import { sessionMeta } from '../planText';
import { Badge } from '@/ui';
import { SessionStatusBadge } from './SessionStatusBadge';

export function SessionCard({ session, compact }: { session: ScheduledSession; compact?: boolean }) {
  const inactive = ['moved', 'cancelled', 'skipped', 'abandoned'].includes(session.status);
  const overdue = session.status === 'planned' && session.date < todayKey();
  return (
    <Link
      to={`/plan/sesion/${session.id}`}
      className={cn(
        'group flex items-center gap-3 rounded-[18px] border border-border bg-surface p-3.5 transition-[transform,background-color] active:scale-[0.99] active:bg-surface-2',
        inactive && 'opacity-60',
      )}
    >
      <div className={cn('w-1 self-stretch rounded-full', session.status === 'completed' ? 'bg-success' : inactive ? 'bg-border-strong' : 'bg-accent')} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn('truncate font-semibold text-text', inactive && 'line-through decoration-text-3')}>{session.name}</p>
          {session.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-caption text-text-2">
          {session.kind === 'cardio' ? <Clock className="size-3.5" aria-hidden /> : <Dumbbell className="size-3.5" aria-hidden />}
          <span className="truncate">{sessionMeta(session)}</span>
        </p>
        {!compact && session.groups.length ? (
          <p className="mt-1 truncate text-caption text-text-3">{session.groups.map((g) => t.groups[g]).join(' · ')}</p>
        ) : null}
        {session.movedFrom && session.status === 'planned' ? (
          <p className="mt-1 text-caption text-text-3">Movida desde el {formatDateKey(session.movedFrom, "EEEE d")}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {session.status !== 'planned' || overdue ? <SessionStatusBadge status={session.status} overdue={overdue} /> : null}
        <ChevronRight className="size-4 text-text-3" aria-hidden />
      </div>
    </Link>
  );
}
