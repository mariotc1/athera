import { Link } from 'react-router-dom';
import type { Ring } from '@/domain/weekRings';
import { TIER_LABEL } from '@/domain/achievements';
import { Medal } from '@/ui/Medal';
import { useAchievements } from '@/features/coach/hooks/useCoach';
import { RingsGraphic, WeekRingsInfo } from './WeekRings';

const SIZE = 128;
const nf = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });

/**
 * Tu semana y tus logros, lado a lado y del mismo tamaño: los tres anillos y la medalla que
 * estás persiguiendo, cada uno con una sola cifra debajo. Todo el detalle está a un toque
 * (tus objetivos / tu colección), así el inicio queda limpio y sin scroll.
 */
export function WeekAtAGlance({ rings }: { rings: Ring[] }) {
  const achievements = useAchievements();
  const days = rings.find((r) => r.key === 'days')!;
  // La medalla a perseguir: la familia más cerca de su siguiente nivel (o la última ganada).
  const chase = achievements?.statuses.filter((s) => s.next).sort((a, b) => b.value / b.next!.target - a.value / a.next!.target)[0];
  const summary = rings.map((r) => `${r.key === 'days' ? 'Días' : r.key === 'minutes' ? 'Minutos' : 'Objetivos'}: ${r.value}${r.target ? ` de ${r.target}` : ''}`).join('. ');

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="flex flex-col items-center">
        {/* El título va centrado sobre los anillos; la (i) cuelga a su lado sin descentrarlo. */}
        <div className="mb-2 flex h-9 w-full items-center justify-center">
          <h2 className="relative text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">
            Tu semana
            <span className="absolute top-1/2 left-full ml-2.5 -translate-y-1/2">
              <WeekRingsInfo rings={rings} />
            </span>
          </h2>
        </div>
        <Link to="/objetivos" aria-label={`Tu semana. ${summary}. Ver y ajustar tus objetivos`} className="flex flex-col items-center active:opacity-80">
          <RingsGraphic rings={rings} size={SIZE} />
          <p className="mt-2 text-caption font-semibold text-text-2 tabular">
            <span className="text-text">{days.value}</span>/{days.target} días
          </p>
        </Link>
      </div>
      <div className="flex flex-col items-center">
        <div className="mb-2 flex h-9 w-full items-center justify-center">
          <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tus logros</h2>
        </div>
        {chase ? (
          <Link
            to="/perfil/logros"
            aria-label={`Tus logros. Próxima medalla: ${chase.family.title} ${TIER_LABEL[chase.next!.tier]}, ${nf(chase.value)} de ${chase.family.format(chase.next!.target)}`}
            className="flex flex-col items-center active:opacity-80"
          >
            <Medal icon={chase.family.icon} tier={chase.tier} size={SIZE} progress={chase.tier ? undefined : chase.value / chase.next!.target} />
            <p className="mt-2 text-caption font-semibold text-text-2 tabular">
              <span className="text-text">{nf(chase.value)}</span>/{chase.family.format(chase.next!.target)}
            </p>
          </Link>
        ) : (
          <Link to="/perfil/logros" className="text-caption font-semibold text-accent">
            Ver tus logros
          </Link>
        )}
      </div>
    </div>
  );
}
