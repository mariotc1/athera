import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';

/** Cabecera con título grande (estilo iOS) o compacta con botón atrás. */
export function PageHeader({
  title,
  eyebrow,
  subtitle,
  actions,
  back,
  className,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Ruta de retorno o `true` para volver en el historial. */
  back?: string | boolean;
  className?: string;
}) {
  const navigate = useNavigate();
  const goBack = () => {
    if (typeof back === 'string') navigate(back);
    else if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };
  return (
    <header className={cn('px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-4 lg:px-0 lg:pt-8', className)}>
      {back ? (
        <div className="-ml-2 mb-1 flex items-center justify-between">
          <IconButton label="Volver" onClick={goBack}>
            <ChevronLeft className="size-6" />
          </IconButton>
          <div className="flex items-center gap-1">{actions}</div>
        </div>
      ) : null}
      {eyebrow ? <p className="mb-1.5 text-[0.72rem] font-semibold tracking-[0.1em] text-text-3 uppercase">{eyebrow}</p> : null}
      {/* Las acciones se centran con la línea del título, no con el bloque entero. */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 text-display font-bold tracking-[-0.035em] text-text">{title}</h1>
        {!back && actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
      </div>
      {subtitle ? <p className="mt-1.5 max-w-xl text-body text-text-2">{subtitle}</p> : null}
    </header>
  );
}
