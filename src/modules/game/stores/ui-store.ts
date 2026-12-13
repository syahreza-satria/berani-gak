import { create } from "zustand";

/**
 * Transient screen state only. Anything that must survive a refresh lives in
 * IndexedDB, never here.
 */
interface UiState {
  busy: boolean;
  spinning: boolean;
  setBusy: (busy: boolean) => void;
  setSpinning: (spinning: boolean) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  busy: false,
  spinning: false,
  setBusy: (busy) => set({ busy }),
  setSpinning: (spinning) => set({ spinning }),
}));
