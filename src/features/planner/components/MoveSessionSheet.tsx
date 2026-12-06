import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Info, Sparkles } from 'lucide-react';
import { addDaysKey, todayKey } from '@/domain/dates';
import { moveOptions } from '@/domain/scheduling';
import type { DateKey, ScheduledSession } from '@/domain/types';
import { capitalize, formatDateKey } from '@/lib/format';
import { cn } from '@/lib/cn';
import { scheduleService } from '@/services/scheduleService';
import { toast } from '@/stores/uiStore';
import { Badge, Button, Sheet, Skeleton } from '@/ui';
import { useSchedulingContext, useSessionsInRange } from '../hooks/usePlanner';

/**
 * Mover una sesión: muestra fechas disponibles con conflictos y avisos de recuperación,
 * sugiere las mejores alternativas y pide confirmación explícita.
 */
export function MoveSessionSheet({ session, open, onClose, onMoved }: { session: ScheduledSession; open: boolean; onClose: () => void; onMoved?: (s: ScheduledSession) => void }) {
  const ctx = useSchedulingContext();
  const from = addDaysKey(todayKey(), -4);
  const to = addDaysKey(session.date < todayKey() ? todayKey() : session.date, 11);
  const nearby = useSessionsInRange(from, to);
  const [selected, setSelected] = useState<DateKey | null>(null);
  const [saving, setSaving] = useState(false);

  const options = useMemo(() => (ctx && nearby ? moveOptions(session, nearby, ctx) : undefined), [ctx, nearby, session]);
  const chosen = options?.find((o) => o.date === selected);

  const confirm = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const moved = await scheduleService.moveSession(session.id, selected);
      toast.success(`Sesión movida al ${formatDateKey(selected, "EEEE d 'de' MMMM")}`);
      onClose();
      onMoved?.(moved);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo mover la sesión');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Mover sesión"
      description={`«${session.name}» · ${capitalize(formatDateKey(session.date, "EEEE d 'de' MMMM"))}`}
      full
      footer={
        <Button block size="lg" disabled={!selected} loading={saving} onClick={() => void confirm()}>
          {selected ? `Mover al ${formatDateKey(selected, "EEEE d")}` : 'Elige una fecha'}
        </Button>
      }
    >
      {!options ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : (
        <>
          {chosen && chosen.warnings.length > 0 ? (
            <div className="mb-3 rounded-2xl bg-warning-soft p-3 text-caption text-text">
              <p className="font-semibold">Antes de confirmar</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {chosen.warnings.map((w) => (
                  <li key={w.message}>{w.message}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <ul className="space-y-2" role="radiogroup" aria-label="Fechas disponibles">
            {options.map((o) => {
              const warn = o.warnings.filter((w) => w.severity === 'warning');
              const info = o.warnings.filter((w) => w.severity === 'info');
              const active = selected === o.date;
              return (
                <li key={o.date}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelected(o.date)}
                    className={cn('flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors', active ? 'border-accent bg-accent-soft' : 'border-border bg-surface active:bg-surface-2')}
                  >
                    <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2', active ? 'border-accent bg-accent text-accent-text' : 'border-border-strong')}>
                      {active ? <Check className="size-3" strokeWidth={3} /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-text">{capitalize(formatDateKey(o.date, "EEEE d 'de' MMM"))}</span>
                        {o.recommended ? (
                          <Badge tone="success" icon={<Sparkles className="size-3" />}>
                            Sugerida
                          </Badge>
                        ) : null}
                        {o.date === todayKey() ? <Badge tone="accent">Hoy</Badge> : null}
                      </span>
                      {warn.map((w) => (
                        <span key={w.message} className="mt-1 flex gap-1.5 text-caption text-warning">
                          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                          <span className="text-text-2">{w.message}</span>
                        </span>
                      ))}
                      {info.map((w) => (
                        <span key={w.message} className="mt-1 flex gap-1.5 text-caption text-text-3">
                          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                          {w.message}
                        </span>
                      ))}
                      {o.warnings.length === 0 ? <span className="mt-0.5 block text-caption text-text-3">Sin conflictos</span> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Sheet>
  );
}
