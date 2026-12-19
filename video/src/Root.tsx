import "./fonts.css";
import { DEMO_PLAN, demoSeconds } from './demoPlan';
import { Composition, Series } from "remotion";
import {
  ClipPlayer,
  Duo,
  EndCard,
  Feature,
  Hook,
  LogoReveal,
  NoSignal,
  NotesPain,
  Screen,
  ShareCardScene,
  TechniqueHero,
} from "./scenes";
import { C, FPS, H, W, s } from "./theme";
import { ShowText } from "./components";

type Step = { d: number; el: (d: number) => React.ReactNode };

const STEPS = {
  hook: {
    d: 3.8,
    el: (d: number) => (
      <Hook
        duration={s(d)}
        lines={[
          { text: "Entras al gimnasio." },
          { text: "Haces lo de siempre.", color: C.text2 },
          { text: "¿Estás progresando?", accent: ["progresando?"] },
        ]}
      />
    ),
  },
  logo: { d: 3.2, el: (d: number) => <LogoReveal duration={s(d)} /> },
  atlas: {
    d: 6,
    el: (d: number) => (
      <Feature
        title="Sabe qué toca hoy."
        accent={["hoy."]}
        subtitle="Atlas te dice qué superar, con tus propios datos."
        duration={s(d)}
      >
        <ClipPlayer name="atlas-rotate" rate={2} />
      </Feature>
    ),
  },
  train: {
    d: 8.2,
    el: (d: number) => (
      <Feature
        title="Apunta en segundos."
        accent={["segundos."]}
        subtitle="Y mientras descansas, ves lo que viene."
        duration={s(d)}
        whole
      >
        <ClipPlayer name="set-rest" from={2.6} />
      </Feature>
    ),
  },
  body: {
    d: 4.8,
    el: (d: number) => (
      <Feature
        title="Tu cuerpo, de un vistazo."
        accent={["cuerpo,"]}
        subtitle="Rojo cuando lo has dado todo. Listo cuando toca volver."
        duration={s(d)}
        zoomTo={1.1}
      >
        <Screen src="body" />
      </Feature>
    ),
  },
  technique: {
    d: 4.6,
    el: (d: number) => (
      <Duo
        title="Y la técnica de cada ejercicio."
        accent={["técnica"]}
        subtitle="127 ilustraciones en movimiento."
        duration={s(d)}
        left="exercise"
        right="exercises"
      />
    ),
  },
  atlasDuo: {
    d: 4.6,
    el: (d: number) => (
      <Duo
        title="Lo que haces bien. Y lo que no."
        accent={["bien."]}
        subtitle="Con los datos que lo demuestran."
        duration={s(d)}
        left="atlas"
        right="atlas-progress"
      />
    ),
  },
  streak: {
    d: 6,
    el: (d: number) => (
      <Feature
        title="Cada semana cuenta."
        accent={["cuenta."]}
        subtitle="Rachas y medallas que solo se ganan entrenando."
        duration={s(d)}
      >
        <ClipPlayer name="finish" from={2.4} rate={1.5} />
      </Feature>
    ),
  },
  share: { d: 4.2, el: (d: number) => <ShareCardScene duration={s(d)} /> },
  end: { d: 4.6, el: (d: number) => <EndCard duration={s(d)} /> },
  // —— Demo completa ——
  dHook: {
    d: demoSeconds('dHook'),
    el: (d: number) => (
      <Hook
        duration={s(d)}
        lines={[
          { text: "Enero." },
          { text: "El gimnasio, lleno.", color: C.text2 },
          { text: "Febrero." },
          { text: "¿Dónde está todo el mundo?", accent: ["mundo?"] },
        ]}
      />
    ),
  },
  dNotes: {
    d: demoSeconds('dNotes'),
    el: (d: number) => (
      <NotesPain
        duration={s(d)}
        title="Entrenas a ciegas."
        subtitle="Apuntas en notas. Y no sabes si progresas."
      />
    ),
  },
  dDoubt: {
    d: demoSeconds('dDoubt'),
    el: (d: number) => (
      <TechniqueHero
        duration={s(d)}
        title="¿Lo estaré haciendo bien?"
        subtitle="Copias lo que viste en un vídeo."
      />
    ),
  },
  dSignal: {
    d: demoSeconds('dSignal'),
    el: (d: number) => (
      <NoSignal
        duration={s(d)}
        title="Y en el gimnasio…"
        subtitle="sin cobertura, con cuentas y suscripciones."
      />
    ),
  },
  dTurn: {
    d: demoSeconds('dTurn'),
    el: (d: number) => (
      <Hook
        duration={s(d)}
        lines={[
          { text: "Entrenar no debería" },
          { text: "ser tan difícil.", accent: ["difícil."] },
        ]}
      />
    ),
  },
  dLogo: { d: demoSeconds('dLogo'), el: (d: number) => <LogoReveal duration={s(d)} /> },
  dPlan: {
    d: demoSeconds('dPlan'),
    el: (d: number) => (
      <Feature
        title="Tu plan, en un minuto."
        accent={["minuto."]}
        subtitle="Atlas lo crea con tus días, tu tiempo y tus objetivos."
        duration={s(d)}
      >
        <ClipPlayer name="assistant" from={0.6} rate={1.55} />
      </Feature>
    ),
  },
  dToday: {
    d: demoSeconds('dToday'),
    el: (d: number) => (
      <Feature
        title="Cada día sabes qué toca."
        accent={["toca."]}
        subtitle="Y qué peso superar, con tus propios datos."
        duration={s(d)}
      >
        <ClipPlayer name="atlas-rotate" rate={1.6} />
      </Feature>
    ),
  },
  dTrain: {
    d: demoSeconds('dTrain'),
    el: (d: number) => (
      <Feature
        title="Apunta en segundos."
        accent={["segundos."]}
        subtitle="Y en el descanso, ves lo que viene."
        duration={s(d)}
        whole
      >
        <ClipPlayer name="set-rest" from={2.2} rate={0.9} />
      </Feature>
    ),
  },
  dHowTo: {
    d: demoSeconds('dHowTo'),
    el: (d: number) => (
      <TechniqueHero duration={s(d)} title="¿Dudas con la técnica?" id="0042" />
    ),
  },
  dTechnique: {
    d: demoSeconds('dTechnique'),
    el: (d: number) => (
      <Feature
        title="Técnica ilustrada."
        accent={["ilustrada."]}
        subtitle="127 ejercicios en movimiento, con pasos, consejos y errores."
        duration={s(d)}
      >
        <ClipPlayer name="technique" />
      </Feature>
    ),
  },
  dBody: {
    d: demoSeconds('dBody'),
    el: (d: number) => (
      <Feature
        title="Tu cuerpo, de un vistazo."
        accent={["cuerpo,"]}
        subtitle="Qué has cargado y cuándo estará listo para volver."
        duration={s(d)}
        whole
      >
        <ClipPlayer name="muscle" />
      </Feature>
    ),
  },
  dProgress: {
    d: demoSeconds('dProgress'),
    el: (d: number) => (
      <Duo
        title="Sabes si progresas."
        accent={["progresas."]}
        subtitle="Récords, evolución y lo que haces bien… y lo que no."
        duration={s(d)}
        left="progression"
        right="atlas-progress"
      />
    ),
  },
  dStreak: {
    d: demoSeconds('dStreak'),
    el: (d: number) => (
      <Feature
        title="Cada semana cuenta."
        accent={["cuenta."]}
        subtitle="Rachas y medallas que solo se ganan entrenando."
        duration={s(d)}
      >
        <ClipPlayer name="finish" from={2.4} rate={1.3} />
      </Feature>
    ),
  },
  dOffline: {
    d: demoSeconds('dOffline'),
    el: (d: number) => (
      <Feature
        title="Sin cobertura, funciona igual."
        accent={["igual."]}
        subtitle="Todo se guarda en tu móvil, también en el sótano."
        duration={s(d)}
        whole
      >
        <ClipPlayer name="offline" />
      </Feature>
    ),
  },
  dPrivacy: {
    d: demoSeconds('dPrivacy'),
    el: (d: number) => (
      <Duo
        title="Sin cuentas. Sin anuncios."
        accent={["anuncios."]}
        subtitle="Tus datos no salen de tu móvil. Y tienes tu copia cuando quieras."
        duration={s(d)}
        left="welcome"
        right="data"
      />
    ),
  },
  dShare: {
    d: demoSeconds('dShare'),
    el: (d: number) => (
      <ShareCardScene
        duration={s(d)}
        title="Y compártelo."
        subtitle="Cuando estés orgulloso, a tus historias en un toque."
      />
    ),
  },
  dEnd: { d: demoSeconds('dEnd'), el: (d: number) => <EndCard duration={s(d)} /> },
} satisfies Record<string, Step>;

