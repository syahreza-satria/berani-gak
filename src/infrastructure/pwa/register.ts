import { usePwaStore } from "./pwa-store";

export interface CacheStatus {
  type: "CACHE_STATUS";
  ready: boolean;
  total: number;
}

function askWorker(worker: ServiceWorker): Promise<CacheStatus> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => reject(new Error("Service worker did not answer.")), 10_000);
    channel.port1.onmessage = (event: MessageEvent<CacheStatus>) => {
      clearTimeout(timer);
      resolve(event.data);
    };
    worker.postMessage({ type: "GET_CACHE_STATUS" }, [channel.port2]);
  });
}

async function refreshOfflineStatus() {
  const { active } = await navigator.serviceWorker.ready;
  if (!active) return;
  try {
    const status = await askWorker(active);
    usePwaStore.getState().set({
      offlineStatus: status.ready ? "ready" : "preparing",
      cachedFiles: status.total,
    });
  } catch {
    usePwaStore.getState().set({ offlineStatus: "preparing" });
  }
}

/**
 * Registers the worker and tracks updates. A new version waits until the host
 * accepts it, so a release can never reload the page in the middle of a turn.
 */
export async function registerServiceWorker(): Promise<void> {
  const { set } = usePwaStore.getState();
  // `next dev` has no precache manifest, so the worker only exists in builds.
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
    set({ offlineStatus: "unavailable" });
    return;
  }

  const hadController = navigator.serviceWorker.controller !== null;
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController && !reloading) {
      reloading = true;
      window.location.reload();
    } else {
      void refreshOfflineStatus();
    }
  });

  try {
    const registration = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
    const offerUpdate = (worker: ServiceWorker | null) => {
      if (worker && navigator.serviceWorker.controller) set({ updateWaiting: worker });
    };

    offerUpdate(registration.waiting);
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed") offerUpdate(worker);
        if (worker.state === "redundant" && !navigator.serviceWorker.controller) {
          set({ offlineStatus: "unavailable" });
        }
      });
    });
    await refreshOfflineStatus();
  } catch {
    // Offline reloads end up here; an already installed worker keeps serving.
    if (navigator.serviceWorker.controller) await refreshOfflineStatus();
    else set({ offlineStatus: "unavailable" });
  }
}

export function applyUpdate(worker: ServiceWorker) {
  worker.postMessage({ type: "SKIP_WAITING" });
}
