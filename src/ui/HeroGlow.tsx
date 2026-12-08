/** Halo superior con el color de marca, detrás de la cabecera de las pantallas principales. */
export function HeroGlow({ height = 440 }: { height?: number }) {
  return <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 -top-px" style={{ height }} />;
}
