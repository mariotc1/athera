import { create } from 'zustand';
import type { ReactNode } from 'react';
import { createId } from '@/lib/id';

export type ToastTone = 'neutral' | 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
  action?: { label: string; onClick: () => void };
}

export interface ConfirmRequest {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  resolve: (ok: boolean) => void;
}

interface UiState {
  toasts: Toast[];
  confirm: ConfirmRequest | null;
  pushToast: (toast: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
  requestConfirm: (req: Omit<ConfirmRequest, 'resolve'>) => Promise<boolean>;
  resolveConfirm: (ok: boolean) => void;
  /** Destino elegido al terminar el onboarding; lo consume `OnboardingGate`. */
  postOnboardingPath: string | null;
  setPostOnboardingPath: (path: string | null) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  toasts: [],
  confirm: null,
  postOnboardingPath: null,
  setPostOnboardingPath: (path) => set({ postOnboardingPath: path }),
  pushToast: (toast) => {
    const id = createId();
    set((s) => ({ toasts: [...s.toasts.slice(-2), { ...toast, id }] }));
    window.setTimeout(() => get().dismissToast(id), toast.action ? 6000 : 3200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  requestConfirm: (req) =>
    new Promise<boolean>((resolve) => {
      get().confirm?.resolve(false);
      set({ confirm: { ...req, resolve } });
    }),
  resolveConfirm: (ok) => {
    const c = get().confirm;
    c?.resolve(ok);
    set({ confirm: null });
  },
}));

/** Atajos para usar fuera de componentes. */
export const toast = {
  success: (message: string, action?: Toast['action']) => useUiStore.getState().pushToast({ message, tone: 'success', action }),
  error: (message: string) => useUiStore.getState().pushToast({ message, tone: 'error' }),
  info: (message: string, action?: Toast['action']) => useUiStore.getState().pushToast({ message, tone: 'info', action }),
};

export const confirmAction = (req: Omit<ConfirmRequest, 'resolve'>) => useUiStore.getState().requestConfirm(req);
