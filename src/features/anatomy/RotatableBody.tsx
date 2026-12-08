import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import { Rotate3d } from 'lucide-react';
import type { MuscleId } from '@/domain/types';
import { BodyMap, type MuscleFill } from './BodyMap';

const DRAG_THRESHOLD = 6;
const DEG_PER_PX = 0.7;

/**
 * Figura que se gira con el dedo: delante y detrás son las dos caras de una misma pieza en 3D.
 * Al soltar se asienta en la cara más cercana. Un toque sin arrastrar selecciona el músculo;
 * el botón de girar ofrece la misma acción sin gesto (teclado y lectores de pantalla).
 */
export function RotatableBody({
  fill,
  glow,
  selected,
  onSelect,
  className,
}: {
  fill: MuscleFill;
  glow?: (m: MuscleId) => boolean;
  selected?: MuscleId | null;
  onSelect: (m: MuscleId) => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [nudge, setNudge] = useState(0);
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  // Pequeño giro de bienvenida para que se note que la figura se puede rotar.
  useEffect(() => {
    if (reduce) return;
    const a = window.setTimeout(() => setNudge(-26), 500);
    const b = window.setTimeout(() => setNudge(0), 1150);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [reduce]);

  const snapped = Math.round(angle / 180) * 180;
  const back = Math.abs(Math.round(angle / 180)) % 2 === 1;

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // Un arrastre táctil puede no generar `click`: nunca arrastres el bloqueo al siguiente toque.
    swallowClick.current = false;
    drag.current = { x: e.clientX, from: snapped, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setAngle(d.from + dx * DEG_PER_PX);
  };
  const end = () => {
    if (drag.current?.moved) {
      swallowClick.current = true;
      setAngle((a) => Math.round(a / 180) * 180);
    }
    drag.current = null;
    setDragging(false);
  };

  const shown = dragging ? angle : snapped + nudge;
  const face = (hidden: boolean) => ({ backfaceVisibility: 'hidden' as const, WebkitBackfaceVisibility: 'hidden' as const, pointerEvents: hidden && !dragging ? ('none' as const) : undefined });

  return (
    <div className={className}>
      <div
        className="relative touch-pan-y select-none"
        style={{ perspective: 1100 }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
        onClickCapture={(e) => {
          if (!swallowClick.current) return;
          swallowClick.current = false;
          e.stopPropagation();
        }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-x-[8%] bottom-[-2%] h-[9%] rounded-[50%] bg-[radial-gradient(closest-side,var(--hero-glow),transparent)] opacity-80" />
        <div
          className="relative"
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateY(${shown}deg)`,
            transition: dragging || reduce ? 'none' : 'transform 0.65s cubic-bezier(0.2, 0.8, 0.2, 1)',
          }}
        >
          <div style={face(back)}>
            <BodyMap view="front" fill={fill} glow={glow} selected={selected} onSelect={onSelect} className="h-auto w-full" />
          </div>
          <div className="absolute inset-0" style={{ ...face(!back), transform: 'rotateY(180deg)' }}>
            <BodyMap view="back" fill={fill} glow={glow} selected={selected} onSelect={onSelect} className="h-auto w-full" />
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setAngle(snapped + 180)}
          aria-label={back ? 'Girar: ver de frente' : 'Girar: ver de espaldas'}
          className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3.5 text-caption font-semibold whitespace-nowrap text-text-2 active:bg-surface-2"
        >
          <Rotate3d className="size-4 text-accent" aria-hidden />
          {back ? 'Espalda' : 'Frente'}
          <span className="font-medium text-text-3">· desliza para girar</span>
        </button>
      </div>
    </div>
  );
}
