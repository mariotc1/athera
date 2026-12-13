import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { todayKey, weekStartOf } from '@/domain/dates';
import { shouldOfferWeekAsPlan, weekAsPlan } from '@/domain/weekAsPlan';
import { t } from '@/i18n/es';
import { haptic } from '@/lib/haptics';
import { weekPlanService } from '@/services/weekPlanService';
import { toast } from '@/stores/uiStore';
import { AtlasTip, AtlasTipAction, Button, Sheet, TextInput } from '@/ui';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { useActivePlan } from '../hooks/usePlanner';

function listEs(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}` : (items[0] ?? '');
}

/**
 * «Guarda esta semana como tu plan»: el domingo, a quien no tiene plan y ha entrenado al menos
 * dos días, Atlas le ofrece repetir esa semana. Se puede revisar, ponerle nombre y guardar;
 * «Ahora no» no vuelve a preguntar esa semana y el lunes desaparece solo.
 */
export function WeekAsPlanOffer({ className }: { className?: string }) {
  const navigate = useNavigate();
  const data = useTrainingData();
  const active = useActivePlan();
  const dismissed = useLiveQuery(() => weekPlanService.dismissedWeek(), []);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('Mi semana');
  const [saving, setSaving] = useState(false);
  const today = todayKey();
  const sessions = useMemo(() => (data ? weekAsPlan(data, weekStartOf(today)) : []), [data, today]);

  if (!data || !active || dismissed === undefined) return null;
  const hasPlan = !!active.plan && active.templates.length > 0;
  if (!shouldOfferWeekAsPlan({ today, hasPlan, sessions: sessions.length, dismissedWeek: dismissed }) && !open) return null;

  const days = [...new Set(sessions.map((s) => t.weekdays[s.weekday]!.toLowerCase()))];
  const save = async () => {
    setSaving(true);
    try {
      await weekPlanService.saveWeekAsPlan(name, sessions);
      haptic('success');
      toast.success('Plan guardado: se repetirá cada semana. Ajusta lo que quieras.');
      setOpen(false);
      navigate('/plan/semanal');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el plan');
      setSaving(false);
    }
  };

  return (
    <>
      <AtlasTip
        className={className}
        mood="cheer"
        action={
          <>
            <AtlasTipAction onClick={() => setOpen(true)}>Guardar como mi plan</AtlasTipAction>
            <AtlasTipAction onClick={() => void weekPlanService.dismissOffer()}>Ahora no</AtlasTipAction>
          </>
        }
      >
        <span className="font-semibold text-text">Buena semana.</span> Entrenaste el {listEs(days)}. ¿La guardo como tu plan para repetirla cada semana?
      </AtlasTip>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Tu semana como plan"
        description="Se repetirá cada semana. Después podrás cambiar cualquier sesión."
        footer={
          <Button block size="lg" loading={saving} disabled={name.trim().length < 2} onClick={() => void save()}>
            Guardar mi plan
          </Button>
        }
      >
        <div className="space-y-4">
          <TextInput aria-label="Nombre del plan" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          <ul className="divide-y divide-border overflow-hidden rounded-[18px] border border-border">
            {sessions.map((s) => (
              <li key={s.workoutId} className="flex items-center gap-3 px-4 py-3">
                <span className="w-10 shrink-0 text-caption font-bold text-text-2 uppercase">{t.weekdaysShort[s.weekday]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-text">{s.name}</span>
                  <span className="block text-caption text-text-2">
                    {s.exercises.length} {s.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Sheet>
    </>
  );
}
