import { useState, type ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Sheet } from './Sheet';

/** Explicación accesible por toque (no depende del hover). */
export function InfoTip({ title, children, label = 'Más información' }: { title: string; children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={label}
        className="-m-2 inline-flex size-8 items-center justify-center rounded-full text-text-3 hover:text-text-2"
        onClick={() => setOpen(true)}
      >
        <Info className="size-4" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <div className="space-y-3 text-body text-text-2">{children}</div>
      </Sheet>
    </>
  );
}
