import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { LucideIcon } from 'lucide-react';

/** SVG de un icono de Lucide como texto, para dibujarlo en el canvas de las tarjetas. */
export function iconMarkup(Icon: LucideIcon, color: string, strokeWidth = 2.2): string {
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => root.render(createElement(Icon, { color, strokeWidth, size: 24 })));
  const html = host.innerHTML;
  root.unmount();
  return html;
}
