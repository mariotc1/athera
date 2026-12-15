import { useState } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import { GripVertical } from 'lucide-react';
import type { WorkoutExercise } from '@/domain/types';
import { haptic } from '@/lib/haptics';
import { workoutService } from '@/services/workoutService';
import { Button, Sheet } from '@/ui';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';

function Item({ we }: { we: WorkoutExercise }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={we}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => haptic('light')}
      className="flex items-center gap-3 rounded-[18px] border border-border bg-surface px-3 py-2.5"
      whileDrag={{ scale: 1.03, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.5)' }}
    >
      <ExerciseVisual exercise={we.snapshot} />
      <span className="min-w-0 flex-1 line-clamp-2 leading-snug font-semibold text-text">{we.snapshot.nameEs}</span>
      {/* Asa grande para el pulgar: se arrastra desde aquí sin interferir con el scroll */}
      <span
        onPointerDown={(e) => controls.start(e)}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-text-3 active:bg-surface-2 active:text-accent"
        aria-label={`Arrastrar ${we.snapshot.nameEs}`}
        role="button"
      >
        <GripVertical className="size-5" />
      </span>
    </Reorder.Item>
  );
}

/** Ordenar los ejercicios del entreno arrastrándolos con el dedo, todos a la vez; se guarda al terminar. */
export function ReorderSheet({ open, onClose, exercises }: { open: boolean; onClose: () => void; exercises: WorkoutExercise[] }) {
  return (
    <Sheet open={open} onClose={onClose} title="Ordenar ejercicios" description="Arrastra desde ⋮⋮ para cambiar el orden.">
      {open ? <List exercises={exercises} onDone={onClose} /> : null}
    </Sheet>
  );
}

function List({ exercises, onDone }: { exercises: WorkoutExercise[]; onDone: () => void }) {
  const [items, setItems] = useState(exercises);
  return (
    <div className="space-y-4">
      <Reorder.Group axis="y" values={items} onReorder={setItems} className="space-y-2">
        {items.map((we) => (
          <Item key={we.id} we={we} />
        ))}
      </Reorder.Group>
      <Button
        block
        size="lg"
        onClick={async () => {
          if (items.length) await workoutService.reorderExercises(items[0]!.workoutId, items.map((e) => e.id));
          onDone();
        }}
      >
        Listo
      </Button>
    </div>
  );
}
