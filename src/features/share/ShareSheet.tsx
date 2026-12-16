import { useEffect, useState } from 'react';
import { Download, Share } from 'lucide-react';
import { haptic } from '@/lib/haptics';
import { toast } from '@/stores/uiStore';
import { Button, Sheet } from '@/ui';
import { renderShareCard, type CardSpec } from './renderShareCard';
import { canShareFiles, shareImage } from './shareImage';

/**
 * Vista previa de la tarjeta y el botón de compartir. La imagen se genera en el móvil.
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
  build: () => CardSpec | null;
}) {
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const spec = open ? build() : null;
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
      <div className="flex flex-col items-center">
        <div className="aspect-[9/16] h-[min(52dvh,30rem)] overflow-hidden rounded-[22px] border border-border bg-[#080A09] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]">
          {image ? <img src={image.url} alt={`Vista previa: ${title}`} className="size-full object-cover" /> : <div className="size-full animate-pulse bg-surface-2" />}
        </div>
      </div>
    </Sheet>
  );
}
