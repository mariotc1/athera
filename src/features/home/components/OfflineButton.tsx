import { useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { IconButton, Sheet } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

/**
 * Sin conexión, en el inicio aparece un wifi tachado; al tocarlo, Atlas lo explica en dos líneas.
 * Nada más: la app funciona igual sin conexión, así que no hace falta un aviso fijo.
 */
export function OfflineButton() {
  const online = useOnlineStatus();
  const [open, setOpen] = useState(false);
  if (online && !open) return null;
  return (
    <>
      {!online ? (
        <IconButton label="Sin conexión" onClick={() => setOpen(true)} className="mt-1 shrink-0 text-text-3">
          <WifiOff className="size-5" />
        </IconButton>
      ) : null}
      <Sheet open={open} onClose={() => setOpen(false)}>
        <div className="flex flex-col items-center pb-2 text-center">
          <Mascot mood="happy" className="size-16" float={false} />
          <h2 className="mt-3 text-title font-bold text-text">{online ? 'Ya tienes conexión' : 'Estás sin conexión'}</h2>
          <p className="mt-2 max-w-xs text-body text-text-2">
            No pasa nada: puedes entrenar y apuntar igual. Todo se guarda en tu móvil y {MASCOT_NAME} sigue contigo.
          </p>
        </div>
      </Sheet>
    </>
  );
}
