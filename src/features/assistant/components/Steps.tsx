import { useState, type ReactNode } from 'react';
import { Activity, BicepsFlexed, Building2, Check, Dumbbell, Flame, HeartPulse, House, PersonStanding, Plus, ShieldCheck, SlidersHorizontal, Trophy, X, type LucideIcon } from 'lucide-react';
import { MUSCLE_GROUP, MUSCULAR_GROUPS } from '@/domain/muscles';
import { spreadTrainingDays } from '@/domain/onboarding';
import {
  DISCOMFORT_PATTERNS,
  discomfortsOf,
  MAX_TRAINING_DAYS,
  PLACE_EQUIPMENT,
  patternsFor,
  placeOf,
  RECOMMENDED_CARDIO,
  withDays,
  withGoal,
  withMinutes,
  type Discomfort,
  type TrainingPlace,
} from '@/domain/planner/assistantProfile';
import { EQUIPMENT, type Equipment, type MuscleId, type PlanningProfile, type TrainingGroup, type TrainingObjective, type Weekday } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { Chip, Switch } from '@/ui';
import { confirmAction } from '@/stores/uiStore';
import { BodyMap } from '@/features/anatomy/BodyMap';
import { ChoiceCard } from '@/features/onboarding/components/StepLayout';
import { AtlasReacts } from './AtlasSays';
import { cardioReaction, daysReaction, DISCOMFORT_LABEL, equipmentReaction, focusReaction, GOAL_REACTION, limitsReaction, minutesReaction, PLACE_REACTION } from '../atlasCopy';

export interface StepProps {
  profile: PlanningProfile;
  onChange: (p: PlanningProfile) => void;
}

const tap = () => haptic('light');

function Label({ children }: { children: ReactNode }) {
  return <h2 className="mb-2.5 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{children}</h2>;
}

// 1 · Objetivo ------------------------------------------------------------------

const GOALS: { value: TrainingObjective; icon: LucideIcon; title: string }[] = [
  { value: 'hypertrophy', icon: BicepsFlexed, title: 'Ganar músculo' },
  { value: 'fat_loss', icon: Flame, title: 'Perder grasa' },
  { value: 'strength', icon: Dumbbell, title: 'Ganar fuerza' },
  { value: 'health', icon: HeartPulse, title: 'Estar en forma' },
  { value: 'endurance', icon: Activity, title: 'Resistencia' },
  { value: 'performance', icon: Trophy, title: 'Mi deporte' },
];

/** La experiencia ya llega del onboarding (y se cambia en Perfil): aquí solo se pregunta el objetivo. */
export function GoalStep({ profile, onChange }: StepProps) {
  const goal = profile.objectives[0] ?? 'hypertrophy';
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Objetivo">
        {GOALS.map((g) => (
          <ChoiceCard
            key={g.value}
            layout="tile"
            selected={goal === g.value}
            onClick={() => {
              tap();
              onChange(withGoal(profile, g.value));
            }}
            icon={<g.icon className="size-5" />}
            title={g.title}
          />
        ))}
      </div>
      <AtlasReacts text={GOAL_REACTION[goal]} />
    </div>
  );
}

// 2 · Días ------------------------------------------------------------------------------

/**
 * Por defecto se deja al menos un día de descanso: marcar el séptimo pide aceptar el riesgo
 * explícitamente. Una vez aceptado, no se vuelve a preguntar en este paso.
 */
