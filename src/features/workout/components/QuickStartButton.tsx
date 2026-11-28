import { useState } from 'react';
import { Play } from 'lucide-react';
import { Button } from '@/ui';
import { useInProgressWorkout } from '../hooks/useWorkout';
import { StartWorkoutSheet } from './StartWorkoutSheet';

/** Botón de la barra lateral de escritorio para empezar a entrenar. */
export function QuickStartButton() {
  const [open, setOpen] = useState(false);
  const inProgress = useInProgressWorkout();
  if (inProgress) return null;
  return (
    <>
      <Button block icon={<Play className="size-4 fill-current" />} onClick={() => setOpen(true)}>
        Entrenar
      </Button>
      <StartWorkoutSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
