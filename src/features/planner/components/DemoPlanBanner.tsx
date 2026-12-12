import { useState } from 'react';
import type { TrainingPlan } from '@/domain/types';
import { planService } from '@/services/planService';
import { confirmAction, toast } from '@/stores/uiStore';
import { AtlasTip, AtlasTipAction } from '@/ui';

/**
 * El plan de ejemplo como herramienta de aprendizaje: Atlas explica qué se está viendo y ofrece
 * quedárselo o quitarlo. Se muestra mientras el plan activo sea el de ejemplo.
 */
export function DemoPlanBanner({ plan }: { plan: TrainingPlan }) {
  const [busy, setBusy] = useState(false);
  const adopt = async () => {
    setBusy(true);
    await planService.adoptDemoPlan(plan.id);
    toast.success('Ahora es tu plan. Cámbialo cuando quieras desde «Editar».');
  };
  const remove = async () => {
    const ok = await confirmAction({
      title: '¿Quitar el plan de ejemplo?',
      description: 'Se borran sus sesiones futuras. Después podrás crear el tuyo, solo o con Atlas.',
      confirmLabel: 'Quitar ejemplo',
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    await planService.deletePlan(plan.id);
    toast.success('Ejemplo quitado');
  };
  return (
    <AtlasTip
      action={
        busy ? null : (
          <>
            <AtlasTipAction onClick={() => void adopt()}>Usarlo como mío</AtlasTipAction>
            <AtlasTipAction onClick={() => void remove()}>Quitar ejemplo</AtlasTipAction>
          </>
        )
      }
    >
      <span className="font-semibold text-text">Esto es un ejemplo.</span> Cada día tiene su sesión y sus ejercicios, con días de descanso entre medias. Toca un día para ver qué incluye.
    </AtlasTip>
  );
}
