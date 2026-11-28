import { CalendarCheck, Flag, Flame, HeartPulse, Lock, Medal, Route, Target, TrendingUp, Trophy } from 'lucide-react';
import type { AchievementDef } from '@/domain/achievements';
import { formatInstant } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Card, PageHeader, PageSkeleton, ProgressBar, SectionTitle } from '@/ui';
import { useAchievements } from '@/features/coach/hooks/useCoach';

const ICONS: Record<AchievementDef['icon'], typeof Trophy> = {
  flag: Flag,
  calendar: CalendarCheck,
  flame: Flame,
  trophy: Trophy,
  trending: TrendingUp,
  target: Target,
  heart: HeartPulse,
  medal: Medal,
  route: Route,
};

export default function AchievementsPage() {
  const list = useAchievements();
  if (!list) return <PageSkeleton />;
  const unlocked = list.filter((a) => a.unlocked);
  const locked = list.filter((a) => !a.unlocked);
  const renderItem = ({ def, result, unlocked: u }: (typeof list)[number]) => {
    const Icon = ICONS[def.icon];
    return (
      <Card key={def.id} className={cn('flex gap-3 p-4', !u && 'opacity-80')}>
        <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-2xl', u ? 'bg-warning-soft text-warning' : 'bg-surface-2 text-text-3')}>
          {u ? <Icon className="size-6" aria-hidden /> : <Lock className="size-5" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-text">{def.title}</p>
          <p className="text-caption text-text-2">{def.description}</p>
          {u ? (
            <p className="mt-1 text-caption text-text-3">
              Conseguido el {formatInstant(u.unlockedAt, "d 'de' MMMM yyyy")}
              {u.evidence ? ` · ${u.evidence}` : ''}
            </p>
          ) : result.progress ? (
            <div className="mt-2">
              <ProgressBar value={result.progress.current} max={result.progress.target} label={def.title} />
              <p className="tabular mt-1 text-micro text-text-3">
                {result.progress.current}/{result.progress.target}
              </p>
            </div>
          ) : null}
        </div>
      </Card>
    );
  };
  return (
    <div>
      <PageHeader back title="Logros" subtitle={`${unlocked.length} de ${list.length} conseguidos. Solo se conceden con actividad real registrada.`} />
      <div className="space-y-6 px-4 lg:max-w-2xl lg:px-0">
        {unlocked.length ? (
          <section>
            <SectionTitle>Conseguidos</SectionTitle>
            <div className="space-y-2.5">{unlocked.map(renderItem)}</div>
          </section>
        ) : null}
        <section>
          <SectionTitle>Por conseguir</SectionTitle>
          <div className="space-y-2.5">{locked.map(renderItem)}</div>
        </section>
      </div>
    </div>
  );
}
