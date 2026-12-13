import { create } from "zustand";

/** `ready` is only set after the service worker confirms every file is cached. */
export type OfflineStatus = "preparing" | "ready" | "unavailable";

interface PwaState {
  offlineStatus: OfflineStatus;
  cachedFiles: number;
  updateWaiting: ServiceWorker | null;
  set: (state: Partial<Omit<PwaState, "set">>) => void;
}

export const usePwaStore = create<PwaState>()((set) => ({
  offlineStatus: "preparing",
  cachedFiles: 0,
  updateWaiting: null,
  set: (state) => set(state),
}));
