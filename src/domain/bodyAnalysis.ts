import { addDaysKey, daysBetween } from './dates';
import type { BodyMeasurement, DateKey, MeasurementKind, TrainingGroup, TrainingObjective } from './types';

/**
 * Atlas leyendo tu cuerpo entero, como lo haría un entrenador: cruza peso, % de grasa (y la masa
 * magra que sale de él), cintura y perímetros por zona con lo que entrenas de verdad, según tu
 * objetivo. Devuelve un titular honesto (si algo va mal, no dice «vas bien») y hasta tres
 * hallazgos, cada uno con sus cifras clave, qué hacer en una línea y la explicación completa
 * para quien la quiera. Solo compara tus registros: grasa y masa magra son estimaciones a partir
 * del % que tú apuntas, nunca medidas clínicas.
 */

export type BodyTone = 'good' | 'bad' | 'neutral';
export type StrengthTrend = 'up' | 'flat' | null;

/** Lo que has entrenado en el periodo que cubren tus medidas. */
export interface TrainingContext {
  /** Series de trabajo por grupo en el periodo. */
  setsByGroup: Partial<Record<TrainingGroup, number>>;
  /** Semanas del periodo (para dar series por semana). */
  weeks: number;
  strength: StrengthTrend;
}

/** Una cifra clave del hallazgo («Muslo −3,3 cm»), coloreada según vaya a favor o en contra. */
export interface BodyFact {
  label: string;
  tone: BodyTone;
}

export interface BodyFinding {
  id: string;
  tone: BodyTone;
  /** Qué pasa, en pocas palabras: «La pierna se queda atrás». */
  short: string;
  facts: BodyFact[];
  /** Qué hacer, en una línea. */
  todo?: string;
  /** La explicación completa, con sus pruebas. */
  text: string;
}

export interface BodyAnalysis {
  tone: BodyTone;
  mood: 'cheer' | 'happy' | 'thinking' | 'idle';
  title: string;
  findings: BodyFinding[];
}

export interface BodyFormat {
  weight: (kg: number) => string;
  date: (d: DateKey) => string;
}

/** Días mínimos entre la primera y la última medida para hablar de tendencia. */
const TREND_MIN_DAYS = 14;
/** Días sin medirse a partir de los que Atlas lo pide antes de opinar. */
const STALE_DAYS = 35;
/** Cambio de perímetro que ya cuenta (cm). */
const CM = 0.5;
/** Qué hallazgo manda cuando hay varios del mismo tono. */
const PRIORITY: Record<string, number> = { balance: 90, 'balance-train': 88, 'lean-loss': 85, 'fat-gain': 80, recomp: 75, 'lean-gain': 74, 'fat-loss': 73, weight: 70, waist: 60, upper: 55, fat: 50 };

