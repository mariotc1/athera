import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BellRing } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { APP_STATE_KEYS, appStateRepository } from '@/db/repositories';
import { isIos, isStandalone } from '@/lib/install';
import { notificationsSupported, requestNotificationPermission } from '@/lib/notify';
import { toast } from '@/stores/uiStore';
import { Button } from '@/ui';
import { useUpdatePreferences } from '@/features/profile/hooks/usePreferences';
import { useRestTimer } from '../hooks/useRestTimer';

/** Si tiene sentido preguntar: el navegador los admite (en iPhone, solo instalada) y aún no se ha decidido. */
const canAsk = () => notificationsSupported() && Notification.permission === 'default' && (isStandalone() || !isIos());

/**
 * Pregunta por los avisos en el momento en que se entienden: el primer descanso de un entreno de
 * verdad. Se pregunta una sola vez; la respuesta queda en Ajustes.
 */
export function NotifyPrompt() {
  const { running } = useRestTimer();
  const asked = useLiveQuery(async () => (await appStateRepository.get<boolean>(APP_STATE_KEYS.notifyAsked)) ?? false, []);
  const update = useUpdatePreferences();
  const [hidden, setHidden] = useState(false);
  const show = running && asked === false && !hidden && canAsk();

  const close = async () => {
    setHidden(true);
    await appStateRepository.set(APP_STATE_KEYS.notifyAsked, true);
  };

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          className="pointer-events-auto mb-2 flex items-center gap-3 rounded-[22px] border border-accent/35 bg-bg-elevated/95 p-3 shadow-raised backdrop-blur-xl"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <BellRing className="size-5" aria-hidden />
          </span>
          <p className="min-w-0 flex-1 text-caption text-text">
            <span className="block font-semibold">¿Te aviso cuando acabe?</span>
            <span className="block text-text-2">Así puedes mirar el móvil tranquilo.</span>
          </p>
          <Button size="sm" variant="ghost" onClick={() => void close()}>
            No
          </Button>
          <Button
            size="sm"
            onClick={async () => {
              const r = await requestNotificationPermission();
              if (r === 'granted') {
                await update({ notificationsEnabled: true });
                toast.success('Te avisaré al acabar cada descanso');
              }
              await close();
            }}
          >
            Sí
          </Button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
