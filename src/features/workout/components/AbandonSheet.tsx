import { Sheet, Button } from '@/ui';
import { MascotBubble } from '@/ui/Mascot';

/**
 * Salir sin terminar, con Atlas explicando qué pasa según lo que llevas: si no hay series no se
 * pierde nada; si las hay, propone guardar lo hecho (Finalizar) antes que abandonarlas.
 */
export function AbandonSheet({
  open,
  onClose,
  doneSets,
  exercises,
  onSaveInstead,
  onAbandon,
}: {
  open: boolean;
  onClose: () => void;
  doneSets: number;
  exercises: number;
  onSaveInstead: () => void;
  onAbandon: () => void;
}) {
  const nothing = doneSets === 0;
  return (
    <Sheet open={open} onClose={onClose} title={nothing ? '¿Salir del entreno?' : '¿Abandonar el entreno?'}>
      <div className="space-y-5">
        <MascotBubble mood={nothing ? 'happy' : 'thinking'}>
          {nothing
            ? 'Aún no has apuntado ninguna serie, así que no se pierde nada. Puedes empezar otro cuando quieras.'
            : `Llevas ${doneSets} ${doneSets === 1 ? 'serie' : 'series'} en ${exercises} ${exercises === 1 ? 'ejercicio' : 'ejercicios'}. Si abandonas, no contarán en tu progreso. Mejor guárdalo con lo que llevas.`}
        </MascotBubble>
        <div className="flex flex-col gap-2">
          {nothing ? (
            <>
              <Button size="lg" block variant="danger" onClick={onAbandon}>
                Salir sin guardar
              </Button>
              <Button block variant="ghost" onClick={onClose}>
                Seguir entrenando
              </Button>
            </>
          ) : (
            <>
              {/* Juntas las dos decisiones (en paralelo se cortaría el texto); seguir, la salida neutra, abajo. */}
              <Button size="lg" block onClick={onSaveInstead}>
                Guardar lo que llevo
              </Button>
              <Button block variant="danger" onClick={onAbandon}>
                Abandonar igualmente
              </Button>
              <Button block variant="ghost" onClick={onClose}>
                Seguir entrenando
              </Button>
            </>
          )}
        </div>
      </div>
    </Sheet>
  );
}
