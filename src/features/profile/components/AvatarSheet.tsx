import { useRef } from 'react';
import { Camera, Check } from 'lucide-react';
import type { Avatar as AvatarPref, AvatarColor, AvatarIcon } from '@/domain/types';
import { cn } from '@/lib/cn';
import { squareThumbnail } from '@/lib/image';
import { toast } from '@/stores/uiStore';
import { Sheet } from '@/ui';
import { Avatar } from '@/ui/Avatar';
import { AVATAR_COLORS, AVATAR_ICONS } from '@/ui/avatarStyle';
import { useUpdatePreferences } from '../hooks/usePreferences';

const ICONS = Object.keys(AVATAR_ICONS) as AvatarIcon[];
const COLORS = Object.keys(AVATAR_COLORS) as AvatarColor[];
const ICON_LABEL: Record<AvatarIcon, string> = { dumbbell: 'Mancuerna', flame: 'Llama', zap: 'Rayo', mountain: 'Montaña', bike: 'Bici', footprints: 'Huellas', heart: 'Corazón', trophy: 'Trofeo', waves: 'Olas', target: 'Diana' };
const COLOR_LABEL: Record<AvatarColor, string> = { lime: 'Lima', blue: 'Azul', violet: 'Violeta', orange: 'Naranja', rose: 'Rosa', cyan: 'Turquesa', graphite: 'Grafito' };

/** Elegir avatar: tu inicial, un icono, Atlas o una foto tuya, y el color de fondo. Se guarda al tocar. */
export function AvatarSheet({ open, onClose, avatar, name }: { open: boolean; onClose: () => void; avatar?: AvatarPref; name: string }) {
  const update = useUpdatePreferences();
  const file = useRef<HTMLInputElement>(null);
  const current: AvatarPref = avatar ?? { type: 'initial', color: 'lime' };
  const set = (next: Partial<AvatarPref>) => void update({ avatar: { ...current, ...next } });
  const isOn = (a: Partial<AvatarPref>) => a.type === current.type && (a.type !== 'icon' || a.icon === current.icon);

  const options: { key: string; value: Partial<AvatarPref>; label: string }[] = [
    { key: 'initial', value: { type: 'initial' }, label: 'Tu inicial' },
    { key: 'atlas', value: { type: 'atlas' }, label: 'Atlas' },
    ...ICONS.map((icon) => ({ key: icon, value: { type: 'icon' as const, icon }, label: ICON_LABEL[icon] })),
  ];

  return (
    <Sheet open={open} onClose={onClose} title="Tu avatar">
      <div className="space-y-5">
        <div className="flex justify-center">
          <Avatar avatar={current} name={name} className="size-24 ring-4 ring-accent/20 ring-offset-4 ring-offset-surface" />
        </div>

        <div role="radiogroup" aria-label="Avatar" className="grid grid-cols-5 gap-3">
          <button
            type="button"
            aria-label="Usar una foto"
            onClick={() => file.current?.click()}
            className={cn('flex aspect-square items-center justify-center rounded-full border-2 border-dashed text-text-2 active:bg-surface-2', current.type === 'photo' ? 'border-accent' : 'border-border')}
          >
            {current.type === 'photo' && current.photo ? <img src={current.photo} alt="" className="size-full rounded-full object-cover p-0.5" /> : <Camera className="size-5" aria-hidden />}
          </button>
          {options.map((o) => {
            const on = isOn(o.value);
            return (
              <button key={o.key} type="button" role="radio" aria-checked={on} aria-label={o.label} onClick={() => set(o.value)} className={cn('relative rounded-full p-0.5 ring-2 transition-colors', on ? 'ring-accent' : 'ring-transparent')}>
                <Avatar avatar={{ ...current, ...o.value, photo: undefined }} name={name} className="aspect-square size-full" />
              </button>
            );
          })}
        </div>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              set({ type: 'photo', photo: await squareThumbnail(f) });
            } catch {
              toast.error('No se pudo leer esa imagen');
            }
          }}
        />

        <div>
          <p className="mb-2 px-1 text-caption font-semibold text-text-2">Color</p>
          <div role="radiogroup" aria-label="Color" className="flex justify-between">
            {COLORS.map((c) => {
              const on = c === current.color;
              const col = AVATAR_COLORS[c];
              return (
                <button key={c} type="button" role="radio" aria-checked={on} aria-label={COLOR_LABEL[c]} onClick={() => set({ color: c })} className={cn('flex size-10 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-surface transition-colors', on ? 'ring-accent' : 'ring-transparent')} style={{ background: `linear-gradient(145deg, ${col.from}, ${col.to})` }}>
                  {on ? <Check className="size-4" style={{ color: col.ink }} strokeWidth={3} aria-hidden /> : null}
                </button>
              );
            })}
          </div>
          {current.type === 'photo' ? <p className="mt-2 px-1 text-caption text-text-3">El color se aplica a la inicial, los iconos y Atlas.</p> : null}
        </div>
      </div>
    </Sheet>
  );
}
