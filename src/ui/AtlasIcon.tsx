import type { SVGProps } from 'react';

/**
 * Atlas en trazo, para la barra de navegación: la misma silueta que la mascota (antena, cuerpo
 * redondeado y visor con dos ojos) dibujada como los iconos de Lucide para que encaje con el resto.
 */
export function AtlasIcon({ strokeWidth = 2, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 3.5v2.5" />
      <circle cx="12" cy="2.6" r="0.6" fill="currentColor" />
      <rect x="3" y="6" width="18" height="15" rx="6.5" />
      <rect x="6.5" y="10" width="11" height="7" rx="3.5" />
      <path d="M10 12.6v1.6M14 12.6v1.6" />
    </svg>
  );
}
