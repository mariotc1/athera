import { PersonStanding } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isRecovering, readyWhen } from '@/domain/bodyStatus';
import { GROUP_MUSCLES, MUSCULAR_GROUPS } from '@/domain/muscles';
import type { ScheduledSession } from '@/domain/types';
import { t } from '@/i18n/es';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { useBodyStatus, useSessionConflicts } from '../hooks/useBodyStatus';

/** Aviso en una línea cuando una sesión planificada carga músculos que aún se recuperan. */
export function SessionRecoveryHint({ session }: { session: ScheduledSession }) {
  const conflicts = useSessionConflicts(session);
  if (!conflicts.length) return null;
  const names = conflicts.slice(0, 2).map((c) => t.muscles[c.muscle]);
  return (
    <Link to="/progreso" className="mt-3 flex items-start gap-2 rounded-2xl bg-warning/10 px-3 py-2.5 text-caption text-text active:opacity-80">
      <PersonStanding className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <span>
        {names.join(' y ')} {names.length > 1 ? 'aún se recuperan' : 'aún se recupera'}
        <span className="text-text-2"> · listo {readyWhen(conflicts[0]!.readyAt!, new Date())}. Valora menos series.</span>
      </span>
    </Link>
  );
}

/**
 * Antes de un entreno libre: qué grupos están listos y cuáles conviene dejar descansar.
 * Un grupo se recupera si alguno de sus músculos aún no ha cumplido su descanso.
 */
export function BodyReadiness() {
  const status = useBodyStatus();
  const data = useTrainingData();
  if (!status || !data?.workouts.some((w) => w.status === 'completed')) return null;
  const now = new Date();
  const recovering = MUSCULAR_GROUPS.map((g) => ({ g, muscles: GROUP_MUSCLES[g].map((m) => status.get(m)!).filter(isRecovering) })).filter((x) => x.muscles.length);
  const ready = MUSCULAR_GROUPS.filter((g) => !recovering.some((r) => r.g === g));
  const latest = (x: (typeof recovering)[number]) => x.muscles.reduce((a, b) => (b.readyAt!.getTime() > a.readyAt!.getTime() ? b : a));
  return (
    <Link to="/progreso" className="block rounded-[20px] border border-border bg-surface/70 p-3.5 text-caption active:bg-surface-2" aria-label="Estado de tu cuerpo. Ver cuerpo">
      <p className="flex items-start gap-2">
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" aria-hidden />
        <span>
          <span className="font-semibold text-text">Listos: </span>
          <span className="text-text-2">{ready.length ? ready.map((g) => t.groups[g]).join(', ') : 'ninguno por ahora'}</span>
        </span>
      </p>
      {recovering.length ? (
        <p className="mt-1.5 flex items-start gap-2">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-warning" aria-hidden />
          <span>
            <span className="font-semibold text-text">Descansando: </span>
            <span className="text-text-2">{recovering.map((r) => `${t.groups[r.g]} (${readyWhen(latest(r).readyAt!, now)})`).join(', ')}</span>
          </span>
        </p>
      ) : null}
    </Link>
  );
}
