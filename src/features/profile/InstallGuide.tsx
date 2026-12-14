import { Download } from 'lucide-react';
import { canPromptInstall, isIos, isStandalone, promptInstall } from '@/lib/install';
import { APP_ICON_FILES } from '@/lib/appIcon';
import { Button, Sheet } from '@/ui';
import { AppIconPicker } from './components/AppIconPicker';
import { IosInstallDemo } from './components/IosInstallDemo';
import { usePreferences } from './hooks/usePreferences';

/**
 * Descargar ATHÉRA: en iPhone, un mini vídeo con el paso a paso de Safari; en Android y
 * escritorio, el aviso de instalación del navegador si lo ofrece. Antes, eliges el icono.
 */
export function InstallGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefs = usePreferences();
  const icon = APP_ICON_FILES[prefs?.appIcon ?? 'dark'].preview;
  const installed = open && isStandalone();
  const ios = open && isIos();
  const canPrompt = open && canPromptInstall();
  return (
    <Sheet open={open} onClose={onClose} title="Descarga ATHÉRA">
      <div className="space-y-4 text-body text-text-2">
        {installed ? (
          <p>Ya estás usando ATHÉRA como aplicación instalada.</p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-4 rounded-[20px] border border-border bg-surface/70 px-4 py-2.5">
              <span className="font-semibold text-text">Elige tu icono</span>
              <AppIconPicker size="sm" />
            </div>
            {ios ? (
              <IosInstallDemo icon={icon} />
            ) : canPrompt ? (
              <Button
                block
                size="lg"
                icon={<Download className="size-4" />}
                onClick={async () => {
                  if (await promptInstall()) onClose();
                }}
              >
                Instalar ATHÉRA
              </Button>
            ) : (
              <p>Abre el menú del navegador y busca «Instalar aplicación» o «Añadir a pantalla de inicio». Si no aparece, tu navegador no permite instalar aplicaciones web.</p>
            )}
          </>
        )}
        {ios ? null : <p className="text-caption text-text-3">A pantalla completa y sin conexión. Tus datos se quedan en este dispositivo.</p>}
      </div>
    </Sheet>
  );
}
