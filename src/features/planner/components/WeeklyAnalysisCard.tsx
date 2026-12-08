import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown } from 'lucide-react';
import type { WeeklyAnalysis } from '@/domain/scheduling';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import { t } from '@/i18n/es';
import { formatDuration, formatDecimal } from '@/lib/format';
import { cn } from '@/lib/cn';
import { InfoTip, Metric } from '@/ui';

export function WeeklyAnalysisCard({ analysis }: { analysis: WeeklyAnalysis }) {
  const groups = [...MUSCULAR_GROUPS, 'cardio' as const]
    .map((g) => ({ g, freq: analysis.groupFrequency[g] ?? 0, sets: analysis.plannedSetsByGroup[g] ?? 0 }))
    .filter((x) => x.freq > 0)
    .sort((a, b) => b.sets - a.sets || b.freq - a.freq);
  const maxSets = Math.max(1, ...groups.map((x) => x.sets));
  const [open, setOpen] = useState(false);

  return (
    <section aria-label="Análisis de la semana" className="rounded-[24px] border border-border bg-surface/70 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Análisis de la semana</h2>
        <InfoTip title="Cómo se calcula">
            <p>Las series planificadas cuentan al 100 % para los músculos principales de cada ejercicio y de forma parcial para los secundarios (ajustable en Perfil).</p>
            <p>Los avisos de recuperación son estimaciones según el tamaño del músculo y el volumen planificado, no un diagnóstico.</p>
        </InfoTip>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Metric size="sm" label="Sesiones" value={analysis.plannedSessions} hint={`${analysis.completedSessions} hechas`} />
        <Metric size="sm" label="Descanso" value={analysis.restDays} unit={analysis.restDays === 1 ? 'día' : 'días'} />
        <Metric size="sm" label="Tiempo" value={analysis.totalPlannedMinutes ? formatDuration(analysis.totalPlannedMinutes * 60) : '—'} />
      </div>

      {groups.length ? (
        <div className="mt-4">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-9 items-center gap-1 text-caption font-semibold text-text-2">
            Frecuencia y series por grupo
            <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
          </button>
          {open ? (
          <ul className="mt-2 space-y-2">
            {groups.map(({ g, freq, sets }) => (
              <li key={g} className="flex items-center gap-3 text-caption">
                <span className="w-24 shrink-0 truncate font-medium text-text">{t.groups[g]}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(sets / maxSets) * 100}%` }} />
                </span>
                <span className="tabular w-20 shrink-0 text-right text-text-2">
                  {freq}× · {g === 'cardio' ? '—' : `${formatDecimal(sets)} s`}
                </span>
              </li>
            ))}
          </ul>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3 space-y-2">
        {analysis.conflicts.map((c) => (
          <p key={c.dates.join()} className="flex gap-2 rounded-xl bg-warning-soft px-3 py-2.5 text-caption text-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            {c.message}
          </p>
        ))}
        {analysis.sameDayDoubles.length ? (
          <p className="flex gap-2 rounded-xl bg-info-soft px-3 py-2.5 text-caption text-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            Tienes {analysis.sameDayDoubles.length === 1 ? 'un día' : `${analysis.sameDayDoubles.length} días`} con más de una sesión.
          </p>
        ) : null}
        {analysis.plannedSessions > 0 && analysis.conflicts.length === 0 ? (
          <p className="flex gap-2 rounded-xl bg-success-soft px-3 py-2.5 text-caption text-text">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            Sin conflictos de recuperación evidentes en la planificación.
          </p>
        ) : null}
      </div>
    </section>
  );
}
