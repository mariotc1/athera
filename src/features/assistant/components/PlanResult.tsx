import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowLeftRight, ChevronDown, ChevronLeft, MessageCircleQuestion, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { PlanProposal, ProposedSession } from '@/domain/planner/engine';
import type { Exercise, PlanningProfile, Weekday } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Button, IconButton, Select } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { plannedSummary } from '@/features/planner/planText';

const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** Resumen de una línea: cuántos días de fuerza y de cardio y cuánto duran. */
function summary(p: PlanProposal): string {
  const strength = p.sessions.filter((s) => s.kind !== 'cardio').length;
  const cardio = p.sessions.filter((s) => s.kind === 'cardio').length;
  const mins = p.sessions.map((s) => s.estimatedMin);
  const range = Math.min(...mins) === Math.max(...mins) ? `~${mins[0]} min` : `${Math.min(...mins)}–${Math.max(...mins)} min`;
  return [`${strength} ${strength === 1 ? 'día' : 'días'} de fuerza`, cardio ? `${cardio} de cardio` : null, range].filter(Boolean).join(' · ');
}

/** Nombre corto para la tira de la semana: «Torso», «Pierna», «Cuerpo A», «Cardio». */
function shortName(s: ProposedSession): string {
  if (s.kind === 'cardio') return 'Cardio';
  const full = /^Cuerpo completo ?(\w)?/.exec(s.name);
  return full ? `Cuerpo${full[1] ? ` ${full[1]}` : ''}` : s.name.split(' ')[0]!;
}

/** Lo que trabaja una sesión, en palabras. */
function sessionLine(s: ProposedSession): string {
  return s.groups.filter((g) => g !== 'cardio').map((g) => t.groups[g]).join(' · ') || 'Cardio';
}

/**
 * El plan propuesto en una sola pantalla: la semana de un vistazo, la explicación de Atlas a
 * demanda, cada sesión editable en el sitio y una única acción principal: guardar.
 */
