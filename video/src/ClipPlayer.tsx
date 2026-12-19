import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import atlasRotate from '../public/footage/clips/atlas-rotate/clip.json';
import setRest from '../public/footage/clips/set-rest/clip.json';
import finish from '../public/footage/clips/finish/clip.json';
import assistant from '../public/footage/clips/assistant/clip.json';
import technique from '../public/footage/clips/technique/clip.json';
import muscle from '../public/footage/clips/muscle/clip.json';
import offline from '../public/footage/clips/offline/clip.json';

interface Clip {
  frames: { file: string; t: number }[];
  taps: { t: number; x: number; y: number }[];
  duration: number;
}
const CLIPS: Record<string, Clip> = { 'atlas-rotate': atlasRotate, 'set-rest': setRest, finish, assistant, technique, muscle, offline };

/**
 * Reproduce un clip grabado de la app: elige el fotograma capturado que toca en cada instante
 * (la grabación no tiene ritmo fijo) y lo funde con el siguiente y dibuja cada toque como un círculo suave que se expande.
 */
export function ClipPlayer({ name, from = 0, rate = 1 }: { name: keyof typeof CLIPS & string; from?: number; rate?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clip = CLIPS[name]!;
  const t = from + (frame / fps) * rate;
  let lo = 0;
  let hi = clip.frames.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (clip.frames[mid]!.t <= t) lo = mid;
    else hi = mid - 1;
  }
  const current = clip.frames[lo]!;
  const next = clip.frames[lo + 1];
  // La grabación va a unos 19 fps: entre dos capturas se funde la siguiente según el tiempo exacto,
  // así el movimiento se ve continuo a 30 fps en lugar de a saltos.
  const mix = next ? Math.min(1, Math.max(0, (t - current.t) / (next.t - current.t))) : 0;
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Img src={staticFile(`footage/clips/${name}/${current.file}`)} style={{ width: '100%', display: 'block' }} />
      {next && mix > 0.02 ? <Img src={staticFile(`footage/clips/${name}/${next.file}`)} style={{ position: 'absolute', inset: 0, width: '100%', opacity: mix }} /> : null}
      {clip.taps.map((tap, i) => {
        const dt = t - tap.t;
        if (dt < -0.15 || dt > 0.7) return null;
        const p = interpolate(dt, [-0.15, 0.7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const press = interpolate(dt, [-0.15, 0.05, 0.25], [0.6, 0.85, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${tap.x * 100}%`,
              top: `${tap.y * 100}%`,
              width: 92,
              height: 92,
              marginLeft: -46,
              marginTop: -46,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.28)',
              border: '2px solid rgba(255,255,255,0.55)',
              transform: `scale(${press + p * 0.6})`,
              opacity: 1 - p,
            }}
          />
        );
      })}
    </div>
  );
}
