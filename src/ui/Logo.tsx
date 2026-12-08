import { cn } from '@/lib/cn';

/** Logotipo oficial de ATHÉRA. Cambia con el tema; por defecto usa la versión oscura. */
export function LogoMark({ className, title = 'ATHÉRA' }: { className?: string; title?: string }) {
  return (
    <span
      className={cn('relative inline-block shrink-0 overflow-hidden rounded-[22%]', className ?? 'size-8')}
      role="img"
      aria-label={title}
    >
      <img
        src="/logo-light.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 size-full dark:hidden"
        draggable={false}
      />
      <img
        src="/logo-dark.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 hidden size-full dark:block"
        draggable={false}
      />
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn('text-[1.05rem] font-extrabold tracking-[0.18em] text-text', className)}>ATHÉRA</span>;
}
