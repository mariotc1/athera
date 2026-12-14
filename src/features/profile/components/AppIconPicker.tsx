import { Check } from 'lucide-react';
import type { AppIcon } from '@/domain/types';
import { cn } from '@/lib/cn';
import { APP_ICON_FILES } from '@/lib/appIcon';
import { usePreferences, useUpdatePreferences } from '../hooks/usePreferences';

const OPTIONS: { value: AppIcon; label: string }[] = [
  { value: 'dark', label: 'Oscuro' },
  { value: 'light', label: 'Claro' },
];

/** Elegir el icono de la app: oscuro o claro. Se usa al instalarla. */
export function AppIconPicker({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const value = prefs?.appIcon ?? 'dark';
  return (
    <div role="radiogroup" aria-label="Icono de la app" className="flex shrink-0 gap-3">
      {OPTIONS.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => void update({ appIcon: o.value })} className="flex shrink-0 flex-col items-center gap-1.5">
            <span className={cn('relative rounded-[24%] p-[3px] ring-2 transition-colors', on ? 'ring-accent' : 'ring-transparent')}>
              <img src={APP_ICON_FILES[o.value].preview} alt="" className={cn('shrink-0 rounded-[22%] border border-border', size === 'sm' ? 'size-11' : 'size-14')} />
              {on ? (
                <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-accent text-accent-text ring-2 ring-surface">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
              ) : null}
            </span>
            <span className={cn('text-caption font-medium', on ? 'text-text' : 'text-text-2')}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
