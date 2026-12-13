/** Punto que late (salvo con movimiento reducido) sobre el icono de una pestaña con novedades. */
export function NavDot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={`absolute flex size-2.5 ${className ?? ''}`}>
      <span className="absolute inline-flex size-full rounded-full bg-accent opacity-75 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2.5 rounded-full bg-accent ring-2 ring-bg-elevated" />
    </span>
  );
}
