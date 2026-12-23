import { useEffect, useState } from 'react';
import { Check, Download, Share } from 'lucide-react';
import { haptic } from '@/lib/haptics';
import { cn } from '@/lib/cn';
import { toast } from '@/stores/uiStore';
import { Button, Sheet } from '@/ui';
import { renderShareCard, type CardSpec } from './renderShareCard';
import { PHOTO_GYM_TEMPLATES, renderPhotoGym, type PhotoGymInk, type PhotoGymSpec, type PhotoGymTemplate } from './renderPhotoGym';
import { canShareFiles, downloadImage, shareImage } from './shareImage';

type Mode = 'story' | 'photo';
interface Rendered {
  blob: Blob;
  url: string;
}

/** Genera la imagen cuando cambia `key` y libera la anterior. */
function useRendered(key: string | null, render: () => Promise<Blob>): Rendered | null {
  const [image, setImage] = useState<(Rendered & { key: string }) | null>(null);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    let url: string | null = null;
    void render().then((blob) => {
      if (!alive) return;
      url = URL.createObjectURL(blob);
      setImage({ blob, url, key });
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
    // `key` resume todo lo que cambia la imagen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return image && image.key === key ? image : null;
}

const keyOf = (v: unknown) => JSON.stringify(v, (_k, x) => (x instanceof Map || x instanceof Set ? [...x] : x));

/**
 * Compartir: la historia (tarjeta completa, 1080 × 1920) o Foto Gym, gráficos transparentes para
 * poner encima de tu foto del gimnasio. Cada plantilla se previsualiza sobre una foto de prueba
 * clara u oscura y se descarga o comparte por separado. Todo se genera en el móvil.
 */
export function ShareSheet({
  open,
  onClose,
  title,
  fileName,
  text,
  build,
  photo,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  fileName: string;
  /** Texto que acompaña a la imagen al compartir. */
  text: string;
  build: () => CardSpec | null;
  /** Datos para Foto Gym; sin ellos, solo se ofrece la historia. */
  photo?: () => PhotoGymSpec | null;
}) {
  const [mode, setMode] = useState<Mode>('story');
  const [template, setTemplate] = useState<PhotoGymTemplate>('horizontal');
  const [ink, setInk] = useState<PhotoGymInk>('light');
  const [busy, setBusy] = useState(false);
  const spec = open && mode === 'story' ? build() : null;
  const photoSpec = open && mode === 'photo' && photo ? photo() : null;
  const story = useRendered(spec ? keyOf(spec) : null, () => renderShareCard(spec!));
  const overlay = useRendered(photoSpec ? keyOf([photoSpec, template, ink]) : null, () => renderPhotoGym(photoSpec!, template, ink));
  const image = mode === 'story' ? story : overlay;
  const name = mode === 'story' ? fileName : fileName.replace(/\.png$/, `-fotogym-${template}.png`);
  const native = canShareFiles();

  const share = async () => {
    if (!image) return;
    setBusy(true);
    haptic('light');
    const result = await shareImage(image.blob, name, text, window.location.origin);
    setBusy(false);
    if (result === 'downloaded') toast.success('Imagen guardada en descargas');
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        mode === 'photo' ? (
          <div className="flex gap-2">
            <Button size="lg" variant="secondary" disabled={!image} icon={<Download className="size-5" />} onClick={() => image && downloadImage(image.blob, name)} className="flex-1">
              PNG
            </Button>
            {native ? (
              <Button size="lg" loading={busy} disabled={!image} icon={<Share className="size-5" />} onClick={() => void share()} className="flex-[2]">
                Compartir
              </Button>
            ) : null}
          </div>
        ) : (
          <Button size="lg" block loading={busy} disabled={!image} icon={native ? <Share className="size-5" /> : <Download className="size-5" />} onClick={() => void share()}>
            {native ? 'Compartir' : 'Descargar imagen'}
          </Button>
        )
      }
    >
      <div className="flex flex-col items-center gap-3">
        {photo ? <ModePicker mode={mode} onChange={setMode} /> : null}

        {mode === 'story' ? (
          <div className="aspect-[9/16] h-[min(52dvh,30rem)] overflow-hidden rounded-[22px] border border-border bg-[#080A09] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]">
            {image ? <img src={image.url} alt={`Vista previa: ${title}`} className="size-full object-cover" /> : <div className="size-full animate-pulse bg-surface-2" />}
          </div>
        ) : (
          <>
            {/* Una «foto» de prueba, clara u oscura, para ver cómo queda encima de la tuya. */}
            <div
              className={cn(
                'relative flex aspect-[4/5] h-[min(34dvh,19rem)] items-end justify-center overflow-hidden rounded-[22px] border border-border p-4',
                ink === 'light' ? 'bg-[radial-gradient(120%_90%_at_30%_20%,#5d5a55_0%,#2b2a28_45%,#121212_100%)]' : 'bg-[radial-gradient(120%_90%_at_30%_20%,#ffffff_0%,#e9e4dc_45%,#c9c2b7_100%)]',
              )}
            >
              {image ? (
                <img src={image.url} alt={`Foto Gym ${template}: ${title}`} className="max-h-[62%] max-w-[88%] object-contain" />
              ) : (
                <div className="mb-4 h-24 w-3/4 animate-pulse rounded-2xl bg-white/10" />
              )}
            </div>
            <div className="grid w-full grid-cols-3 gap-1.5" role="radiogroup" aria-label="Plantilla">
              {PHOTO_GYM_TEMPLATES.map((tp) => (
                <button
                  key={tp.value}
                  type="button"
                  role="radio"
                  aria-checked={template === tp.value}
                  onClick={() => setTemplate(tp.value)}
                  className={cn('h-10 rounded-full px-1 text-caption font-semibold transition-colors', template === tp.value ? 'bg-accent text-accent-text' : 'border border-border bg-surface/70 text-text-2')}
                >
                  {tp.label}
                </button>
              ))}
            </div>
            <div className="flex w-full items-center justify-center gap-2" role="radiogroup" aria-label="Tu foto">
              {(
                [
                  ['light', 'Foto oscura', 'bg-[radial-gradient(circle_at_30%_30%,#6a6762,#141414)]'],
                  ['dark', 'Foto clara', 'bg-[radial-gradient(circle_at_30%_30%,#ffffff,#cfc8bd)]'],
                ] as const
              ).map(([value, label, swatch]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={ink === value}
                  onClick={() => setInk(value)}
                  className={cn('flex h-10 items-center gap-2 rounded-full border pr-4 pl-1.5 text-caption font-semibold transition-colors', ink === value ? 'border-accent text-text' : 'border-border text-text-2')}
                >
                  <span className={cn('size-7 rounded-full ring-1 ring-border', swatch)} aria-hidden />
                  {label}
                </button>
              ))}
            </div>
            <p className="text-center text-caption text-text-3">PNG transparente en alta resolución: ponlo encima de tu foto como sticker en Instagram.</p>
          </>
        )}
      </div>
    </Sheet>
  );
}

/**
 * Elegir el formato: dos tarjetas con su miniatura (la historia vertical o el sticker sobre una
 * foto), su descripción y un borde lima con brillo en la elegida.
 */
function ModePicker({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const options: { value: Mode; title: string; hint: string }[] = [
    { value: 'story', title: 'Historia', hint: 'Tarjeta completa 9:16' },
    { value: 'photo', title: 'Foto Gym', hint: 'Sticker para tu foto' },
  ];
  return (
    <div className="grid w-full grid-cols-2 gap-2.5" role="radiogroup" aria-label="Tipo de imagen">
      {options.map((o) => {
        const on = mode === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex items-center gap-3 rounded-[20px] border p-2.5 text-left transition-[border-color,box-shadow,background-color] active:scale-[0.98]',
              on ? 'border-accent bg-accent-soft/60 shadow-[0_0_0_3px_var(--accent-glow)]' : 'border-border bg-surface/70',
            )}
          >
            <ModeThumb mode={o.value} />
            <span className="min-w-0 pr-5">
              <span className="block font-bold text-text">{o.title}</span>
              <span className="block text-micro leading-tight text-text-2">{o.hint}</span>
            </span>
            {on ? (
              <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-accent text-accent-text">
                <Check className="size-3" strokeWidth={3} aria-hidden />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Miniatura de cada formato: una historia con su contenido o una foto con el sticker encima. */
function ModeThumb({ mode }: { mode: Mode }) {
  if (mode === 'story') {
    return (
      <span className="flex h-14 w-8 shrink-0 flex-col items-center gap-1 rounded-[7px] bg-[#080A09] px-1 pt-1.5 ring-1 ring-white/10" aria-hidden>
        <span className="h-0.5 w-3 rounded-full bg-[var(--accent-fill)]" />
        <span className="h-1 w-5 rounded-full bg-white/80" />
        <span className="mt-0.5 h-4 w-4 rounded-full border-2 border-[var(--accent-fill)]" />
        <span className="mt-auto mb-1.5 flex gap-0.5">
          <span className="h-1 w-1.5 rounded-full bg-white/70" />
          <span className="h-1 w-1.5 rounded-full bg-white/70" />
          <span className="h-1 w-1.5 rounded-full bg-white/70" />
        </span>
      </span>
    );
  }
  return (
    <span className="relative flex h-14 w-11 shrink-0 items-end overflow-hidden rounded-[7px] bg-[radial-gradient(120%_90%_at_30%_20%,#6a6762,#1a1a1a)] p-1" aria-hidden>
      <span className="absolute top-2 left-1/2 h-5 w-4 -translate-x-1/2 rounded-t-full bg-white/15" />
      <span className="relative w-full space-y-0.5">
        <span className="block h-0.5 w-4 rounded-full bg-[var(--accent-fill)]" />
        <span className="flex gap-0.5">
          <span className="h-1.5 w-2.5 rounded-sm bg-white" />
          <span className="h-1.5 w-2 rounded-sm bg-white" />
          <span className="h-1.5 w-2 rounded-sm bg-white" />
        </span>
      </span>
    </span>
  );
}
