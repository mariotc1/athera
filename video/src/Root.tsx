import './fonts.css';
import { Composition, Series } from 'remotion';
import { ClipPlayer, Duo, EndCard, Feature, Hook, LogoReveal, Screen, ShareCardScene } from './scenes';
import { C, FPS, H, W, s } from './theme';

type Step = { d: number; el: (d: number) => React.ReactNode };

const STEPS = {
  hook: { d: 3.8, el: (d: number) => <Hook duration={s(d)} lines={[{ text: 'Entras al gimnasio.' }, { text: 'Haces lo de siempre.', color: C.text2 }, { text: '¿Estás progresando?', accent: ['progresando?'] }]} /> },
  logo: { d: 3.2, el: (d: number) => <LogoReveal duration={s(d)} /> },
  atlas: {
    d: 6,
    el: (d: number) => (
      <Feature title="Sabe qué toca hoy." accent={['hoy.']} subtitle="Atlas te dice qué superar, con tus propios datos." duration={s(d)}>
        <ClipPlayer name="atlas-rotate" rate={2} />
      </Feature>
    ),
  },
  train: {
    d: 8.2,
    el: (d: number) => (
      <Feature title="Apunta en segundos." accent={['segundos.']} subtitle="Y mientras descansas, ves lo que viene." duration={s(d)} whole>
        <ClipPlayer name="set-rest" from={2.6} />
      </Feature>
    ),
  },
  body: {
    d: 4.8,
    el: (d: number) => (
      <Feature title="Tu cuerpo, de un vistazo." accent={['cuerpo,']} subtitle="Rojo cuando lo has dado todo. Listo cuando toca volver." duration={s(d)} zoomTo={1.1}>
        <Screen src="body" />
      </Feature>
    ),
  },
  technique: { d: 4.6, el: (d: number) => <Duo title="Y la técnica de cada ejercicio." accent={['técnica']} subtitle="127 ilustraciones en movimiento." duration={s(d)} left="exercise" right="exercises" /> },
  atlasDuo: { d: 4.6, el: (d: number) => <Duo title="Lo que haces bien. Y lo que no." accent={['bien.']} subtitle="Con los datos que lo demuestran." duration={s(d)} left="atlas" right="atlas-progress" /> },
  streak: {
    d: 6,
    el: (d: number) => (
      <Feature title="Cada semana cuenta." accent={['cuenta.']} subtitle="Rachas y medallas que solo se ganan entrenando." duration={s(d)}>
        <ClipPlayer name="finish" from={2.4} rate={1.5} />
      </Feature>
    ),
  },
  share: { d: 4.2, el: (d: number) => <ShareCardScene duration={s(d)} /> },
  end: { d: 4.6, el: (d: number) => <EndCard duration={s(d)} /> },
} satisfies Record<string, Step>;

type Key = keyof typeof STEPS;
const VIDEOS: Record<string, Key[]> = {
  Lanzamiento: ['hook', 'logo', 'atlas', 'train', 'body', 'streak', 'share', 'end'],
  Atlas: ['atlas', 'atlasDuo', 'end'],
  Cuerpo: ['body', 'technique', 'end'],
  Entreno: ['train', 'end'],
  Comparte: ['streak', 'share', 'end'],
};

function Video({ steps }: { steps: Key[] }) {
  return (
    <Series>
      {steps.map((k, i) => (
        <Series.Sequence key={`${k}-${i}`} durationInFrames={s(STEPS[k].d)}>
          {STEPS[k].el(STEPS[k].d)}
        </Series.Sequence>
      ))}
    </Series>
  );
}

const total = (steps: Key[]) => steps.reduce((a, k) => a + s(STEPS[k].d), 0);

export function Root() {
  return (
    <>
      {Object.entries(VIDEOS).map(([id, steps]) => (
        <Composition key={id} id={id} component={Video} defaultProps={{ steps }} durationInFrames={total(steps)} fps={FPS} width={W} height={H} />
      ))}
    </>
  );
}
