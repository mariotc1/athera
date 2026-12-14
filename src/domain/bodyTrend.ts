import { daysBetween } from './dates';
import type { BodyMeasurement, DateKey, MeasurementKind, TrainingObjective } from './types';

/**
 * Tendencia de tus medidas, leída según tu objetivo: si un cambio va a favor (bien), en contra
 * (a vigilar) o no importa para lo que buscas. Y una lectura corta de Atlas con lo que significa.
 * Nunca estima composición corporal: solo compara tus propios registros.
 */

export type TrendTone = 'good' | 'bad' | 'neutral';

/** Cambio por debajo del cual se considera ruido de medida (kg, % o cm). */
const NOISE: Record<MeasurementKind, number> = { weight: 0.2, body_fat: 0.3, chest: 0.3, waist: 0.3, hips: 0.3, arm: 0.2, thigh: 0.3, custom: 0 };
/** Días sin medirse a partir de los que Atlas lo recuerda. */
export const STALE_DAYS = 35;
/** Días mínimos entre la primera y la última medida para hablar de tendencia. */
const TREND_MIN_DAYS = 14;

const gains = (o: readonly TrainingObjective[]) => o.includes('hypertrophy') || o.includes('strength');
const cuts = (o: readonly TrainingObjective[]) => o.includes('fat_loss');

/** Hacia dónde te conviene que vaya cada medida: +1 subir, -1 bajar, 0 da igual. */
export function desiredDirection(kind: MeasurementKind, objectives: readonly TrainingObjective[]): 1 | -1 | 0 {
  switch (kind) {
    case 'weight':
      if (cuts(objectives) && gains(objectives)) return 0; // recomposición: el peso dice poco
      if (cuts(objectives)) return -1;
      return gains(objectives) ? 1 : 0;
    case 'body_fat':
    case 'waist':
      return -1;
    case 'chest':
    case 'arm':
    case 'thigh':
      return gains(objectives) ? 1 : 0;
    default:
      return 0;
  }
}

export function toneOf(kind: MeasurementKind, delta: number | null, objectives: readonly TrainingObjective[]): TrendTone {
  if (delta === null || Math.abs(delta) < NOISE[kind]) return 'neutral';
  const dir = desiredDirection(kind, objectives);
  if (dir === 0) return 'neutral';
  return Math.sign(delta) === dir ? 'good' : 'bad';
}

export interface BodySummary {
  latest: BodyMeasurement;
  previous: BodyMeasurement | null;
  first: BodyMeasurement;
  /** Cambio desde la anterior y desde la primera (en la unidad guardada). */
  sincePrevious: number | null;
  sinceFirst: number | null;
  /** Tono del cambio desde la primera. */
  tone: TrendTone;
  daysSinceLast: number;
}

/** Resumen de una serie (ordenada por fecha) para la tarjeta de cada medida. */
export function summarize(series: readonly BodyMeasurement[], objectives: readonly TrainingObjective[], today: DateKey): BodySummary | null {
  const latest = series[series.length - 1];
  const first = series[0];
  if (!latest || !first) return null;
  const previous = series.length > 1 ? series[series.length - 2]! : null;
  const sinceFirst = series.length > 1 ? latest.value - first.value : null;
  return {
    latest,
    previous,
    first,
    sincePrevious: previous ? latest.value - previous.value : null,
    sinceFirst,
    tone: toneOf(latest.kind, sinceFirst, objectives),
    daysSinceLast: daysBetween(latest.date, today),
  };
}

export interface BodyInsight {
  text: string;
  tone: TrendTone;
}

/**
 * Lo que diría Atlas de una medida. `fmt` da formato al cambio con su unidad (el peso se
 * muestra en kg o lb), p. ej. «0,4 kg».
 */
