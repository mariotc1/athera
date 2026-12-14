import { create } from 'zustand';

/**
 * Hay una versión nueva lista: la registra `PwaController` y la usa el botón de actualizar del
 * perfil, que sigue ahí aunque se cierre el aviso con «Luego».
 */
interface UpdateState {
  apply: (() => void) | null;
  setApply: (apply: (() => void) | null) => void;
}

export const useUpdateStore = create<UpdateState>((set) => ({
  apply: null,
  setApply: (apply) => set({ apply }),
}));
