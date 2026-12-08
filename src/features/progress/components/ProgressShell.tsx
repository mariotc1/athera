import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeroGlow, PageHeader, Segmented } from '@/ui';

export type ProgressView = 'summary' | 'body' | 'history';

const VIEWS = [
  { value: 'summary', label: 'Resumen' },
  { value: 'body', label: 'Cuerpo' },
  { value: 'history', label: 'Historial' },
] as const;

const PATHS: Record<ProgressView, string> = { summary: '/progreso', body: '/progreso/anatomia', history: '/historial' };

/**
 * Marco común de Progreso: el resumen, el mapa muscular y el historial son tres vistas de la
 * misma pestaña, a un toque de distancia, en lugar de pantallas escondidas tras enlaces.
 */
export function ProgressShell({ view, actions, children }: { view: ProgressView; actions?: ReactNode; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="relative">
      <HeroGlow height={360} />
      <div className="relative">
        <PageHeader title="Progreso" actions={actions} className="pb-3" />
        <div className="px-5 pb-5 lg:max-w-md lg:px-0">
          <Segmented options={VIEWS} value={view} onChange={(v) => navigate(PATHS[v], { replace: true })} ariaLabel="Vista de progreso" />
        </div>
        {children}
      </div>
    </div>
  );
}
