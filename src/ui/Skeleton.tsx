import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-xl bg-surface-2', className)} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-4 px-4 pt-6" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-40 w-full rounded-[22px]" />
      <Skeleton className="h-24 w-full rounded-[22px]" />
      <Skeleton className="h-24 w-full rounded-[22px]" />
    </div>
  );
}
