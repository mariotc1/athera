import type { CardioMetrics, WorkoutExercise } from '@/domain/types';
import { formatPace, formatSpeed } from '@/lib/format';
import { NumericCell } from './NumericCell';

/** Registro de cardio: solo métricas introducidas por el usuario; nada se inventa. */
export function CardioPanel({ we, onChange }: { we: WorkoutExercise; onChange: (cardio: CardioMetrics) => void }) {
  const c = we.cardio ?? {};
  const set = (changes: Partial<CardioMetrics>) => onChange({ ...c, ...changes });
  const minutes = c.durationSec ? Math.round((c.durationSec / 60) * 10) / 10 : null;
  const fields: { label: string; unit: string; value: number | null; onCommit: (v: number | null) => void; decimals?: boolean }[] = [
    { label: 'Duración', unit: 'min', value: minutes, onCommit: (v) => set({ durationSec: v === null ? undefined : Math.round(v * 60) }) },
    { label: 'Distancia', unit: 'km', value: c.distanceKm ?? null, onCommit: (v) => set({ distanceKm: v ?? undefined }) },
    { label: 'Inclinación', unit: '%', value: c.inclinePct ?? null, onCommit: (v) => set({ inclinePct: v ?? undefined }) },
    { label: 'FC media', unit: 'ppm', value: c.avgHeartRate ?? null, decimals: false, onCommit: (v) => set({ avgHeartRate: v ?? undefined }) },
    { label: 'Calorías', unit: 'kcal', value: c.calories ?? null, decimals: false, onCommit: (v) => set({ calories: v ?? undefined }) },
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {fields.map((f) => (
          <label key={f.label} className="block">
            <span className="mb-1 block px-1 text-micro font-semibold tracking-wide text-text-3 uppercase">
              {f.label} <span className="normal-case">({f.unit})</span>
            </span>
            <NumericCell label={`${f.label} (${f.unit})`} value={f.value} decimals={f.decimals ?? true} onCommit={f.onCommit} placeholder="—" />
          </label>
        ))}
      </div>
      {c.durationSec && c.distanceKm ? (
        <p className="tabular rounded-xl bg-surface-2 px-3 py-2 text-caption text-text-2">
          Ritmo medio {formatPace(c.durationSec, c.distanceKm)} · Velocidad {formatSpeed(c.durationSec, c.distanceKm)}
        </p>
      ) : null}
      <p className="px-1 text-caption text-text-3">Frecuencia cardiaca y calorías solo si las conoces (pulsómetro, máquina). ATHÉRA no las estima.</p>
    </div>
  );
}
