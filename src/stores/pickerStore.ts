import { create } from 'zustand';
import type { Exercise, TrainingGroup } from '@/domain/types';

export type PickerCollection = TrainingGroup | 'custom';

/**
 * El buscador de ejercicios del entreno, guardado fuera de la pantalla: si vas a la ficha
 * completa de un ejercicio y vuelves, sigue abierto, en el mismo grupo y con lo que habías marcado.
 */
interface PickerState {
  open: boolean;
  selected: Exercise[];
  collection: PickerCollection | null;
  openWith: (collection?: PickerCollection | null) => void;
  setSelected: (selected: Exercise[]) => void;
  setCollection: (collection: PickerCollection | null) => void;
  reset: () => void;
}

export const usePickerStore = create<PickerState>((set) => ({
  open: false,
  selected: [],
  collection: null,
  openWith: (collection = null) => set({ open: true, selected: [], collection }),
  setSelected: (selected) => set({ selected }),
  setCollection: (collection) => set({ collection }),
  reset: () => set({ open: false, selected: [], collection: null }),
}));
