import { useState } from 'react';
import { CalendarCheck, Gauge, Layers, Weight } from 'lucide-react';
import { addDaysKey } from '@/domain/dates';
import type { DeloadProposal, DeloadRecord } from '@/domain/deload';
import { formatDateKey } from '@/lib/format';
import { deloadService } from '@/services/deloadService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Button, Sheet } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

const CHANGES = [
  { icon: Layers, text: 'Unas 4 de cada 10 series menos' },
  { icon: Weight, text: 'El mismo peso, sin buscar récords' },
  { icon: Gauge, text: 'Para con 3–4 repeticiones en reserva' },
  { icon: CalendarCheck, text: 'Los mismos días de siempre' },
] as const;

/** «del lunes 4 al domingo 10 de enero». */
function deloadRange(from: string, to: string): string {
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `del ${formatDateKey(from, sameMonth ? "EEEE d" : "EEEE d 'de' MMMM")} al ${formatDateKey(to, "EEEE d 'de' MMMM")}`;
}

/**
 * La descarga explicada en una hoja: cuándo, por qué (con sus pruebas), qué cambia y que al acabar
 * vuelve tu organización sola. Con propuesta: empezar o «ahora no»; en curso: terminarla antes.
 */
export function DeloadSheet({ open, onClose, proposal, active }: { open: boolean; onClose: () => void; proposal?: DeloadProposal | null; active?: DeloadRecord | null }) {
  const [busy, setBusy] = useState(false);
  const range = active ?? proposal;
  if (!range) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;
  const back = formatDateKey(addDaysKey(range.to, 1), "EEEE d 'de' MMMM");

  const accept = async () => {
    setBusy(true);
    await deloadService.accept({ from: proposal!.from, to: proposal!.to });
    setBusy(false);
    toast.success('Semana de descarga en marcha');
    onClose();
  };
  const decline = async () => {
    await deloadService.decline({ from: proposal!.from, to: proposal!.to });
    toast.success(`De acuerdo. ${MASCOT_NAME} no insistirá en unas semanas`);
    onClose();
  };
  const finish = async () => {
    const ok = await confirmAction({ title: '¿Terminar la descarga?', description: 'Desde hoy vuelven tus series de siempre.', confirmLabel: 'Terminar' });
    if (!ok) return;
    setBusy(true);
    await deloadService.cancel(active!.id);
    setBusy(false);
    toast.success('Descarga terminada. Vuelve tu plan de siempre');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Semana de descarga"
      footer={
        active ? (
          <Button block size="lg" variant="secondary" loading={busy} onClick={() => void finish()}>
            Terminar la descarga antes
          </Button>
        ) : (
          <div className="flex gap-2.5">
            <Button size="lg" variant="ghost" className="flex-1" onClick={() => void decline()}>
              Ahora no
            </Button>
            <Button size="lg" className="flex-[2]" loading={busy} onClick={() => void accept()}>
              Aceptar
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-[20px] bg-accent-soft p-3.5">
          <Mascot mood={active ? 'happy' : 'thinking'} className="size-11" float={false} />
          <div className="min-w-0">
            <p className="font-semibold text-text first-letter:uppercase">{deloadRange(range.from, range.to)}</p>
            <p className="text-caption text-text-2">El {back} vuelve tu plan tal cual, solo.</p>
          </div>
        </div>

        {proposal?.reasons.length ? (
          <section aria-label="Por qué">
            <p className="mb-1.5 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Por qué ahora</p>
            <ul className="space-y-1.5 px-1">
              {proposal.reasons.map((r) => (
                <li key={r.key} className="flex gap-2 text-caption leading-snug text-text-2">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-warning" aria-hidden />
                  {r.detail}
                </li>
              ))}
              {proposal.preventive ? <li className="pl-3.5 text-caption text-text-3">Una semana suave cada 6–8 de trabajo te ayuda a seguir progresando.</li> : null}
            </ul>
          </section>
        ) : null}

        <section aria-label="Qué cambia">
          <p className="mb-1.5 px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Qué cambia esa semana</p>
          <ul className="grid grid-cols-2 gap-2">
            {CHANGES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-2 rounded-[16px] border border-border bg-surface/70 p-2.5 text-caption leading-snug text-text">
                <Icon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </section>
        <p className="px-1 text-micro text-text-3">Tus sesiones de esas fechas se aligeran solas; tu semana tipo no cambia. Si entrenas libre, tus objetivos de esos días mantienen el peso.</p>
      </div>
    </Sheet>
  );
}