export function bodyInsight(series: readonly BodyMeasurement[], objectives: readonly TrainingObjective[], today: DateKey, name: string, fmt: (v: number) => string): BodyInsight | null {
  const s = summarize(series, objectives, today);
  if (!s) return null;
  const kind = s.latest.kind;
  const lower = name.toLowerCase();
  if (s.daysSinceLast > STALE_DAYS) {
    return { tone: 'neutral', text: `Hace ${Math.round(s.daysSinceLast / 7)} semanas de tu última medida de ${lower}. Toca medirse para ver cómo vas.` };
  }
  if (s.sinceFirst === null) {
    return { tone: 'neutral', text: 'Primera medida apuntada. Repite en dos o cuatro semanas, en las mismas condiciones, y te enseño la tendencia.' };
  }
  const span = daysBetween(s.first.date, s.latest.date);
  if (span < TREND_MIN_DAYS) {
    return { tone: 'neutral', text: 'Aún es pronto para hablar de tendencia: con dos semanas o más entre medidas se ve mejor qué pasa.' };
  }
  const delta = s.sinceFirst;
  const stable = Math.abs(delta) < NOISE[kind];
  const weeks = span / 7;
  const amount = fmt(Math.abs(delta));

  if (kind === 'weight') {
    const ratePct = (delta / s.first.value / weeks) * 100;
    const perWeek = fmt(Math.abs(delta / weeks));
    if (cuts(objectives) && !gains(objectives)) {
      if (stable) return { tone: 'neutral', text: `Tu peso está estable desde hace ${Math.round(weeks)} semanas. Si buscas bajar, el primer sitio donde mirar es la comida.` };
      if (delta > 0) return { tone: 'bad', text: `Has subido ${amount} mientras buscas perder grasa. Revisa la comida de estas semanas; una semana suelta no es tendencia.` };
      if (ratePct < -1) return { tone: 'bad', text: `Bajas más de un 1 % por semana (${perWeek}/sem). Tan rápido puede costarte músculo: un 0,5–1 % suele ser más sostenible.` };
      return { tone: 'good', text: `Bajas a buen ritmo, unos ${perWeek} por semana. Mantén la fuerza en el gimnasio para que lo que se va sea grasa.` };
    }
    if (gains(objectives) && !cuts(objectives)) {
      if (stable) return { tone: 'neutral', text: 'Tu peso está estable. Para ganar músculo suele hacer falta comer un poco por encima de lo que gastas.' };
      if (delta < 0) return { tone: 'bad', text: `Has bajado ${amount}. Si buscas ganar músculo, conviene comer algo más.` };
      if (ratePct > 0.5) return { tone: 'bad', text: `Subes rápido (${perWeek}/sem): parte puede ser grasa. Para ganar músculo suele bastar un 0,25–0,5 % por semana.` };
      return { tone: 'good', text: `Subes unos ${perWeek} por semana: buen ritmo para ganar músculo sin acumular mucha grasa.` };
    }
    if (stable) return { tone: 'neutral', text: `Tu peso se mantiene estable desde hace ${Math.round(weeks)} semanas.` };
    return { tone: 'neutral', text: `Tu peso ha ${delta > 0 ? 'subido' : 'bajado'} ${amount} en ${Math.round(weeks)} semanas.` };
  }

  const tone = toneOf(kind, delta, objectives);
  if (stable) return { tone: 'neutral', text: `Sin cambios en ${lower}. Los perímetros cambian despacio: mira la tendencia en meses, no en semanas.` };
  const verb = delta > 0 ? 'ha subido' : 'ha bajado';
  if (kind === 'waist') {
    return delta < 0
      ? { tone, text: `Tu cintura ha bajado ${amount}: de las mejores señales de que estás perdiendo grasa.` }
      : { tone, text: `Tu cintura ha subido ${amount}. Si el peso también sube rápido, parte puede ser grasa.` };
  }
  if (kind === 'body_fat') {
    return { tone, text: `Tu grasa corporal ${verb} ${amount}. Compárala siempre medida con el mismo método.` };
  }
  if (tone === 'good') return { tone, text: `Tu ${lower} ${verb} ${amount} desde la primera medida: el trabajo se nota.` };
  return { tone, text: `Tu ${lower} ${verb} ${amount} desde la primera medida.` };
}

/** Cómo medirse bien cada cosa, para que las medidas se puedan comparar. */
export const HOW_TO_MEASURE: Record<MeasurementKind, string> = {
  weight: 'Por la mañana, en ayunas, después de ir al baño y con la misma báscula.',
  body_fat: 'Siempre con el mismo método y aparato, a la misma hora. Compara contigo, no con tablas.',
  chest: 'Cinta a la altura de los pezones, horizontal, al final de una espiración normal.',
  waist: 'A la altura del ombligo, sin meter tripa y al final de una espiración normal.',
  hips: 'En la parte más ancha de los glúteos, con los pies juntos.',
  arm: 'Brazo relajado, en la parte más ancha entre hombro y codo. Siempre el mismo brazo.',
  thigh: 'De pie, en la parte más ancha del muslo, justo bajo el glúteo. Siempre la misma pierna.',
  custom: 'Mídelo siempre en el mismo punto y en las mismas condiciones.',
};

/** Paso de los botones −/+ al apuntar cada medida. */
export const MEASURE_STEP: Record<MeasurementKind, number> = { weight: 0.1, body_fat: 0.1, chest: 0.5, waist: 0.5, hips: 0.5, arm: 0.5, thigh: 0.5, custom: 0.5 };
