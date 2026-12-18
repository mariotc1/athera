import { Easing } from 'remotion';

/** Paleta y ritmo de los vídeos: los de la app, con la curva de salida suave de los anuncios de Apple. */
export const C = {
  bg: '#000000',
  text: '#F4F7F2',
  text2: '#9BA59D',
  text3: '#5C655F',
  volt: '#C6F06A',
  danger: '#F07171',
};
export const FONT = '"Inter Var", Inter, system-ui, sans-serif';
export const FPS = 30;
export const W = 1080;
export const H = 1350;
/** Salida muy suave (expo out): arranca rápido y se posa. */
export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
export const s = (seconds: number) => Math.round(seconds * FPS);
