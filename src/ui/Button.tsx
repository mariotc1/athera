import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-text hover:bg-accent-hover active:brightness-95 shadow-[0_10px_28px_-10px_var(--accent-glow)]',
  secondary: 'bg-surface-2 text-text hover:bg-surface-3 border border-border/60',
  subtle: 'bg-accent-soft text-accent hover:brightness-[1.03]',
  outline: 'border border-border-strong bg-transparent text-text hover:bg-surface-2',
  ghost: 'text-text-2 hover:bg-surface-2 hover:text-text',
  danger: 'bg-danger-soft text-danger hover:brightness-[1.03]',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-caption gap-1.5 rounded-xl',
  md: 'h-11 px-4.5 text-body gap-2 rounded-[14px]',
  lg: 'h-14 px-6 text-headline gap-2.5 rounded-[18px]',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, iconRight, loading, block, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center font-semibold tracking-[-0.01em] transition-[background-color,transform,filter,color] duration-150 active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100',
        variants[variant],
        sizes[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-[1.1em] animate-spin" aria-hidden /> : icon}
      {children}
      {iconRight}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'ghost' | 'secondary' | 'primary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

const iconVariants = {
  ghost: 'text-text-2 hover:bg-surface-2 hover:text-text',
  secondary: 'bg-surface-2 text-text hover:bg-surface-3 border border-border/60',
  primary: 'bg-accent text-accent-text hover:bg-accent-hover',
  danger: 'text-danger hover:bg-danger-soft',
};

const iconSizes = { sm: 'size-9 rounded-xl', md: 'size-11 rounded-[14px]', lg: 'size-14 rounded-[18px]' };

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = 'ghost', size = 'md', className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center transition-[background-color,transform,color] duration-150 active:scale-95 disabled:opacity-40',
        iconVariants[variant],
        iconSizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
