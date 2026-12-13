/**
 * Service worker source. `scripts/build-sw.mjs` bundles it after `next build`
 * and injects the list of every exported file as `self.__SW_MANIFEST`.
 * It only manages Cache Storage; IndexedDB is never touched, so game data
 * survives every update.
 */
import { Serwist, type PrecacheEntry } from "serwist";

declare const self: ServiceWorkerGlobalScope & { __SW_MANIFEST: (PrecacheEntry | string)[] };

/** Bump the suffix only if the cache layout itself changes. */
const CACHE_NAME = "truth-or-dare-precache-v1";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    cacheName: CACHE_NAME,
    cleanupOutdatedCaches: true,
    // `/summary/?id=…` and Next's `?_rsc=…` requests map to the same static file.
    ignoreURLParametersMatching: [/.*/],
  },
  // A new version waits for the host to accept it.
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: false,
});

async function cacheStatus() {
  const cache = await caches.open(CACHE_NAME);
  const keys = [...serwist.getUrlsToPrecacheKeys().values()];
  const hits = await Promise.all(keys.map((key) => cache.match(key)));
  return { type: "CACHE_STATUS", total: keys.length, ready: keys.length > 0 && hits.every(Boolean) };
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "GET_CACHE_STATUS") {
    const port = event.ports[0];
    event.waitUntil(cacheStatus().then((status) => port?.postMessage(status)));
  }
});

/**
 * In a static export, Next's router sends `HEAD /page/` before fetching that
 * page's data. Cache Storage only holds GET responses, so answer from the
 * precached page to keep client-side navigation working offline.
 */
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "HEAD" || url.origin !== self.location.origin) return;

  const path = url.pathname.endsWith("/") ? `${url.pathname}index.html` : url.pathname;
  event.respondWith(
    serwist
      .matchPrecache(path)
      .then((cached) => (cached ? new Response(null, { headers: cached.headers }) : fetch(request))),
  );
});

// Also handles the `SKIP_WAITING` message sent when the host accepts an update.
serwist.addEventListeners();
