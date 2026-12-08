import type { ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';

const axisTick = { fill: 'var(--text-3)', fontSize: 11 };

/** Formato compacto para ejes: 1600 → 1,6k; 12500 → 12,5k. Los valores exactos van en el tooltip. */
const oneDecimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const axisFormat = (v: number) => (Math.abs(v) >= 1000 ? `${oneDecimal.format(v / 1000)}k` : oneDecimal.format(v));

function ChartTooltip({ active, payload, label, format, labelFormat }: Partial<TooltipContentProps<number, string>> & { format: (v: number) => string; labelFormat?: (l: string) => string }) {
  if (!active || !payload?.length) return null;
  const v = payload[0]?.value;
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 shadow-raised">
      <p className="text-micro font-semibold text-text-3">{labelFormat ? labelFormat(String(label)) : String(label)}</p>
      <p className="tabular text-caption font-bold text-text">{typeof v === 'number' ? format(v) : '—'}</p>
    </div>
  );
}

/** Barras de una sola serie (una medida, un eje). */
export function SingleBarChart({
  data,
  dataKey,
  xKey,
  format,
  xFormat,
  labelFormat,
  height = 180,
  ariaLabel,
}: {
  data: object[];
  dataKey: string;
  xKey: string;
  format: (v: number) => string;
  xFormat?: (v: string) => string;
  labelFormat?: (l: string) => string;
  height?: number;
  ariaLabel: string;
}) {
  return (
    <div role="img" aria-label={ariaLabel} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
          <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={false} tickFormatter={xFormat} interval="preserveStartEnd" minTickGap={12} />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} tickFormatter={axisFormat} width={44} allowDecimals={false} />
          <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<ChartTooltip format={format} labelFormat={labelFormat} />} />
          <Bar dataKey={dataKey} fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Línea de una sola serie con marcadores visibles. */
export function SingleLineChart({
  data,
  dataKey,
  xKey,
  format,
  xFormat,
  labelFormat,
  height = 200,
  ariaLabel,
  dashed,
}: {
  data: object[];
  dataKey: string;
  xKey: string;
  format: (v: number) => string;
  xFormat?: (v: string) => string;
  labelFormat?: (l: string) => string;
  height?: number;
  ariaLabel: string;
  /** Línea discontinua para métricas estimadas. */
  dashed?: boolean;
}) {
  return (
    <div role="img" aria-label={ariaLabel} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={false} tickFormatter={xFormat} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} tickFormatter={axisFormat} width={44} domain={['auto', 'auto']} />
          <Tooltip cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }} content={<ChartTooltip format={format} labelFormat={labelFormat} />} />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke="var(--accent)"
            strokeWidth={2}
            strokeDasharray={dashed ? '5 4' : undefined}
            dot={{ r: 4, fill: 'var(--accent)', stroke: 'var(--surface)', strokeWidth: 2 }}
            activeDot={{ r: 6, stroke: 'var(--surface)', strokeWidth: 2 }}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Barras horizontales simples (HTML) para comparar magnitudes entre categorías. */
export function HorizontalBars({ rows, format, emptyLabel }: { rows: { key: string; label: ReactNode; value: number; hint?: string }[]; format: (v: number) => string; emptyLabel?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.every((r) => r.value === 0)) return <p className="text-caption text-text-3">{emptyLabel ?? 'Sin datos en este periodo.'}</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-caption" title={r.hint}>
          <span className="truncate font-medium text-text">{r.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-surface-2">
            <span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="tabular text-right font-semibold text-text-2">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}
