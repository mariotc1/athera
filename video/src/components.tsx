import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, EASE, FONT } from './theme';

/** Fondo negro con un halo lima que respira despacio, para que nada parezca plano. */
export function Backdrop({ glowY = 0.42, strength = 0.16 }: { glowY?: number; strength?: number }) {
  const frame = useCurrentFrame();
  const breathe = 1 + Math.sin(frame / 45) * 0.06;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse ${60 * breathe}% ${42 * breathe}% at 50% ${glowY * 100}%, rgba(198,240,106,${strength}), rgba(198,240,106,0) 70%)`,
        }}
      />
    </AbsoluteFill>
  );
}

/** Si es falso, los titulares no se pintan (dejan su hueco): versión para poner textos propios en CapCut. */
export const ShowText = createContext(true);

/**
 * Titular que aparece palabra a palabra: cada una sube desde abajo, se desenfoca al entrar y se
 * posa con la curva suave. `accent` pinta en lima las palabras indicadas.
 */
export function Headline({
  text,
  delay = 0,
  size = 84,
  weight = 800,
  color = C.text,
  accent = [],
  align = 'center',
  stagger = 3,
  style,
}: {
  text: string;
  delay?: number;
  size?: number;
  weight?: number;
  color?: string;
  accent?: string[];
  align?: 'center' | 'left';
  stagger?: number;
  style?: CSSProperties;
}) {
  const frame = useCurrentFrame();
  const visible = useContext(ShowText);
  const words = text.split(' ');
  return (
    <div
      style={{
        visibility: visible ? undefined : 'hidden',
        fontFamily: FONT,
        fontSize: size,
        fontWeight: weight,
        letterSpacing: '-0.035em',
        lineHeight: 1.05,
        color,
        textAlign: align,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        columnGap: size * 0.26,
        ...style,
      }}
    >
      {words.map((w, i) => {
        const t = interpolate(frame - delay - i * stagger, [0, 18], [0, 1], { easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * 0.12 }}>
            <span
              style={{
                display: 'inline-block',
                transform: `translateY(${(1 - t) * 70}%)`,
                opacity: t,
                filter: `blur(${(1 - t) * 8}px)`,
                color: accent.includes(w.replace(/[.,]/g, '')) ? C.volt : undefined,
              }}
            >
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** Fundido de salida al final de una escena (para encadenarlas sin cortes secos). */
export function FadeOut({ at, duration = 10, children }: { at: number; duration?: number; children: ReactNode }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [at, at + duration], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const blur = interpolate(frame, [at, at + duration], [0, 4], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ opacity: o, filter: `blur(${blur}px)` }}>{children}</AbsoluteFill>;
}

/**
 * Un iPhone dibujado (titanio oscuro, isla dinámica, reflejo) con lo que se le pase en pantalla.
 * `width` es el ancho del teléfono en píxeles del vídeo.
 */
export function Phone({ width = 560, children, style }: { width?: number; children: ReactNode; style?: CSSProperties }) {
  const bezel = width * 0.035;
  const radius = width * 0.17;
  const screenW = width - bezel * 2;
  const screenH = screenW * (2556 / 1179);
  return (
    <div
      style={{
        width,
        height: screenH + bezel * 2,
        borderRadius: radius,
        padding: bezel,
        background: 'linear-gradient(145deg, #3a3d3c 0%, #151716 35%, #0b0c0c 65%, #2d302f 100%)',
        boxShadow: `0 0 0 ${width * 0.004}px #4a4e4c inset, 0 ${width * 0.08}px ${width * 0.2}px rgba(0,0,0,0.8), 0 0 ${width * 0.25}px rgba(198,240,106,0.12)`,
        position: 'relative',
        ...style,
      }}
    >
      <div style={{ position: 'relative', width: screenW, height: screenH, borderRadius: radius - bezel, overflow: 'hidden', background: '#000' }}>
        {children}
        <StatusBar width={screenW} />
        {/* Isla dinámica */}
        <div style={{ position: 'absolute', top: screenH * 0.013, left: '50%', width: screenW * 0.31, height: screenW * 0.09, transform: 'translateX(-50%)', borderRadius: 999, background: '#000' }} />
        {/* Reflejo del cristal */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 32%)', pointerEvents: 'none' }} />
      </div>
    </div>
  );
}

/** Una captura fija dentro del teléfono, con un desplazamiento vertical opcional (scroll). */
export function Screen({ src, scrollFrom = 0, scrollTo = 0, duration = 1 }: { src: string; scrollFrom?: number; scrollTo?: number; duration?: number }) {
  const frame = useCurrentFrame();
  const y = interpolate(frame, [0, duration], [scrollFrom, scrollTo], { easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <Img src={staticFile(`footage/stills/${src}.png`)} style={{ width: '100%', transform: `translateY(${-y}%)` }} />;
}

/** Entrada del teléfono: sube desde abajo con un muelle suave y un leve giro en 3D que se endereza. */
export function PhoneEnter({ children, delay = 0, from = 'bottom', style }: { children: ReactNode; delay?: number; from?: 'bottom' | 'right' | 'left'; style?: CSSProperties }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 200, mass: 1.1, stiffness: 70 } });
  const drift = Math.sin(frame / 50) * 4;
  const tx = from === 'right' ? (1 - p) * 500 : from === 'left' ? (1 - p) * -500 : 0;
  const ty = from === 'bottom' ? (1 - p) * 700 : 0;
  return (
    <div
      style={{
        transform: `perspective(2200px) translate(${tx}px, ${ty + drift}px) rotateX(${(1 - p) * 18}deg) rotateY(${(1 - p) * (from === 'left' ? 16 : -16)}deg)`,
        opacity: Math.min(1, p * 1.6),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Barra de estado del iPhone (hora, cobertura, wifi y batería) sobre el hueco que deja la app. */
function StatusBar({ width }: { width: number }) {
  const u = width / 393;
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 54 * u, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `${4 * u}px ${34 * u}px 0 ${44 * u}px`, fontFamily: FONT, color: '#fff' }}>
      <span style={{ fontSize: 17 * u, fontWeight: 600, letterSpacing: '-0.01em' }}>9:41</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 * u }}>
        <svg width={18 * u} height={12 * u} viewBox="0 0 18 12" fill="#fff">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width={16 * u} height={12 * u} viewBox="0 0 16 12" fill="#fff">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.2 10.2 0 0 0 8 .4 10.2 10.2 0 0 0 .8 3.3L2 4.6a8.4 8.4 0 0 1 6-2.4Z" />
          <path d="M8 5.6c1.4 0 2.6.5 3.6 1.4l1.2-1.3A7 7 0 0 0 8 3.8a7 7 0 0 0-4.8 1.9L4.4 7c1-.9 2.2-1.4 3.6-1.4Z" />
          <path d="M8 9c.6 0 1.1.2 1.5.6L8 11.2 6.5 9.6c.4-.4.9-.6 1.5-.6Z" />
        </svg>
        <svg width={27 * u} height={13 * u} viewBox="0 0 27 13">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" fill="none" stroke="rgba(255,255,255,0.4)" />
          <rect x="2" y="2" width="20" height="9" rx="2.5" fill="#fff" />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="rgba(255,255,255,0.4)" />
        </svg>
      </span>
    </div>
  );
}
