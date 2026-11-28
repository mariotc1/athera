import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Chip({
  selected,
  onClick,
  children,
  icon,
  className,
  showCheck = false,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  showCheck?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-caption font-semibold transition-colors active:scale-[0.98]',
        selected
          ? 'border-accent bg-accent text-accent-text'
          : 'border-border bg-surface text-text-2 hover:border-border-strong hover:text-text',
        className,
      )}
    >
      {selected && showCheck ? <Check className="size-3.5" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  multiple = true,
  className,
  scroll = false,
}: {
  options: readonly { value: T; label: string }[];
  value: readonly T[];
  onChange: (value: T[]) => void;
  multiple?: boolean;
  className?: string;
  scroll?: boolean;
}) {
  const toggle = (v: T) => {
    if (!multiple) return onChange([v]);
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  return (
    <div className={cn('flex gap-2', scroll ? 'scrollbar-none -mx-4 overflow-x-auto px-4' : 'flex-wrap', className)}>
      {options.map((o) => (
        <Chip key={o.value} selected={value.includes(o.value)} onClick={() => toggle(o.value)} showCheck={multiple}>
          {o.label}
        </Chip>
      ))}
    </div>
  );
}