type Key = keyof typeof STEPS;
const VIDEOS: Record<string, Key[]> = {
  Lanzamiento: [
    "hook",
    "logo",
    "atlas",
    "train",
    "body",
    "streak",
    "share",
    "end",
  ],
  Atlas: ["atlas", "atlasDuo", "end"],
  Cuerpo: ["body", "technique", "end"],
  Entreno: ["train", "end"],
  Comparte: ["streak", "share", "end"],
  Demo: DEMO_PLAN.map((x) => x.key),
};

function Video({
  steps,
  showText = true,
}: {
  steps: Key[];
  showText?: boolean;
}) {
  return (
    <ShowText.Provider value={showText}>
      <Series>
        {steps.map((k, i) => (
          <Series.Sequence key={`${k}-${i}`} durationInFrames={s(STEPS[k].d)}>
            {STEPS[k].el(STEPS[k].d)}
          </Series.Sequence>
        ))}
      </Series>
    </ShowText.Provider>
  );
}

const total = (steps: Key[]) => steps.reduce((a, k) => a + s(STEPS[k].d), 0);

export function Root() {
  return (
    <>
      {Object.entries(VIDEOS).map(([id, steps]) => (
        <Composition
          key={id}
          id={id}
          component={Video}
          defaultProps={{ steps, showText: true }}
          durationInFrames={total(steps)}
          fps={FPS}
          width={W}
          height={H}
        />
      ))}
    </>
  );
}
