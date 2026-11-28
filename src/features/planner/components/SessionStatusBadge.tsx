import { ArrowRightLeft, Ban, CheckCircle2, CircleDashed, PlayCircle, SkipForward, XCircle } from 'lucide-react';
import type { SessionStatus } from '@/domain/types';
import { t } from '@/i18n/es';
import { Badge, type BadgeTone } from '@/ui';

const TONES: Record<SessionStatus, BadgeTone> = {
  planned: 'neutral',
  in_progress: 'accent',
  completed: 'success',
  moved: 'outline',
  cancelled: 'danger',
  skipped: 'warning',
  abandoned: 'danger',
};

const ICONS = {
  planned: CircleDashed,
  in_progress: PlayCircle,
  completed: CheckCircle2,
  moved: ArrowRightLeft,
  cancelled: Ban,
  skipped: SkipForward,
  abandoned: XCircle,
} as const;

export function SessionStatusBadge({ status, overdue }: { status: SessionStatus; overdue?: boolean }) {
  if (status === 'planned' && overdue) return <Badge tone="warning">Sin registrar</Badge>;
  const Icon = ICONS[status];
  return (
    <Badge tone={TONES[status]} icon={<Icon className="size-3" aria-hidden />}>
      {t.sessionStatus[status]}
    </Badge>
  );
}
