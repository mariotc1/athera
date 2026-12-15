import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';

let openSheets = 0;

function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    openSheets += 1;
    document.body.style.overflow = 'hidden';
    return () => {
      openSheets -= 1;
      if (openSheets === 0) document.body.style.overflow = '';
    };
  }, [active]);
}

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Altura completa en móvil (para listas largas o buscadores). */
  full?: boolean;
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * Hoja inferior en móvil (arrastrable para cerrar) y diálogo centrado en escritorio.
 */
export function Sheet({ open, onClose, title, description, children, footer, full, size = 'md', className }: SheetProps) {
  const isDesktop = useIsDesktop();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  useScrollLock(open);
  // `onClose` suele ser una función nueva en cada render. Si fuera dependencia del efecto de foco,
  // cada tecla (que vuelve a renderizar al padre) devolvería el foco al panel y cerraría el teclado.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    // Solo enfoca el panel si nada dentro tiene ya el foco (p. ej. un buscador con autoFocus).
    const t = window.setTimeout(() => {
      if (!panelRef.current?.contains(document.activeElement)) panelRef.current?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  };

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-6">
          <motion.div
            className="absolute inset-0 bg-overlay backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            className={cn(
              'relative flex w-full flex-col bg-bg-elevated shadow-raised outline-none',
              'rounded-t-[28px] lg:rounded-[28px]',
              // Nunca bajo la isla ni la barra de estado: la hoja empieza siempre por debajo de la zona segura.
              full ? 'h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] lg:h-[86vh]' : 'max-h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] lg:max-h-[86vh]',
              size === 'lg' ? 'lg:max-w-2xl' : 'lg:max-w-lg',
              className,
            )}
            initial={isDesktop ? { opacity: 0, scale: 0.96, y: 8 } : { y: '100%' }}
            animate={isDesktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={isDesktop ? { opacity: 0, scale: 0.97, y: 8 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 40, mass: 0.9 }}
            drag={isDesktop ? false : 'y'}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
          >
            {!isDesktop ? (
              <div
                className="flex h-6 shrink-0 cursor-grab touch-none items-center justify-center"
                onPointerDown={(e) => dragControls.start(e)}
                aria-hidden
              >
                <div className="h-1.5 w-10 rounded-full bg-border-strong" />
              </div>
            ) : null}
            {title ? (
              <div
                className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 lg:pt-5"
                onPointerDown={(e) => !isDesktop && dragControls.start(e)}
              >
                <div className="min-w-0 pt-1">
                  <h2 id={titleId} className="text-title font-bold text-text">
                    {title}
                  </h2>
                  {description ? <p className="mt-1 text-caption text-text-2">{description}</p> : null}
                </div>
                <IconButton label="Cerrar" size="sm" variant="secondary" onClick={onClose} className="rounded-full">
                  <X className="size-4" />
                </IconButton>
              </div>
            ) : null}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
            {footer ? (
              <div className="shrink-0 border-t border-border px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">{footer}</div>
            ) : (
              <div className="pb-[env(safe-area-inset-bottom)]" />
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
