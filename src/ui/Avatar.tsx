import type { Avatar as AvatarPref } from '@/domain/types';
import { cn } from '@/lib/cn';
import { AVATAR_COLORS, AVATAR_ICONS } from './avatarStyle';
import { Mascot } from './Mascot';

/** Avatar del perfil: foto, icono, Atlas o la inicial del nombre, sobre su color. */
export function Avatar({ avatar, name, className }: { avatar?: AvatarPref; name: string; className?: string }) {
  const a = avatar ?? { type: 'initial', color: 'lime' };
  const color = AVATAR_COLORS[a.color];
  const Icon = a.type === 'icon' && a.icon ? AVATAR_ICONS[a.icon] : null;
  return (
    <span
      className={cn('relative flex shrink-0 items-center justify-center overflow-hidden rounded-full', className ?? 'size-14')}
      style={{ background: `linear-gradient(145deg, ${color.from}, ${color.to})`, color: color.ink, containerType: 'size' }}
      aria-hidden
    >
      {a.type === 'photo' && a.photo ? (
        <img src={a.photo} alt="" className="size-full object-cover" draggable={false} />
      ) : a.type === 'atlas' ? (
        <Mascot mood="happy" className="size-[78%]" float={false} />
      ) : Icon ? (
        <Icon className="size-[46%]" strokeWidth={2.2} />
      ) : (
        <span className="text-[44cqh] leading-none font-bold">{(name.trim() || 'A').charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}
