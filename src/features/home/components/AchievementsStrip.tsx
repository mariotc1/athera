import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TIER_LABEL, TOTAL_MEDALS } from '@/domain/achievements';
import { Medal } from '@/ui/Medal';
import { TIER_METAL } from '@/ui/medalStyle';
import { useAchievements } from '@/features/coach/hooks/useCoach';

/**
 * Logros en el inicio: tus últimas medallas, cuántas llevas de 40 y la siguiente más cercana con
 * su barra. Lleva a la colección completa.
 */
export function AchievementsStrip() {
  const data = useAchievements();
  if (!data) return null;
  const latest = data.unlocked.slice(0, 3);
  // La siguiente: la familia más cerca de su próximo nivel.
  const next = data.statuses.filter((s) => s.next).sort((a, b) => b.value / b.next!.target - a.value / a.next!.target)[0];
  return (
    <Link to="/perfil/logros" aria-label={`Tus logros: ${data.unlocked.length} de ${TOTAL_MEDALS} medallas`} className="block rounded-[24px] border border-border bg-surface/70 p-4 active:bg-surface-2">
      <div className="flex items-center justify-between">
        <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tus logros</h2>
        <span className="flex items-center gap-0.5 text-caption font-semibold text-text-2 tabular">
          {data.unlocked.length}
          <span className="text-text-3">/{TOTAL_MEDALS}</span>
          <ChevronRight className="size-4 text-text-3" aria-hidden />
        </span>
      </div>
      <div className="mt-3 flex items-center gap-4">
        <div className="flex shrink-0 items-center">
          {latest.length
            ? latest.map((u, i) => <Medal key={u.id} icon={u.family.icon} tier={u.tier} size={52} className={i ? '-ml-4' : undefined} />)
            : next
              ? <Medal icon={next.family.icon} tier={null} size={52} progress={next.value / next.next!.target} />
              : null}
        </div>
        {next ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-caption text-text-2">
              Próxima: <span className="font-semibold text-text">{next.family.title}</span>{' '}
              <span style={{ color: TIER_METAL[next.next!.tier].glow }}>{TIER_LABEL[next.next!.tier]}</span>
            </p>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full" style={{ width: `${Math.min(1, next.value / next.next!.target) * 100}%`, background: TIER_METAL[next.next!.tier].mid }} />
            </div>
            <p className="mt-1 text-micro text-text-3 tabular">
              {next.value.toLocaleString('es-ES', { maximumFractionDigits: 1 })}/{next.family.format(next.next!.target)}
            </p>
          </div>
        ) : (
          <p className="text-caption text-text-2">Todas en titanio. Leyenda.</p>
        )}
      </div>
    </Link>
  );
}