export function DaysStep({ profile, onChange }: StepProps) {
  const days = profile.availableDays;
  const [allSeven, setAllSeven] = useState(days.length > MAX_TRAINING_DAYS);
  const toggle = async (d: Weekday) => {
    tap();
    if (days.includes(d)) return onChange(withDays(profile, days.filter((x) => x !== d)));
    if (days.length >= MAX_TRAINING_DAYS && !allSeven) {
      const ok = await confirmAction({
        title: '¿Entrenar los 7 días?',
        description: 'Sin ningún día de descanso el cuerpo no llega a recuperarse del todo: rindes peor y aumenta el riesgo de sobrecarga o lesión. Te recomiendo descansar al menos un día.',
        confirmLabel: 'Entiendo el riesgo, los 7',
        cancelLabel: 'Mejor descanso uno',
        destructive: true,
      });
      if (!ok) return;
      setAllSeven(true);
    }
    onChange(withDays(profile, [...days, d]));
  };
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Días de entreno">
        {([0, 1, 2, 3, 4, 5, 6] as Weekday[]).map((d) => {
          const on = days.includes(d);
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              aria-label={t.weekdays[d]}
              onClick={() => void toggle(d)}
              className={cn(
                'flex h-[5.5rem] flex-col items-center justify-between rounded-[18px] border py-3 transition-[background-color,border-color,transform] active:scale-95',
                on ? 'border-accent bg-accent text-accent-text' : 'border-border bg-surface/70 text-text-2',
              )}
            >
              <span className="text-caption font-bold">{t.weekdaysInitial[d]}</span>
              <span className={cn('flex size-5 items-center justify-center rounded-full', on ? 'bg-accent-text/15' : 'border border-border')}>{on ? <Check className="size-3" strokeWidth={3} /> : null}</span>
            </button>
          );
        })}
      </div>
      <section>
        <Label>O elige cuántos y los reparto yo</Label>
        <div className="flex gap-2">
          {[2, 3, 4, 5].map((n) => (
            <Chip
              key={n}
              selected={days.length === n && spreadTrainingDays(n).every((d) => days.includes(d))}
              onClick={() => {
                tap();
                onChange(withDays(profile, spreadTrainingDays(n)));
              }}
            >
              {n} días
            </Chip>
          ))}
        </div>
      </section>
      <AtlasReacts text={daysReaction(days.length)} tone={days.length > MAX_TRAINING_DAYS ? 'warning' : 'default'} />
    </div>
  );
}

// 3 · Tiempo ----------------------------------------------------------------------------

const MINUTES = [30, 45, 60, 75, 90, 120] as const;

