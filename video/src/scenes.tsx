import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClipPlayer } from './ClipPlayer';
import { Backdrop, FadeOut, Headline, Phone, PhoneEnter, Screen } from './components';
import { C, EASE, FONT, s } from './theme';

/** Frase de apertura sobre negro, en tres golpes. */
export function Hook({ lines, duration }: { lines: { text: string; color?: string; accent?: string[] }[]; duration: number }) {
  return (
    <AbsoluteFill>
      <Backdrop strength={0.08} glowY={0.5} />
      <FadeOut at={duration - 10}>
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 90, gap: 6 }}>
          {lines.map((l, i) => (
            <Headline key={i} text={l.text} delay={s(0.15) + i * s(0.9)} size={80} color={l.color} accent={l.accent} />
          ))}
        </AbsoluteFill>
      </FadeOut>
    </AbsoluteFill>
  );
}

/** El logo aparece con un destello que lo recorre, el nombre se abre letra a letra y la frase debajo. */
export function LogoReveal({ duration, tagline = 'Entrena con propósito.' }: { duration: number; tagline?: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 90 } });
  const sweep = interpolate(frame, [s(0.3), s(1.3)], [-120, 220], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const letters = 'ATHÉRA'.split('');
  return (
    <AbsoluteFill>
      <Backdrop strength={0.22} glowY={0.45} />
      <FadeOut at={duration - 10}>
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: 220, height: 220, borderRadius: 52, overflow: 'hidden', transform: `scale(${0.6 + pop * 0.4})`, opacity: Math.min(1, pop * 1.5), boxShadow: '0 0 120px rgba(198,240,106,0.35)' }}>
            <Img src={staticFile('footage/logo.webp')} style={{ width: '100%', height: '100%' }} />
            <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(105deg, transparent ${sweep - 30}%, rgba(255,255,255,0.45) ${sweep}%, transparent ${sweep + 30}%)` }} />
          </div>
          <div style={{ marginTop: 54, display: 'flex', fontFamily: FONT, fontWeight: 800, fontSize: 92, letterSpacing: '0.16em', color: C.text }}>
            {letters.map((l, i) => {
              const t = interpolate(frame - s(0.45) - i * 2.5, [0, 16], [0, 1], { easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              return (
                <span key={i} style={{ opacity: t, transform: `translateY(${(1 - t) * 30}px)`, filter: `blur(${(1 - t) * 6}px)` }}>
                  {l}
                </span>
              );
            })}
          </div>
          <Headline text={tagline} delay={s(1.2)} size={46} weight={600} color={C.text2} accent={['propósito']} style={{ marginTop: 22 }} />
        </AbsoluteFill>
      </FadeOut>
    </AbsoluteFill>
  );
}

/**
 * La escena tipo de producto: titular arriba (y un subtítulo), el teléfono subiendo con lo que se le
 * pase, y un zoom lento para que nunca esté quieto.
 */
export function Feature({
  title,
  accent = [],
  subtitle,
  duration,
  children,
  phoneWidth = 660,
  zoomTo = 1.04,
  phoneTop = 320,
  whole = false,
}: {
  title: string;
  accent?: string[];
  subtitle?: string;
  duration: number;
  children: React.ReactNode;
  phoneWidth?: number;
  zoomTo?: number;
  phoneTop?: number;
  /** El teléfono entero a la vista (cuando lo importante pasa abajo de la pantalla). */
  whole?: boolean;
}) {
  const frame = useCurrentFrame();
  if (whole) {
    phoneWidth = 470;
    phoneTop = 270;
    zoomTo = 1;
  }
  const zoom = interpolate(frame, [0, duration], [1, zoomTo], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill>
      <Backdrop strength={0.14} glowY={0.75} />
      <FadeOut at={duration - 10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 86 }}>
          {/* Los titulares largos, un punto más pequeños: siempre en una línea. */}
          <Headline text={title} accent={accent} size={title.length > 25 ? 60 : 72} style={{ maxWidth: 980 }} />
          {subtitle ? <Headline text={subtitle} delay={s(0.5)} size={36} weight={500} color={C.text2} style={{ marginTop: 14, maxWidth: 860 }} stagger={1.5} /> : null}
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', top: phoneTop, transform: `scale(${zoom})`, transformOrigin: '50% 0%' }}>
          <PhoneEnter delay={s(0.25)}>
            <Phone width={phoneWidth}>{children}</Phone>
          </PhoneEnter>
        </AbsoluteFill>
        {/* El teléfono se funde con el fondo abajo, como en los anuncios de producto. */}
        {whole ? null : <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0) 78%, #000 98%)', pointerEvents: 'none' }} />}
      </FadeOut>
    </AbsoluteFill>
  );
}

/** Dos teléfonos a la vez, ligeramente girados, para enseñar dos pantallas que van juntas. */
export function Duo({ title, accent = [], subtitle, duration, left, right }: { title: string; accent?: string[]; subtitle?: string; duration: number; left: string; right: string }) {
  return (
    <AbsoluteFill>
      <Backdrop strength={0.14} glowY={0.75} />
      <FadeOut at={duration - 10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 86 }}>
          <Headline text={title} accent={accent} size={72} style={{ maxWidth: 940 }} />
          {subtitle ? <Headline text={subtitle} delay={s(0.5)} size={36} weight={500} color={C.text2} style={{ marginTop: 14, maxWidth: 860 }} stagger={1.5} /> : null}
        </AbsoluteFill>
        <AbsoluteFill style={{ top: 380, flexDirection: 'row', justifyContent: 'center', gap: 40 }}>
          <PhoneEnter delay={s(0.2)} from="left" style={{ transform: 'rotate(-4deg)' }}>
            <Phone width={440}>
              <Screen src={left} />
            </Phone>
          </PhoneEnter>
          <PhoneEnter delay={s(0.45)} from="right" style={{ marginTop: 70 }}>
            <Phone width={440}>
              <Screen src={right} />
            </Phone>
          </PhoneEnter>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0) 78%, #000 98%)', pointerEvents: 'none' }} />
      </FadeOut>
    </AbsoluteFill>
  );
}

/** La tarjeta para compartir, flotando y girando despacio con su brillo. */
export function ShareCardScene({ duration, title = 'Y compártelo.', subtitle = 'Tu entreno, tu semana o tu mes, listos para tus historias.' }: { duration: number; title?: string; subtitle?: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - s(0.3), fps, config: { damping: 200, stiffness: 60 } });
  const rot = interpolate(frame, [0, duration], [-10, 6]);
  return (
    <AbsoluteFill>
      <Backdrop strength={0.2} glowY={0.68} />
      <FadeOut at={duration - 10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 86 }}>
          <Headline text={title} accent={['compártelo']} size={72} />
          <Headline text={subtitle} delay={s(0.5)} size={36} weight={500} color={C.text2} style={{ marginTop: 14, maxWidth: 860 }} stagger={1.5} />
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', top: 330 }}>
          <div style={{ transform: `perspective(1800px) translateY(${(1 - p) * 400}px) rotateY(${rot}deg) rotateX(${(1 - p) * 20 + 4}deg)`, opacity: Math.min(1, p * 1.5) }}>
            <Img src={staticFile('footage/stills/share-card.png')} style={{ width: 540, borderRadius: 34, boxShadow: '0 60px 140px rgba(0,0,0,0.85), 0 0 140px rgba(198,240,106,0.18)' }} />
          </div>
        </AbsoluteFill>
      </FadeOut>
    </AbsoluteFill>
  );
}

/** Cierre: logo, promesa en tres palabras y dónde conseguirla. */
export function EndCard({ duration }: { duration: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 100 } });
  const pills = ['Gratis', 'Sin cuentas', 'Sin anuncios'];
  return (
    <AbsoluteFill>
      <Backdrop strength={0.24} glowY={0.4} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ width: 170, height: 170, borderRadius: 40, overflow: 'hidden', transform: `scale(${0.7 + pop * 0.3})`, opacity: Math.min(1, pop * 1.4), boxShadow: '0 0 110px rgba(198,240,106,0.35)' }}>
          <Img src={staticFile('footage/logo.webp')} style={{ width: '100%', height: '100%' }} />
        </div>
        <Headline text="ATHÉRA" delay={s(0.25)} size={96} style={{ marginTop: 40, letterSpacing: '0.14em' }} />
        <Headline text="Entrena con propósito." delay={s(0.6)} size={44} weight={600} color={C.text2} accent={['propósito']} />
        <div style={{ display: 'flex', gap: 16, marginTop: 52 }}>
          {pills.map((p, i) => {
            const t = interpolate(frame - s(1.1) - i * 5, [0, 16], [0, 1], { easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={p} style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: C.volt, padding: '14px 28px', borderRadius: 999, border: '2px solid rgba(198,240,106,0.45)', background: 'rgba(198,240,106,0.08)', opacity: t, transform: `translateY(${(1 - t) * 20}px)` }}>
                {p}
              </div>
            );
          })}
        </div>
        <Headline text="athera-pi.vercel.app" delay={s(1.7)} size={40} weight={700} color={C.text} style={{ marginTop: 56 }} />
        <Headline text="Se instala desde el navegador en 10 segundos." delay={s(2)} size={30} weight={500} color={C.text3} style={{ marginTop: 10 }} stagger={1} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export { ClipPlayer, Screen };

/** Unas notas del móvil que se escriben solas, desordenadas: cómo apunta casi todo el mundo. */
export function NotesPain({ duration, title, subtitle }: { duration: number; title: string; subtitle: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = ['Lunes pecho', 'press banca 60x8 60x8 57,5x?', 'aperturas 3x12 (creo)', '', 'Martes… ¿espalda o pierna?', 'sentadilla ¿cuánto era la última vez?', 'remo 50x10 50x9 ¿subo?'];
  const text = lines.join('\n');
  const typed = Math.floor(interpolate(frame, [s(0.6), duration - s(1.2)], [0, text.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const p = spring({ frame: frame - s(0.2), fps, config: { damping: 200, stiffness: 70 } });
  const caret = Math.floor(frame / 15) % 2 === 0;
  return (
    <AbsoluteFill>
      <Backdrop strength={0.06} glowY={0.6} />
      <FadeOut at={duration - 10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 86 }}>
          <Headline text={title} size={72} />
          <Headline text={subtitle} delay={s(0.7)} size={40} weight={600} color={C.text2} style={{ marginTop: 14 }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', top: 380 }}>
          <div style={{ width: 760, minHeight: 620, borderRadius: 40, background: '#1c1c1e', padding: '46px 54px', transform: `perspective(1800px) translateY(${(1 - p) * 300}px) rotateX(${(1 - p) * 14 + 6}deg)`, opacity: Math.min(1, p * 1.5), boxShadow: '0 50px 120px rgba(0,0,0,0.8)' }}>
            <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: '#e5b93c', marginBottom: 26 }}>‹ Notas</div>
            <div style={{ fontFamily: FONT, fontSize: 38, lineHeight: 1.45, color: '#eee', whiteSpace: 'pre-wrap' }}>
              {text.slice(0, typed)}
              <span style={{ opacity: caret ? 1 : 0, color: '#e5b93c' }}>|</span>
            </div>
          </div>
        </AbsoluteFill>
      </FadeOut>
    </AbsoluteFill>
  );
}

/** Una ilustración de técnica a gran tamaño, alternando sus dos posturas, con una pregunta encima. */
export function TechniqueHero({ duration, title, subtitle, id = '0122' }: { duration: number; title: string; subtitle?: string; id?: string }) {
  const frame = useCurrentFrame();
  const cycle = (frame % s(2.4)) / s(2.4);
  const second = interpolate(cycle, [0, 0.4, 0.5, 0.9, 1], [0, 0, 1, 1, 0]);
  const appear = interpolate(frame, [s(0.2), s(1)], [0, 1], { easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const mask = (n: 1 | 2) => ({
    position: 'absolute' as const,
    inset: 0,
    background: C.text,
    WebkitMaskImage: `url(${staticFile(`footage/ill/${id}-${n}.svg`)})`,
    WebkitMaskSize: 'contain',
    WebkitMaskRepeat: 'no-repeat',
    WebkitMaskPosition: 'center',
  });
  return (
    <AbsoluteFill>
      <Backdrop strength={0.2} glowY={0.6} />
      <FadeOut at={duration - 10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 86 }}>
          <Headline text={title} size={76} accent={['técnica?', 'bien?']} />
          {subtitle ? <Headline text={subtitle} delay={s(0.5)} size={38} weight={500} color={C.text2} style={{ marginTop: 14 }} /> : null}
        </AbsoluteFill>
        <AbsoluteFill style={{ top: 330, alignItems: 'center' }}>
          <div style={{ position: 'relative', width: 760, height: 860, opacity: appear, transform: `scale(${0.92 + appear * 0.08})` }}>
            <div style={{ ...mask(1), opacity: 1 - second }} />
            <div style={{ ...mask(2), opacity: second }} />
          </div>
        </AbsoluteFill>
      </FadeOut>
    </AbsoluteFill>
  );
}

/** Barra de estado sin servicio, a gran tamaño: el gimnasio en el sótano. */
export function NoSignal({ duration, title, subtitle }: { duration: number; title: string; subtitle: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - s(0.2), fps, config: { damping: 200, stiffness: 80 } });
  const spin = (frame * 12) % 360;
  return (
    <AbsoluteFill>
      <Backdrop strength={0.05} glowY={0.55} />
      <FadeOut at={duration - 10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 86 }}>
          <Headline text={title} size={72} />
          <Headline text={subtitle} delay={s(0.7)} size={40} weight={600} color={C.text2} style={{ marginTop: 14, maxWidth: 900 }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ top: 470, alignItems: 'center', opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 80}px)` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 34, padding: '34px 56px', borderRadius: 999, background: '#111312', border: '2px solid #232826', fontFamily: FONT, color: C.text, fontSize: 52, fontWeight: 700 }}>
            <span>Sin servicio</span>
            <svg width="76" height="54" viewBox="0 0 18 12" fill={C.text3}>
              <rect x="0" y="8" width="3" height="4" rx="1" />
              <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
              <rect x="10" y="3" width="3" height="9" rx="1" />
              <rect x="15" y="0" width="3" height="12" rx="1" />
            </svg>
          </div>
          <div style={{ marginTop: 70, width: 120, height: 120, borderRadius: '50%', border: '10px solid #232826', borderTopColor: C.text2, transform: `rotate(${spin}deg)` }} />
          <div style={{ marginTop: 34, fontFamily: FONT, fontSize: 36, color: C.text3 }}>Cargando…</div>
        </AbsoluteFill>
      </FadeOut>
    </AbsoluteFill>
  );
}
