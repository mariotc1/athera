import { useState } from 'react';
import { CalendarPlus, Eye, WandSparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { planService } from '@/services/planService';
import { toast } from '@/stores/uiStore';
import { Card } from '@/ui';

export function NoPlanCard() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const options = [
    {
      icon: WandSparkles,
      title: 'Generar con el asistente',
      body: 'Responde unas preguntas y obtén una distribución semanal razonada.',
      onClick: () => navigate('/plan/asistente'),
    },
    {
      icon: CalendarPlus,
      title: 'Crear mi plan',
      body: 'Define tú mismo las sesiones de cada día.',
      onClick: async () => {
        setBusy(true);
        await planService.ensureActivePlan();
        navigate('/plan/semanal');
      },
    },
    {
      icon: Eye,
      title: 'Ver un plan de ejemplo',
      body: 'Un plan de muestra, marcado como ejemplo, que puedes editar o eliminar.',
      onClick: async () => {
        setBusy(true);
        await planService.createDemoPlan();
        toast.info('Plan de ejemplo cargado. Sus sesiones aparecen marcadas como «Ejemplo».');
        setBusy(false);
      },
    },
  ];
  return (
    <Card className="overflow-hidden">
      <div className="p-4 pb-2">
        <h2 className="text-headline font-semibold text-text">Aún no tienes un plan semanal</h2>
        <p className="mt-1 text-caption text-text-2">Tu plan se repite cada semana. Después puedes mover, saltar o ajustar cualquier sesión concreta.</p>
      </div>
      <ul className="divide-y divide-border">
        {options.map((o) => (
          <li key={o.title}>
            <button type="button" disabled={busy} onClick={() => void o.onClick()} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-surface-2 disabled:opacity-50">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <o.icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-text">{o.title}</span>
                <span className="block text-caption text-text-2">{o.body}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
