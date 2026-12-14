import type { ReactNode } from 'react';
import { CircleCheck, Compass, Copy, Download, EllipsisVertical, Menu, MonitorSmartphone, Share, Share2, SquarePlus } from 'lucide-react';
import { promptInstall, PUBLIC_URL, useInstallPrompt, type InstallContext } from '@/lib/install';
import { toast } from '@/stores/uiStore';
import { Button } from '@/ui';
import { IosInstallDemo } from './IosInstallDemo';

const HOST = PUBLIC_URL.replace(/^https?:\/\//, '');

async function copyLink() {
  try {
    await navigator.clipboard.writeText(PUBLIC_URL);
    toast.success('Enlace copiado');
  } catch {
    toast.info(HOST);
  }
}

function Steps({ items }: { items: { icon: ReactNode; text: ReactNode }[] }) {
  return (
    <ol className="w-full space-y-2.5">
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-3 rounded-[18px] border border-border bg-surface/70 px-3.5 py-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-micro font-bold text-accent-text tabular">{i + 1}</span>
          <span className="min-w-0 flex-1 text-body text-text">{it.text}</span>
          <span className="shrink-0 text-text-2">{it.icon}</span>
        </li>
      ))}
    </ol>
  );
}

const ADD = { icon: <SquarePlus className="size-5" />, text: <>Elige «Añadir a pantalla de inicio»</> };
const CONFIRM = { icon: <CircleCheck className="size-5" />, text: <>Pulsa «Añadir» y ábrela desde el icono</> };

/** Primer paso según el navegador de iPhone que no es Safari (iOS 16.4+ permite instalar desde ellos). */
const IOS_SHARE: Record<'Chrome' | 'Edge' | 'Firefox' | 'otro', ReactNode> = {
  Chrome: <>Toca Compartir, arriba en la barra de dirección</>,
  Edge: <>Toca ··· abajo y luego Compartir</>,
  Firefox: <>Toca el menú ☰ y luego Compartir</>,
  otro: <>Busca el botón Compartir del navegador</>,
};

/** Cómo llegar a «Instalar» desde el menú de cada navegador de Android. */
const ANDROID_MENU: Record<string, { icon: ReactNode; steps: ReactNode[] }> = {
  Chrome: { icon: <EllipsisVertical className="size-5" />, steps: [<>Toca el menú ⋮, arriba a la derecha</>, <>Elige «Instalar aplicación»</>] },
  Edge: { icon: <Menu className="size-5" />, steps: [<>Toca el menú ··· de abajo</>, <>Elige «Añadir al teléfono»</>] },
  Opera: { icon: <EllipsisVertical className="size-5" />, steps: [<>Toca el menú ⋮</>, <>Elige «Añadir a» › «Pantalla de inicio»</>] },
  'Samsung Internet': { icon: <Menu className="size-5" />, steps: [<>Toca el menú ≡ de abajo</>, <>Elige «Añadir página a» › «Pantalla de inicio»</>] },
  Firefox: { icon: <EllipsisVertical className="size-5" />, steps: [<>Toca el menú ⋮</>, <>Elige «Instalar» o «Añadir a pantalla de inicio»</>] },
  otro: { icon: <EllipsisVertical className="size-5" />, steps: [<>Abre el menú del navegador</>, <>Busca «Instalar» o «Añadir a pantalla de inicio»</>] },
};

/**
 * Cómo instalar ATHÉRA donde se esté abriendo: el vídeo en Safari, los pasos del navegador en
 * otros de iPhone, «ábrela en Safari» dentro de Instagram y similares, el aviso nativo (o el menú)
 * en Android y, en el ordenador, la invitación a abrirla en el móvil. Nunca un vídeo de Safari
 * fuera de Safari.
 */
