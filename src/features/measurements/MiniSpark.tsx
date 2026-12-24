/** Tendencia mínima de una medida: una línea suave con el último punto marcado. Sin ejes ni texto. */
export function MiniSpark({ values, className, color = 'var(--accent)' }: { values: readonly number[]; className?: string; color?: string }) {
  if (values.length < 2) return null;
  const W = 64;
  const H = 20;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (W - 4) + 2, H - 3 - ((v - min) / span) * (H - 6)] as const);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1]!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className ?? 'h-5 w-16'} aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
      <circle cx={lx} cy={ly} r={2.4} fill={color} />
    </svg>
  );
}