export function PlanResult({
  proposal,
  profile,
  exerciseMap,
  onUpdateSession,
  onSwap,
  onAdd,
  onRegenerate,
  onBack,
  onSave,
  saving,
}: {
  proposal: PlanProposal;
  profile: PlanningProfile;
  exerciseMap: Map<string, Exercise> | undefined;
  onUpdateSession: (index: number, fn: (s: ProposedSession) => ProposedSession) => void;
  onSwap: (index: number, key: string) => void;
  onAdd: (index: number) => void;
  onRegenerate: () => void;
  onBack: () => void;
  onSave: () => void;
  saving: boolean;
}) {
  const [why, setWhy] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const byDay = new Map(proposal.sessions.map((s, i) => [s.weekday, i]));

  const focus = (i: number) => {
    setOpen(i);
    window.setTimeout(() => document.getElementById(`session-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <div className="flex h-11 items-center justify-between">
        <button type="button" onClick={onBack} className="-ml-2 flex min-h-11 items-center gap-0.5 pr-2 text-caption font-semibold text-text-2">
          <ChevronLeft className="size-5" aria-hidden /> Ajustar respuestas
        </button>
        <button type="button" onClick={onRegenerate} className="flex min-h-11 items-center gap-1.5 text-caption font-semibold text-text-2" aria-label="Ver otra propuesta">
          <RefreshCw className="size-4" aria-hidden /> Otra propuesta
        </button>
      </div>

      <header className="mt-3 flex items-end gap-3">
        <Mascot mood="cheer" className="size-14" />
        <div className="min-w-0 rounded-[22px] rounded-bl-[6px] bg-surface-2 px-4 py-3">
          <p className="text-micro font-semibold tracking-[0.14em] text-accent uppercase">Tu semana</p>
          <h1 className="text-[1.375rem] leading-[1.15] font-bold tracking-[-0.03em] text-text">{proposal.name}</h1>
          <p className="mt-0.5 text-caption text-text-2">{summary(proposal)}</p>
        </div>
      </header>

      <div className="mt-5 grid grid-cols-7 gap-1.5" role="list" aria-label="Semana propuesta">
        {WEEKDAYS.map((d) => {
          const i = byDay.get(d);
          const s = i !== undefined ? proposal.sessions[i] : undefined;
          return (
            <button
              key={d}
              type="button"
              role="listitem"
              disabled={i === undefined}
              onClick={() => i !== undefined && focus(i)}
              aria-label={`${t.weekdays[d]}: ${s ? s.name : 'descanso'}`}
              className="flex flex-col items-center gap-1.5"
            >
              <span className="text-micro font-semibold text-text-3">{t.weekdaysInitial[d]}</span>
              <span
                className={cn(
                  'flex h-16 w-full items-end justify-center overflow-hidden rounded-[12px] px-0.5 pb-1.5 text-[0.625rem] leading-tight font-bold transition-[box-shadow]',
                  s ? (s.kind === 'cardio' ? 'bg-[var(--ring-sets)] text-[#08151a]' : 'bg-accent text-accent-text') : 'bg-surface-2 text-text-3',
                  i !== undefined && open === i && 'ring-2 ring-text/70 ring-offset-2 ring-offset-bg',
                )}
              >
                <span className="line-clamp-2 break-words">{s ? shortName(s) : '—'}</span>
              </span>
            </button>
          );
        })}
      </div>

      <section className="mt-5">
        <button
          type="button"
          onClick={() => setWhy(!why)}
          aria-expanded={why}
          className="flex w-full items-center gap-3 rounded-[20px] border border-accent/25 bg-surface/70 px-4 py-3 text-left active:bg-surface-2"
        >
          <MessageCircleQuestion className="size-5 shrink-0 text-accent" aria-hidden />
          <span className="min-w-0 flex-1 font-semibold text-text">{why ? `${MASCOT_NAME} te lo explica` : `¿Por qué así, ${MASCOT_NAME}?`}</span>
          <ChevronDown className={cn('size-4 shrink-0 text-text-3 transition-transform', why && 'rotate-180')} aria-hidden />
        </button>
        <AnimatePresence initial={false}>
          {why ? (
            <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden pt-3">
              {proposal.explanation.map((line, i) => (
                <motion.li
                  key={line}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.12 * i, duration: 0.25 }}
                  className="mr-6 rounded-[18px] rounded-tl-[6px] bg-surface-2 px-4 py-2.5 text-caption text-text"
                >
                  {line}
                </motion.li>
              ))}
            </motion.ul>
          ) : null}
        </AnimatePresence>
      </section>

      {proposal.warnings.length ? (
        <div className="mt-3 space-y-2">
          {proposal.warnings.map((w) => (
            <p key={w} className="flex gap-2 rounded-[18px] bg-warning/10 px-3.5 py-2.5 text-caption text-text">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {w}
            </p>
          ))}
        </div>
      ) : null}

      <section className="mt-5 space-y-2.5 pb-4" aria-label="Sesiones">
        {proposal.sessions.map((s, i) => {
          const expanded = open === i;
          const over = s.estimatedMin > (profile.minutesPerDay[s.weekday] ?? 60) + 5;
          return (
            <article key={`${s.weekday}-${s.name}-${i}`} id={`session-${i}`} className={cn('scroll-mt-4 rounded-[22px] border bg-surface/70 transition-colors', expanded ? 'border-accent/35' : 'border-border')}>
              <button type="button" onClick={() => setOpen(expanded ? null : i)} aria-expanded={expanded} className="flex w-full items-center gap-3 p-4 text-left">
                <span className={cn('flex size-11 shrink-0 flex-col items-center justify-center rounded-[14px] text-micro font-bold uppercase', s.kind === 'cardio' ? 'bg-[var(--ring-sets)]/15 text-[var(--ring-sets)]' : 'bg-accent-soft text-accent')}>
                  {t.weekdaysShort[s.weekday]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-text">{s.name}</span>
                  <span className="block truncate text-caption text-text-2">
                    {sessionLine(s)} · <span className={over ? 'text-warning' : ''}>~{s.estimatedMin} min</span>
                  </span>
                </span>
                <ChevronDown className={cn('size-4 shrink-0 text-text-3 transition-transform', expanded && 'rotate-180')} aria-hidden />
              </button>
              {expanded ? (
                <div className="border-t border-border/70 px-4 pt-2 pb-3">
                  <ul className="divide-y divide-border/50">
                    {s.exercises.map((pe) => {
                      const ex = exerciseMap?.get(pe.exerciseId);
                      return (
                        <li key={pe.key} className="flex items-center gap-2.5 py-2">
                          {ex ? <ExerciseVisual exercise={ex} size="sm" /> : null}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-caption font-semibold text-text">{ex?.nameEs ?? 'Ejercicio'}</span>
                            <span className="block text-micro text-text-3 tabular">{plannedSummary(pe, ex)}</span>
                          </span>
                          <IconButton label={`Cambiar ${ex?.nameEs ?? 'ejercicio'}`} size="sm" onClick={() => onSwap(i, pe.key)}>
                            <ArrowLeftRight className="size-4" />
                          </IconButton>
                          <IconButton label={`Quitar ${ex?.nameEs ?? 'ejercicio'}`} size="sm" onClick={() => onUpdateSession(i, (x) => ({ ...x, exercises: x.exercises.filter((e) => e.key !== pe.key) }))}>
                            <Trash2 className="size-4" />
                          </IconButton>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-2 flex items-center gap-2">
                    <Button size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={() => onAdd(i)}>
                      Añadir
                    </Button>
                    <span className="ml-auto text-caption text-text-3">Día</span>
                    <Select aria-label={`Día de ${s.name}`} value={s.weekday} onChange={(e) => onUpdateSession(i, (x) => ({ ...x, weekday: Number(e.target.value) as Weekday }))} className="h-9 w-32 text-caption">
                      {WEEKDAYS.map((d) => (
                        <option key={d} value={d}>
                          {t.weekdays[d]}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              ) : null}
            </article>
          );
        })}
      </section>

      <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-bg from-75% to-transparent pt-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button block size="lg" loading={saving} onClick={onSave}>
          Guardar mi semana
        </Button>
        <p className="mt-2 text-center text-micro text-text-3">Podrás cambiar cualquier sesión después, desde Plan.</p>
      </div>
    </div>
  );
}