export function InstallOptions({ context, icon, onInstalled }: { context: InstallContext; icon: string; onInstalled?: () => void }) {
  const { canPrompt, justInstalled } = useInstallPrompt();

  if (justInstalled) {
    return (
      <div className="flex flex-col items-center py-6 text-center">
        <CircleCheck className="size-14 text-success" aria-hidden />
        <p className="mt-3 text-headline font-bold text-text">¡Instalada!</p>
        <p className="mt-1 max-w-xs text-body text-text-2">Ya la tienes en tu pantalla de inicio. Ábrela desde el icono para entrenar a pantalla completa.</p>
      </div>
    );
  }

  const nativeButton = canPrompt ? (
    <Button
      size="lg"
      block
      icon={<Download className="size-5" />}
      onClick={async () => {
        if (await promptInstall().catch(() => false)) onInstalled?.();
      }}
    >
      Instalar ATHÉRA
    </Button>
  ) : null;

  switch (context.kind) {
    case 'standalone':
      return <p className="text-body text-text-2">Ya estás usando ATHÉRA como aplicación instalada.</p>;
    case 'ios-safari':
      return <IosInstallDemo icon={icon} />;
    case 'ios-browser':
      return (
        <div className="w-full space-y-3">
          <Steps items={[{ icon: <Share className="size-5" />, text: IOS_SHARE[context.browser] }, ADD, CONFIRM]} />
          <p className="px-1 text-caption text-text-3">
            ¿No te aparece? Ábrela en Safari: <button type="button" onClick={() => void copyLink()} className="font-semibold text-accent">copia el enlace</button> y pégalo allí.
          </p>
        </div>
      );
    case 'ios-inapp':
      return (
        <div className="w-full space-y-3">
          <p className="text-body text-text-2">
            Estás dentro de <span className="font-semibold text-text">{context.app}</span>: desde aquí no se puede instalar. Ábrela en Safari y añádela en un momento.
          </p>
          <Steps items={[{ icon: <EllipsisVertical className="size-5" />, text: <>Toca ··· (arriba a la derecha)</> }, { icon: <Compass className="size-5" />, text: <>Elige «Abrir en el navegador»</> }]} />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" icon={<Compass className="size-4" />} onClick={() => window.location.assign(`x-safari-${PUBLIC_URL}`)}>
              Abrir en Safari
            </Button>
            <Button variant="secondary" icon={<Copy className="size-4" />} onClick={() => void copyLink()}>
              Copiar enlace
            </Button>
          </div>
        </div>
      );
    case 'android': {
      if (nativeButton) {
        return (
          <div className="flex w-full flex-col items-center text-center">
            <img src={icon} alt="" className="size-24 rounded-[22%] shadow-raised" />
            <p className="mt-4 text-headline font-bold text-text">ATHÉRA en tu pantalla de inicio</p>
            <p className="mt-1 mb-5 max-w-xs text-body text-text-2">Un toque y la tienes: pantalla completa, sin conexión y con avisos del descanso.</p>
            {nativeButton}
          </div>
        );
      }
      const menu = ANDROID_MENU[context.browser] ?? ANDROID_MENU.otro!;
      return <Steps items={[...menu.steps.map((text, i) => ({ icon: i === 0 ? menu.icon : <Download className="size-5" />, text })), CONFIRM]} />;
    }
    case 'desktop':
      return (
        <div className="w-full space-y-4">
          <div className="flex items-start gap-3">
            <MonitorSmartphone className="mt-0.5 size-6 shrink-0 text-accent" aria-hidden />
            <p className="text-body text-text-2">ATHÉRA está pensada para llevarla al gimnasio. Ábrela en tu móvil e instálala allí: tus datos se guardan en cada dispositivo por separado.</p>
          </div>
          <div className="rounded-[20px] border border-border bg-surface/70 p-4 text-center">
            <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Abre en tu móvil</p>
            <p className="mt-1.5 text-[1.375rem] font-bold tracking-[-0.02em] text-text">{HOST}</p>
            <div className="mt-3 flex justify-center gap-2">
              <Button size="sm" variant="secondary" icon={<Copy className="size-4" />} onClick={() => void copyLink()}>
                Copiar enlace
              </Button>
              {typeof navigator.share === 'function' ? (
                <Button size="sm" variant="secondary" icon={<Share2 className="size-4" />} onClick={() => void navigator.share({ title: 'ATHÉRA', url: PUBLIC_URL }).catch(() => undefined)}>
                  Enviar al móvil
                </Button>
              ) : null}
            </div>
          </div>
          {canPrompt ? (
            <Button block variant="ghost" icon={<Download className="size-4" />} onClick={() => void promptInstall()}>
              Instalar también en este ordenador
            </Button>
          ) : context.browser === 'Safari' ? (
            <p className="text-center text-caption text-text-3">En este Mac también puedes: Archivo › Añadir al Dock.</p>
          ) : null}
        </div>
      );
  }
}