const gains = (o: readonly TrainingObjective[]) => o.includes('hypertrophy') || o.includes('strength');
const cuts = (o: readonly TrainingObjective[]) => o.includes('fat_loss');
const num = (v: number) => String(Math.round(Math.abs(v) * 10) / 10).replace('.', ',');
const cm = (v: number) => `${num(v)} cm`;
const signed = (v: number, unit: string) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(v)}${unit}`;

interface Trend {
  first: BodyMeasurement;
  last: BodyMeasurement;
  delta: number;
  weeks: number;
}

function trendOf(all: readonly BodyMeasurement[], kind: MeasurementKind): Trend | null {
  const s = all.filter((m) => m.kind === kind).sort((a, b) => a.date.localeCompare(b.date));
  const first = s[0];
  const last = s[s.length - 1];
  if (!first || !last || s.length < 2) return null;
  const days = daysBetween(first.date, last.date);
  if (days < TREND_MIN_DAYS) return null;
  return { first, last, delta: last.value - first.value, weeks: days / 7 };
}

/** El valor de una medida el día más cercano a `date` (para cruzar peso y % de grasa). */
function nearest(all: readonly BodyMeasurement[], kind: MeasurementKind, date: DateKey): BodyMeasurement | null {
  let best: BodyMeasurement | null = null;
  for (const m of all) if (m.kind === kind && (!best || Math.abs(daysBetween(m.date, date)) < Math.abs(daysBetween(best.date, date)))) best = m;
  return best && Math.abs(daysBetween(best.date, date)) <= 7 ? best : null;
}

const sum = (ctx: TrainingContext | null, groups: TrainingGroup[]) => groups.reduce((n, g) => n + (ctx?.setsByGroup[g] ?? 0), 0);

export function bodyAnalysis(all: readonly BodyMeasurement[], objectives: readonly TrainingObjective[], today: DateKey, training: TrainingContext | null, fmt: BodyFormat): BodyAnalysis | null {
  if (!all.length) return null;
  const lastDate = all.reduce((d, m) => (m.date > d ? m.date : d), all[0]!.date);
  const firstDate = all.reduce((d, m) => (m.date < d ? m.date : d), all[0]!.date);
  const since = daysBetween(lastDate, today);
  if (since > STALE_DAYS) {
    return {
      tone: 'neutral',
      mood: 'thinking',
      title: 'Toca medirse',
      findings: [{ id: 'stale', tone: 'neutral', short: `Hace ${Math.round(since / 7)} semanas de tu última medida`, facts: [], todo: 'Mídete esta semana, como la última vez', text: 'Sin medidas recientes no puedo decirte si vas bien.' }],
    };
  }

  const cut = cuts(objectives) && !gains(objectives);
  const bulk = gains(objectives) && !cuts(objectives);
  const marks = training?.strength === 'up';
  const marksFact: BodyFact[] = marks ? [{ label: 'Marcas al alza', tone: 'good' }] : [];
  const w = trendOf(all, 'weight');
  const fat = trendOf(all, 'body_fat');
  const waist = trendOf(all, 'waist');
  const arm = trendOf(all, 'arm');
  const chest = trendOf(all, 'chest');
  const thigh = trendOf(all, 'thigh');
  const hips = trendOf(all, 'hips');
  const found: BodyFinding[] = [];

  if (!w && !fat && !waist && !arm && !chest && !thigh && !hips) {
    return {
      tone: 'neutral',
      mood: 'idle',
      title: daysBetween(firstDate, lastDate) === 0 ? 'Primera foto hecha' : 'Aún es pronto',
      findings: [
        {
          id: 'early',
          tone: 'neutral',
          short: 'Aún no hay tendencia',
          facts: [],
          todo: `Vuelve a medirte el ${fmt.date(addDaysKey(firstDate, TREND_MIN_DAYS))}, en ayunas`,
          text: 'Con dos semanas o más entre medidas ya se ve la tendencia; antes, el agua y la comida del día lo mueven todo.',
        },
      ],
    };
  }

  // —— Masa magra y grasa, si apuntas tu % de grasa (estimación a partir de tus datos) ——
  let lean: { lean: number; fatKg: number } | null = null;
  if (fat) {
    const w0 = nearest(all, 'weight', fat.first.date);
    const w1 = nearest(all, 'weight', fat.last.date);
    if (w0 && w1 && w0.id !== w1.id) {
      const fat0 = (w0.value * fat.first.value) / 100;
      const fat1 = (w1.value * fat.last.value) / 100;
      lean = { lean: w1.value - fat1 - (w0.value - fat0), fatKg: fat1 - fat0 };
    }
  }
  if (lean) {
    const { lean: dl, fatKg: df } = lean;
    const kg = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt.weight(Math.abs(v))}`;
    const facts = (leanTone: BodyTone, fatTone: BodyTone): BodyFact[] => [
      { label: `Magra ${kg(dl)}`, tone: leanTone },
      { label: `Grasa ${kg(df)}`, tone: fatTone },
    ];
    const est = `Estimado con tu % de grasa: masa magra ${kg(dl)}, grasa ${kg(df)}.`;
    if (dl < -0.4 && cut) found.push({ id: 'lean-loss', tone: 'bad', short: 'Pierdes masa magra', facts: facts('bad', df < 0 ? 'good' : 'bad'), todo: 'Más proteína (2 g/kg) y no bajes los pesos', text: `Parte de lo que bajas no es grasa. ${est}` });
    else if (bulk && df > 0.3 && df > dl) found.push({ id: 'fat-gain', tone: 'bad', short: 'Ganas más grasa que músculo', facts: facts(dl > 0 ? 'good' : 'neutral', 'bad'), todo: 'Recorta unas 200 kcal al día', text: `Más de la mitad de lo que ganas es grasa. ${est}` });
    else if (dl > 0.3 && df <= 0.3) found.push({ id: 'lean-gain', tone: 'good', short: 'Ganas masa magra', facts: facts('good', 'neutral'), text: `Ganas músculo sin sumar grasa. ${est}` });
    else if (df < -0.3 && dl > -0.3) found.push({ id: 'fat-loss', tone: 'good', short: 'Pierdes grasa, no músculo', facts: facts('neutral', 'good'), text: `Lo que bajas es grasa. ${est}` });
  } else if (fat && Math.abs(fat.delta) >= 0.5) {
    const down = fat.delta < 0;
    found.push({ id: 'fat', tone: down ? 'good' : bulk ? 'neutral' : 'bad', short: down ? 'Baja tu % de grasa' : 'Sube tu % de grasa', facts: [{ label: `Grasa ${signed(fat.delta, ' pts')}`, tone: down ? 'good' : 'bad' }], todo: 'Apunta también tu peso para afinar', text: `Tu % de grasa ha ${down ? 'bajado' : 'subido'} ${num(fat.delta)} puntos. Con tu peso sabré cuánto es grasa y cuánto músculo.` });
  }

  // —— Peso, según el objetivo ——
  if (w) {
    const rate = (w.delta / w.first.value / w.weeks) * 100;
    const perWeek = fmt.weight(Math.abs(w.delta / w.weeks));
    const amount = fmt.weight(Math.abs(w.delta));
    const n = Math.max(2, Math.round(w.weeks));
    const stable = Math.abs(rate) < 0.1;
    const fact = (tone: BodyTone): BodyFact => ({ label: stable ? `Peso estable ${n} sem` : `Peso ${w.delta > 0 ? '+' : '−'}${amount} · ${perWeek}/sem`, tone });
    if (cut) {
      if (stable && waist && waist.delta <= -CM) found.push({ id: 'recomp', tone: 'good', short: 'Recomposición en marcha', facts: [fact('neutral'), { label: `Cintura ${signed(waist.delta, ' cm')}`, tone: 'good' }], todo: 'Sigue igual: fíate de la cintura', text: `El peso apenas cambia, pero tu cintura ha bajado ${cm(waist.delta)}: pierdes grasa y ganas músculo.` });
      else if (stable) found.push({ id: 'weight', tone: 'neutral', short: 'Peso estancado', facts: [fact('neutral')], todo: '−200–300 kcal al día o 2–3 paseos por semana', text: `Tu peso no se mueve desde hace ${n} semanas.` });
      else if (w.delta > 0) found.push({ id: 'weight', tone: 'bad', short: 'Vas en sentido contrario', facts: [fact('bad')], todo: '−300 kcal al día y 8.000 pasos', text: `Has subido ${amount} en ${n} semanas mientras buscas perder grasa. Recorta primero bebidas y picoteo.` });
      else if (rate < -1) found.push({ id: 'weight', tone: 'bad', short: 'Bajas demasiado rápido', facts: [fact('bad')], todo: 'Come unas 200 kcal más, con proteína', text: `Bajas ${perWeek} por semana, más de un 1 % de tu peso: a ese ritmo también se va músculo.` });
      else found.push({ id: 'weight', tone: 'good', short: 'Bajas a buen ritmo', facts: [fact('good'), ...marksFact], text: `Bajas unos ${perWeek} por semana${marks ? ' y tus marcas siguen subiendo: pierdes grasa, no músculo' : ', un ritmo sostenible'}.` });
    } else if (bulk) {
      if (w.delta < 0 && !stable) found.push({ id: 'weight', tone: 'bad', short: 'No estás ganando', facts: [fact('bad')], todo: '+300 kcal al día con proteína', text: `Has bajado ${amount} en ${n} semanas: para ganar músculo hace falta energía.` });
      else if (stable) found.push({ id: 'weight', tone: 'neutral', short: 'Peso estancado', facts: [fact('neutral'), ...marksFact], todo: '+200–300 kcal al día', text: `Tu peso no se mueve desde hace ${n} semanas${marks ? ', aunque tus marcas suben' : ''}.` });
      else if (rate > 0.5) found.push({ id: 'weight', tone: 'bad', short: 'Subes demasiado rápido', facts: [fact('bad')], todo: '−200 kcal al día: basta 0,25–0,5 % por semana', text: `Subes ${perWeek} por semana: a ese ritmo parte es grasa.` });
      else found.push({ id: 'weight', tone: 'good', short: 'Ganas peso a buen ritmo', facts: [fact('good'), ...marksFact], text: `Subes unos ${perWeek} por semana, el ritmo para ganar músculo sin acumular grasa.` });
    } else {
      found.push({ id: 'weight', tone: 'neutral', short: stable ? 'Peso estable' : `Tu peso ha ${w.delta > 0 ? 'subido' : 'bajado'}`, facts: [fact('neutral')], todo: stable ? undefined : 'Elige tu objetivo en Ajustes y te diré si vas bien', text: stable ? `Tu peso se mantiene desde hace ${n} semanas.` : `Tu peso ha ${w.delta > 0 ? 'subido' : 'bajado'} ${amount} en ${n} semanas.` });
    }
  }

  // —— Cintura: la mejor pista de grasa ——
  if (waist && Math.abs(waist.delta) >= CM && !found.some((f) => f.id === 'recomp')) {
    const fact: BodyFact = { label: `Cintura ${signed(waist.delta, ' cm')}`, tone: waist.delta > 0 ? 'bad' : 'good' };
    if (waist.delta > 0) found.push({ id: 'waist', tone: 'bad', short: 'La cintura sube', facts: [fact], todo: bulk ? '−200 kcal para ganar más limpio' : 'Revisa la comida de estas semanas', text: `Tu cintura ha subido ${cm(waist.delta)}${w && w.delta > 0 ? ' a la vez que el peso: parte de lo que ganas es grasa' : ''}.` });
    else found.push({ id: 'waist', tone: 'good', short: 'La cintura baja', facts: [fact], text: `Tu cintura ha bajado ${cm(waist.delta)}: de las mejores señales de que pierdes grasa.` });
  }

  // —— Equilibrio entre zonas, cruzado con lo que entrenas ——
  const fact = (label: string, tone: BodyTone): BodyFact => ({ label, tone });
  const upperUp: BodyFact[] = [];
  if (arm && arm.delta >= CM) upperUp.push(fact(`Brazo ${signed(arm.delta, ' cm')}`, 'good'));
  if (chest && chest.delta >= CM) upperUp.push(fact(`Pecho ${signed(chest.delta, ' cm')}`, 'good'));
  const lowerDown: BodyFact[] = [];
  if (thigh && thigh.delta <= -CM) lowerDown.push(fact(`Muslo ${signed(thigh.delta, ' cm')}`, 'bad'));
  if (hips && hips.delta <= -CM) lowerDown.push(fact(`Cadera ${signed(hips.delta, ' cm')}`, 'bad'));
  const legSets = sum(training, ['quads', 'hamstrings', 'glutes']);
  const upperSets = sum(training, ['chest', 'back', 'shoulders', 'biceps', 'triceps']);
  const perWk = (n: number) => Math.round(n / Math.max(1, training?.weeks ?? 1));
  const legsLagging = !!training && upperSets > 0 && legSets < upperSets * 0.35;
  const gymFact: BodyFact[] = training ? [{ label: `Pierna ${perWk(legSets)} series/sem`, tone: legsLagging ? 'bad' : 'neutral' }] : [];
  const gymText = training ? ` En este tiempo has hecho ${perWk(legSets)} series de pierna por semana frente a ${perWk(upperSets)} de tren superior.` : '';
  const zones = (facts: BodyFact[]) => facts.map((f) => f.label.toLowerCase()).join(', ');
  if (lowerDown.length && (upperUp.length || !(cut && w && w.delta < 0))) {
    found.push({
      id: 'balance',
      tone: 'bad',
      short: 'La pierna se queda atrás',
      facts: [...upperUp, ...lowerDown, ...gymFact],
      todo: legsLagging || !training ? '2 días de pierna por semana, 10–15 series' : 'Sube cargas en sentadilla y come suficiente',
      text: `${upperUp.length ? `Tu tren superior crece (${zones(upperUp)}) mientras baja la pierna (${zones(lowerDown)})` : `La pierna baja (${zones(lowerDown)}) sin que estés perdiendo peso`}.${gymText}`,
    });
  } else if (upperUp.length && legsLagging && !thigh) {
    found.push({ id: 'balance-train', tone: 'bad', short: 'Casi no entrenas pierna', facts: [...upperUp, ...gymFact], todo: '2 días de pierna por semana y mide el muslo', text: `Tu tren superior crece (${zones(upperUp)}).${gymText}` });
  } else if (upperUp.length && (bulk || (w && w.delta > 0))) {
    found.push({ id: 'upper', tone: 'good', short: 'El tren superior crece', facts: upperUp, text: `Tu tren superior crece (${zones(upperUp)}): el trabajo se nota.` });
  }

  if (!found.length) {
    return { tone: 'neutral', mood: 'happy', title: 'Todo estable', findings: [{ id: 'stable', tone: 'neutral', short: 'Sin cambios', facts: [], text: 'Tus medidas apenas cambian. Los perímetros se mueven despacio: mira la tendencia en meses.' }] };
  }

  // Lo malo primero y, dentro, lo que más pesa: el desequilibrio y la masa magra antes que el ritmo de peso.
  const order: Record<BodyTone, number> = { bad: 0, good: 1, neutral: 2 };
  const weightOf = (f: BodyFinding) => PRIORITY[f.id] ?? 50;
  const findings = [...found].sort((a, b) => order[a.tone] - order[b.tone] || weightOf(b) - weightOf(a)).slice(0, 3);
  const bads = findings.filter((f) => f.tone === 'bad').length;
  const goods = findings.filter((f) => f.tone === 'good').length;
  const title = bads ? (bads === 1 ? (goods ? 'Vas bien, con un aviso' : 'Hay algo que corregir') : `Hay ${bads} cosas que corregir`) : goods > 1 ? 'Vas muy bien' : goods ? 'Vas bien' : 'Sin grandes cambios';
  return { tone: bads ? 'bad' : goods ? 'good' : 'neutral', mood: bads ? 'thinking' : goods ? 'cheer' : 'happy', title, findings };
}
