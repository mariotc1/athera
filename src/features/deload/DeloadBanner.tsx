import { useState } from 'react';
import { addDaysKey } from '@/domain/dates';
import { formatDateKey } from '@/lib/format';
import { AtlasTip, AtlasTipAction } from '@/ui';
import { useDeload } from '@/features/coach/hooks/useDeload';
import { DeloadSheet } from './DeloadSheet';

/** En Plan, mientras dura (o está aceptada) la descarga: qué semana es y que el plan vuelve solo. */
export function DeloadBanner() {
  const deload = useDeload();
  const [open, setOpen] = useState(false);
  const d = deload?.active;
  if (!d) return null;
  const back = formatDateKey(addDaysKey(d.to, 1), "EEEE d");
  return (
    <>
      <AtlasTip action={<AtlasTipAction onClick={() => setOpen(true)}>Ver o terminar antes</AtlasTipAction>}>
        <span className="font-semibold text-text">Semana de descarga</span> del {formatDateKey(d.from, 'd')} al {formatDateKey(d.to, "d 'de' MMMM")}: tus sesiones llevan menos series. El {back} vuelve tu plan solo.
      </AtlasTip>
      <DeloadSheet open={open} onClose={() => setOpen(false)} active={d} />
    </>
  );
}
