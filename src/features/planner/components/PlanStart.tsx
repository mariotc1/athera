import { useState } from 'react';
import { ArrowRight, CalendarPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { planService } from '@/services/planService';
import { toast } from '@/stores/uiStore';
import { AtlasTip, AtlasTipAction } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

/**
 * Plan sin semana montada: los dos caminos, inequívocos. Atlas como primera opción (no hace falta
 * saber planificar) y «Crear mi plan» para quien ya sabe lo que quiere. Debajo, una ayuda
 * discreta: ver un plan de ejemplo para aprender cómo se organiza una semana.
 */
export function PlanStart({ resume }: { resume: boolean }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const manual = async () => {
    setBusy(true);
    await planService.ensureActivePlan();
    navigate('/plan/semanal');
  };
  const example = async () => {
    setBusy(true);
    await planService.createDemoPlan();
    toast.info('Plan de ejemplo cargado. Toca los días para ver cómo se reparte.');
    setBusy(false);
  };

  return (
    <section aria-labelledby="plan-start-title" className="space-y-3">
      <div className="px-1 pb-1">
        <h2 id="plan-start-title" className="text-[1.625rem] leading-[1.1] font-bold tracking-[-0.03em] text-text">
          Organiza tu semana
        </h2>
        <p className="mt-1.5 text-body text-text-2">Elige cómo empezar. Después podrás cambiarlo todo.</p>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => navigate('/plan/asistente')}
        className="group relative flex w-full items-center gap-4 overflow-hidden rounded-[26px] border border-accent/40 bg-accent-soft p-5 text-left transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        <Mascot mood="happy" className="size-16" />
        <span className="min-w-0 flex-1">
          <span className="block text-micro font-semibold tracking-[0.14em] text-accent uppercase">Te ayudo yo</span>
          <span className="mt-0.5 block text-[1.25rem] leading-tight font-bold tracking-[-0.02em] text-text">Crear mi plan con {MASCOT_NAME}</span>
          <span className="mt-1 block text-caption text-text-2">Dime tu objetivo y tus días: monto la semana en un minuto.</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-accent transition-transform group-active:translate-x-0.5" aria-hidden />
      </button>

      <button
        type="button"
        disabled={busy}
        onClick={() => void manual()}
        className="flex w-full items-center gap-4 rounded-[26px] border border-border bg-surface/70 p-5 text-left transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        <span className="flex size-16 shrink-0 items-center justify-center rounded-[20px] bg-surface-2 text-text">
          <CalendarPlus className="size-7" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">A mi manera</span>
          <span className="mt-0.5 block text-[1.25rem] leading-tight font-bold tracking-[-0.02em] text-text">{resume ? 'Seguir con mi plan' : 'Crear mi plan'}</span>
          <span className="mt-1 block text-caption text-text-2">Tú eliges los días, las sesiones y los ejercicios.</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-text-3" aria-hidden />
      </button>

      <AtlasTip mood="idle" className="pt-2" action={<AtlasTipAction onClick={() => void example()}>Ver un plan de ejemplo</AtlasTipAction>}>
        ¿No sabes cómo se organiza una semana? Te enseño un ejemplo y lo cambias a tu gusto.
      </AtlasTip>
    </section>
  );
}
