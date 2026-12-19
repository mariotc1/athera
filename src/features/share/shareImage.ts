/**
 * Comparte la tarjeta con la hoja nativa del sistema junto con el enlace a ATHÉRA: en WhatsApp,
 * Telegram o Mensajes llega la imagen y un enlace que abre la app. Instagram solo recoge la
 * imagen (desde la web no hay forma de añadir su sticker de enlace). Donde no se pueden
 * compartir archivos (la mayoría de escritorios), la descarga.
 */
export async function shareImage(blob: Blob, fileName: string, text: string, url: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], fileName, { type: 'image/png' });
  const withLink = { files: [file], text: `${text} ${url}`, url };
  const payload = navigator.canShare?.(withLink) ? withLink : navigator.canShare?.({ files: [file] }) ? { files: [file], text: `${text} ${url}` } : null;
  if (payload) {
    try {
      await navigator.share(payload);
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  downloadImage(blob, fileName);
  return 'downloaded';
}

/** Descarga la imagen tal cual (PNG con su transparencia). */
export function downloadImage(blob: Blob, fileName: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export const canShareFiles = () => typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