export function TimeStep({ profile, onChange }: StepProps) {
  const values = profile.availableDays.map((d) => profile.minutesPerDay[d] ?? 60);
  const [perDay, setPerDay] = useState(() => new Set(values).size > 1);
  const common = values[0] ?? 60;
  return (
    <div className="space-y-6">
      {!perDay ? (
        <>
          <p className="text-center">
            <span className="text-[4rem] leading-none font-bold tracking-[-0.05em] text-text tabular">{common}</span>
            <span className="ml-1 text-title font-semibold text-text-3">min</span>
          </p>
          <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Minutos por sesión">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={common === m}
                onClick={() => {
                  tap();
                  onChange(withMinutes(profile, m));
                }}
                className={cn('h-12 rounded-[14px] border font-semibold tabular transition-colors', common === m ? 'border-accent bg-accent text-accent-text' : 'border-border bg-surface/70 text-text-2')}
              >
                {m}
              </button>
            ))}
          </div>
        </>
      ) : (
        <ul className="divide-y divide-border/70 overflow-hidden rounded-[22px] border border-border bg-surface/70">
          {profile.availableDays.map((d) => (
            <li key={d} className="flex items-center gap-2 px-3 py-2.5">
              <span className="w-9 shrink-0 font-semibold text-text">{t.weekdaysShort[d]}</span>
              <div className="flex min-w-0 flex-1 gap-1">
                {MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={profile.minutesPerDay[d] === m}
                    aria-label={`${m} minutos el ${t.weekdays[d]}`}
                    onClick={() => onChange(withMinutes(profile, m, d))}
                    className={cn('h-10 min-w-0 flex-1 rounded-[11px] text-caption font-semibold tabular', profile.minutesPerDay[d] === m ? 'bg-accent text-accent-text' : 'bg-surface-2 text-text-2')}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="rounded-[18px] border border-border bg-surface/70 px-4">
        <Switch
          checked={perDay}
          onChange={(v) => {
            setPerDay(v);
            if (!v) onChange(withMinutes(profile, common));
          }}
          label="Varía según el día"
        />
      </div>
      <AtlasReacts text={minutesReaction(perDay ? Math.min(...values) : common, profile.experience)} />
    </div>
  );
}

// 4 · Dónde ------------------------------------------------------------------------------

const PLACES: { value: TrainingPlace; icon: LucideIcon; title: string; description: string }[] = [
  { value: 'gym', icon: Building2, title: 'En el gimnasio', description: 'Máquinas, barras, poleas…' },
  { value: 'home', icon: House, title: 'En casa con material', description: 'Mancuernas, bandas o kettlebell' },
  { value: 'bodyweight', icon: PersonStanding, title: 'Sin material', description: 'Solo con mi peso' },
];

/**
 * Tres sitios cubren casi a todo el mundo; «Elijo mi material» es la cuarta opción, para quien
 * tiene algo concreto (p. ej. solo una barra y una polea). Al elegirla se parte del material
 * que ya estaba marcado y se ajusta tocando.
 */
export function PlaceStep({ profile, onChange }: StepProps) {
  const place = placeOf(profile.equipment);
  const [custom, setCustom] = useState(place === null);
  const toggle = (e: Equipment) => {
    tap();
    onChange({ ...profile, equipment: profile.equipment.includes(e) ? profile.equipment.filter((x) => x !== e) : [...profile.equipment, e] });
  };
  return (
    <div className="space-y-6">
      <div className="space-y-2.5" role="radiogroup" aria-label="Dónde entrenas">
        {PLACES.map((p) => (
          <ChoiceCard
            key={p.value}
            selected={!custom && place === p.value}
            onClick={() => {
              tap();
              setCustom(false);
              onChange({ ...profile, equipment: [...PLACE_EQUIPMENT[p.value]] });
            }}
            icon={<p.icon className="size-5" />}
            title={p.title}
            description={p.description}
          />
        ))}
        <ChoiceCard
          selected={custom}
          onClick={() => {
            tap();
            setCustom(true);
          }}
          icon={<SlidersHorizontal className="size-5" />}
          title="Elijo mi material"
          description="Marca exactamente lo que tienes"
        />
        {custom ? (
          <div className="grid grid-cols-3 gap-1.5 pt-1" role="group" aria-label="Tu material">
            {EQUIPMENT.map((e) => {
              const on = profile.equipment.includes(e);
              return (
                <button
                  key={e}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(e)}
                  className={cn(
                    'flex min-h-14 items-center justify-center rounded-[16px] border px-2 text-center text-caption leading-tight font-semibold transition-[background-color,border-color,transform] active:scale-95',
                    on ? 'border-accent bg-accent text-accent-text' : 'border-border bg-surface/70 text-text-2',
                  )}
                >
                  {t.equipment[e]}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      <AtlasReacts text={custom || !place ? equipmentReaction(profile.equipment) : PLACE_REACTION[place]} tone={custom && !profile.equipment.length ? 'warning' : 'default'} />
    </div>
  );
}

// 5 · Prioridades (sobre la figura) --------------------------------------------------------

export const MAX_PRIORITIES = 3;
const PRIORITIZABLE: TrainingGroup[] = MUSCULAR_GROUPS.filter((g) => g !== 'forearms');

export function FocusStep({ profile, onChange }: StepProps) {
  const [full, setFull] = useState(false);
  const priorities = profile.priorityGroups;
  const toggleGroup = (g: TrainingGroup) => {
    if (!PRIORITIZABLE.includes(g)) return;
    tap();
    if (priorities.includes(g)) {
      setFull(false);
      onChange({ ...profile, priorityGroups: priorities.filter((x) => x !== g) });
    } else if (priorities.length >= MAX_PRIORITIES) {
      setFull(true);
    } else {
      setFull(false);
      onChange({ ...profile, priorityGroups: [...priorities, g] });
    }
  };
  const fill = (m: MuscleId) => (priorities.includes(MUSCLE_GROUP[m]) ? 'var(--accent)' : 'var(--heat-0)');
  return (
    <div className="space-y-5">
      <div className="mx-auto grid max-w-[16rem] grid-cols-2 gap-4">
        {(['front', 'back'] as const).map((v) => (
          <BodyMap key={v} view={v} fill={fill} glow={(m) => priorities.includes(MUSCLE_GROUP[m])} onSelect={(m) => toggleGroup(MUSCLE_GROUP[m])} className="h-auto w-full" label={v === 'front' ? 'Figura de frente: toca un músculo para priorizarlo' : 'Figura de espaldas: toca un músculo para priorizarlo'} />
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Chip
          selected={!priorities.length}
          onClick={() => {
            setFull(false);
            onChange({ ...profile, priorityGroups: [] });
          }}
        >
          Equilibrado
        </Chip>
        {PRIORITIZABLE.map((g) => (
          <Chip key={g} selected={priorities.includes(g)} onClick={() => toggleGroup(g)}>
            {t.groups[g]}
          </Chip>
        ))}
      </div>
      <AtlasReacts text={full ? `Máximo ${MAX_PRIORITIES}: si todo es prioridad, nada lo es. Quita una para cambiarla.` : focusReaction(priorities)} tone={full ? 'warning' : 'default'} />
    </div>
  );
}

// 6 · Cardio y core ----------------------------------------------------------------------

export function CardioStep({ profile, onChange }: StepProps) {
  const goal = profile.objectives[0] ?? 'hypertrophy';
  const recommended = RECOMMENDED_CARDIO[goal];
  const sessions = profile.includeCardio ? profile.cardioSessions : 0;
  const options = [0, 1, 2, 3, 4];
  return (
    <div className="space-y-6">
      <section>
        <Label>Días de cardio a la semana</Label>
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Días de cardio">
          {options.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={sessions === n}
              onClick={() => {
                tap();
                onChange({ ...profile, includeCardio: n > 0, cardioSessions: Math.max(1, n) });
              }}
              className={cn(
                'relative flex h-16 flex-col items-center justify-center rounded-[16px] border transition-colors',
                sessions === n ? 'border-accent bg-accent text-accent-text' : 'border-border bg-surface/70 text-text',
              )}
            >
              <span className="text-headline font-bold tabular">{n === 0 ? 'No' : n}</span>
              {n === recommended ? <span className={cn('text-[0.625rem] font-bold tracking-wide uppercase', sessions === n ? 'text-accent-text/80' : 'text-accent')}>Ideal</span> : null}
            </button>
          ))}
        </div>
      </section>
      <div className="rounded-[18px] border border-border bg-surface/70 px-4">
        <Switch checked={profile.dedicatedCore} onChange={(dedicatedCore) => onChange({ ...profile, dedicatedCore })} label="Abdominales específicos" description="Un bloque de core al final de dos sesiones." />
      </div>
      <AtlasReacts text={cardioReaction(sessions, recommended)} />
    </div>
  );
}

// 7 · Molestias y ejercicios a evitar --------------------------------------------------------

export function LimitsStep({ profile, onChange, onPickAvoid, exerciseName }: StepProps & { onPickAvoid: () => void; exerciseName: (id: string) => string | undefined }) {
  const discomforts = discomfortsOf(profile.avoidPatterns);
  const toggle = (d: Discomfort) => {
    tap();
    const next = discomforts.includes(d) ? discomforts.filter((x) => x !== d) : [...discomforts, d];
    // Se conservan los patrones que no vienen de una molestia (p. ej. elegidos antes a mano).
    const known = new Set(Object.values(DISCOMFORT_PATTERNS).flat());
    onChange({ ...profile, avoidPatterns: [...profile.avoidPatterns.filter((p) => !known.has(p)), ...patternsFor(next)] });
  };
  const none = !discomforts.length;
  return (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <ChoiceCard
          selected={none}
          onClick={() => {
            tap();
            const known = new Set(Object.values(DISCOMFORT_PATTERNS).flat());
            onChange({ ...profile, avoidPatterns: profile.avoidPatterns.filter((p) => !known.has(p)) });
          }}
          icon={<ShieldCheck className="size-5" />}
          title="Nada, todo bien"
        />
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Molestias">
          {(Object.keys(DISCOMFORT_LABEL) as Discomfort[]).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={discomforts.includes(d)}
              onClick={() => toggle(d)}
              className={cn('h-14 rounded-[18px] border text-caption font-semibold transition-colors', discomforts.includes(d) ? 'border-warning bg-warning/15 text-text' : 'border-border bg-surface/70 text-text-2')}
            >
              {DISCOMFORT_LABEL[d]}
            </button>
          ))}
        </div>
      </div>
      <section>
        <Label>Ejercicios que no quieres hacer</Label>
        <div className="flex flex-wrap gap-2">
          {profile.dislikedExerciseIds.map((id) => (
            <Chip key={id} selected onClick={() => onChange({ ...profile, dislikedExerciseIds: profile.dislikedExerciseIds.filter((x) => x !== id) })} icon={<X className="size-3.5" />}>
              {exerciseName(id) ?? 'Ejercicio'}
            </Chip>
          ))}
          <Chip onClick={onPickAvoid} icon={<Plus className="size-3.5" />}>
            Añadir
          </Chip>
        </div>
      </section>
      <AtlasReacts text={limitsReaction(discomforts, profile.dislikedExerciseIds.length)} />
    </div>
  );
}

