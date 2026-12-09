import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Exercise, TrainingGroup } from '@/domain/types';
import { Button, Sheet } from '@/ui';
import { LibraryBrowser } from './LibraryBrowser';
import { ExerciseFormSheet } from './ExerciseFormSheet';

/**
 * Selector de ejercicios reutilizado por el planificador y el entreno activo.
 * Permite seleccionar varios y crear uno propio sin salir del flujo.
 */
export function ExercisePicker({
  open,
  onClose,
  onConfirm,
  title = 'Añadir ejercicios',
  initialGroup,
  single = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (exercises: Exercise[]) => void;
  title?: string;
  initialGroup?: TrainingGroup | null;
  single?: boolean;
}) {
  const [selected, setSelected] = useState<Exercise[]>([]);
  const [creating, setCreating] = useState(false);

  const close = () => {
    setSelected([]);
    onClose();
  };

  const toggle = (e: Exercise) => {
    if (single) {
      onConfirm([e]);
      setSelected([]);
      return;
    }
    setSelected((s) => (s.some((x) => x.id === e.id) ? s.filter((x) => x.id !== e.id) : [...s, e]));
  };

  return (
    <>
      <Sheet
        open={open}
        onClose={close}
        title={title}
        full
        size="lg"
        footer={
          single ? (
            <Button variant="secondary" block icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
              Crear ejercicio propio
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => setCreating(true)} aria-label="Crear ejercicio propio">
                Nuevo
              </Button>
              <Button
                className="min-w-0 flex-1"
                disabled={selected.length === 0}
                onClick={() => {
                  onConfirm(selected);
                  setSelected([]);
                }}
              >
                {selected.length === 0 ? 'Selecciona ejercicios' : selected.length === 1 ? 'Añadir 1 ejercicio' : `Añadir ${selected.length} ejercicios`}
              </Button>
            </div>
          )
        }
      >
        <LibraryBrowser selectedIds={selected.map((e) => e.id)} onToggle={toggle} initialGroup={initialGroup} stickyTop="-top-px" stickyBg="bg-bg-elevated/95" />
      </Sheet>
      <ExerciseFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(e) => {
          setCreating(false);
          toggle(e);
        }}
      />
    </>
  );
}
