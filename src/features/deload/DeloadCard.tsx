import { ChevronRight } from 'lucide-react';
import type { DeloadProposal } from '@/domain/deload';
import { formatDateKey } from '@/lib/format';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

/**
 * La propuesta de Atlas en el inicio, en el sitio de sus consejos: qué propone, por qué en
 * píldoras y las fechas. Al tocar, la hoja con todo y la decisión.
 */
export function DeloadCard({ proposal, onOpen }: { proposal: DeloadProposal; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} aria-label={`${MASCOT_NAME} propone una semana de descarga. Ver propuesta`} className="block w-full rounded-[24px] border border-warning/40 bg-surface/70 px-4 pt-3 pb-3.5 text-left active:bg-surface-2">
      <span className="flex h-8 items-center gap-2">
        <Mascot mood="thinking" className="size-7" float={false} />
        <span className="min-w-0 flex-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{MASCOT_NAME} · propuesta</span>
        <ChevronRight className="size-4 text-text-3" aria-hidden />
      </span>
      <span className="mt-1 block text-[0.9375rem] leading-snug font-semibold text-text">Te vendría bien una semana de descarga</span>
      <span className="mt-2 flex flex-wrap gap-1.5">
        {proposal.reasons.map((r) => (
          <span key={r.key} className="rounded-full bg-warning-soft px-2 py-0.5 text-micro font-semibold text-warning">
            {r.label}
          </span>
        ))}
      </span>
      <span className="mt-2 block text-caption text-text-2">
        {formatDateKey(proposal.from, 'EEE d')} – {formatDateKey(proposal.to, "EEE d 'de' MMM")} · menos series, mismo peso
      </span>
    </button>
  );
}
