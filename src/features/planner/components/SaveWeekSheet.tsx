import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { WeekSession } from '@/domain/weekAsPlan';
import { t } from '@/i18n/es';
import { haptic } from '@/lib/haptics';
import { weekPlanService } from '@/services/weekPlanService';
import { toast } from '@/stores/uiStore';
import { Button, Sheet, TextInput } from '@/ui';

/** Revisar y nombrar la semana antes de guardarla como plan. */
export function SaveWeekSheet({ open, onClose, sessions }: { open: boolean; onClose: () => void; sessions: readonly WeekSession[] }) {
  const navigate = useNavigate();
  const [name, setName] = useState('Mi semana');
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      await weekPlanService.saveWeekAsPlan(name, sessions);
      haptic('success');
      toast.success('Plan guardado: se repetirá cada semana. Ajusta lo que quieras.');
      onClose();
      navigate('/plan/semanal');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el plan');
      setSaving(false);
    }
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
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
  );
}
