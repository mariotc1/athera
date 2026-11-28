import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useUiStore } from '@/stores/uiStore';
import { Button } from './Button';

/** Diálogo de confirmación global, invocado con `confirmAction()`. */
export function ConfirmDialog() {
  const confirm = useUiStore((s) => s.confirm);
  const resolve = useUiStore((s) => s.resolveConfirm);

  useEffect(() => {
    if (!confirm) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && resolve(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [confirm, resolve]);

  return createPortal(
    <AnimatePresence>
      {confirm ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center">
          <motion.div
            className="absolute inset-0 bg-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => resolve(false)}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="relative w-full max-w-sm rounded-[26px] bg-bg-elevated p-5 shadow-raised"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 480, damping: 36 }}
          >
            <h2 id="confirm-title" className="text-headline font-bold text-text">
              {confirm.title}
            </h2>
            {confirm.description ? <div className="mt-2 text-body text-text-2">{confirm.description}</div> : null}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => resolve(false)} className="sm:min-w-28">
                {confirm.cancelLabel ?? 'Cancelar'}
              </Button>
              <Button
                variant={confirm.destructive ? 'danger' : 'primary'}
                onClick={() => resolve(true)}
                autoFocus
                className="sm:min-w-28"
              >
                {confirm.confirmLabel ?? 'Confirmar'}
              </Button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
