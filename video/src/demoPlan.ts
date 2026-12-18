/**
 * Escenas de la demo completa, en orden, con su duración en segundos y el nombre de su clip
 * troceado (para CapCut). Lo leen el vídeo (Root.tsx) y render-capcut.mjs: nunca se desincronizan.
 */
export const DEMO_PLAN = [
  { key: 'dHook', d: 6, file: 'gancho' },
  { key: 'dNotes', d: 9, file: 'entrenas-a-ciegas' },
  { key: 'dDoubt', d: 7, file: 'lo-estare-haciendo-bien' },
  { key: 'dSignal', d: 6.5, file: 'sin-cobertura-problema' },
  { key: 'dTurn', d: 4.5, file: 'no-deberia-ser-tan-dificil' },
  { key: 'dLogo', d: 4, file: 'logo' },
  { key: 'dPlan', d: 11, file: 'tu-plan-en-un-minuto' },
  { key: 'dToday', d: 8, file: 'que-toca-hoy' },
  { key: 'dTrain', d: 10, file: 'apunta-en-segundos' },
  { key: 'dHowTo', d: 4.5, file: 'dudas-con-la-tecnica' },
  { key: 'dTechnique', d: 8, file: 'tecnica-ilustrada' },
  { key: 'dBody', d: 10, file: 'tu-cuerpo' },
  { key: 'dProgress', d: 8, file: 'sabes-si-progresas' },
  { key: 'dStreak', d: 7, file: 'cada-semana-cuenta' },
  { key: 'dOffline', d: 7.5, file: 'funciona-sin-cobertura' },
  { key: 'dPrivacy', d: 7, file: 'sin-cuentas-sin-anuncios' },
  { key: 'dShare', d: 5, file: 'compartelo' },
  { key: 'dEnd', d: 7, file: 'cierre' },
] as const;

export const demoSeconds = (key: string): number => DEMO_PLAN.find((x) => x.key === key)!.d;
