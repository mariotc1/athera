import { useEffect, useState } from 'react';
import { Download, Share } from 'lucide-react';
import { haptic } from '@/lib/haptics';
import { cn } from '@/lib/cn';
import { toast } from '@/stores/uiStore';
import { Button, Sheet } from '@/ui';
import { renderShareCard, type CardSpec } from './renderShareCard';
import { canShareFiles, shareImage } from './shareImage';

/**
 * Vista previa de la tarjeta y el botón de compartir. La imagen se genera en el móvil; el
 * interruptor quita los pesos para quien no quiera enseñarlos.
 */
export function ShareSheet({
  open,
  onClose,
  title,
  fileName,
  text,
  build,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  fileName: string;
  /** Texto que acompaña a la imagen al compartir. */
  text: string;
  build: (hideWeights: boolean) => CardSpec | null;
}) {
  const [hideWeights, setHideWeights] = useState(false);
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const spec = open ? build(hideWeights) : null;
  const specKey = spec ? JSON.stringify(spec, (_k, v) => (v instanceof Map || v instanceof Set ? [...v] : v)) : null;

  useEffect(() => {
    if (!spec) return;
    let alive = true;
    let url: string | null = null;
    void renderShareCard(spec).then((blob) => {
      if (!alive) return;
      url = URL.createObjectURL(blob);
      setImage({ blob, url });
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
    // `specKey` resume el contenido de la tarjeta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specKey]);

  const share = async () => {
    if (!image) return;
    setBusy(true);
    haptic('light');
    const result = await shareImage(image.blob, fileName, text, window.location.origin);
    setBusy(false);
    if (result === 'downloaded') toast.success('Imagen guardada en descargas');
  };
  const native = canShareFiles();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Button size="lg" block loading={busy} disabled={!image} icon={native ? <Share className="size-5" /> : <Download className="size-5" />} onClick={() => void share()}>
          {native ? 'Compartir' : 'Descargar imagen'}
        </Button>
      }
    >
      <div className="flex flex-col items-center gap-4">
        <div className="aspect-[9/16] h-[min(52dvh,30rem)] overflow-hidden rounded-[22px] border border-border bg-[#080A09] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]">
          {image ? <img src={image.url} alt={`Vista previa: ${title}`} className="size-full object-cover" /> : <div className="size-full animate-pulse bg-surface-2" />}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={hideWeights}
          onClick={() => setHideWeights(!hideWeights)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[18px] border border-border bg-surface/70 px-4"
        >
          <span className="text-left">
            <span className="block font-semibold text-text">Ocultar pesos</span>
            <span className="block text-caption text-text-2">Quita el volumen de la tarjeta.</span>
          </span>
          <span className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', hideWeights ? 'bg-accent' : 'bg-surface-2')}>
            <span className={cn('absolute top-1 left-0 size-5 rounded-full bg-white shadow transition-transform', hideWeights ? 'translate-x-6' : 'translate-x-1')} />
          </span>
        </button>
      </div>
    </Sheet>
  );
}
