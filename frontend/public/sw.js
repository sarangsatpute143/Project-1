/**
 * MarketHub PWA Service Worker
 *
 * Precaches the app shell and Vite build assets (when precache-manifest.json exists),
 * caches hashed /assets/ bundles cache-first, uses stale-while-revalidate for
 * static resources, and bypasses /api/ routes so orders, inventory, and auth stay live.
 */

const CACHE_NAME = "markethub-shell-v4";
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
];

async function precacheShellAndBundleAssets(cache) {
  await cache.addAll(SHELL_ASSETS);
  try {
    const res = await fetch("/precache-manifest.json", { cache: "no-store" });
    if (res.ok) {
      const assets = await res.json();
      if (Array.isArray(assets) && assets.length > 0) {
        await Promise.allSettled(
          assets.map((assetUrl) => cache.add(assetUrl)),
        );
      }
    }
  } catch {
    // Dev server or offline install without manifest: core shell assets remain cached
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => precacheShellAndBundleAssets(cache)),
  );
  self.skipWaiting();
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Network-first for HTML page navigations, falling back to cached shell offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
          }
          return response;
        })
        .catch(async () => {
          return (
            (await caches.match(request)) ||
            (await caches.match("/index.html")) ||
            (await caches.match("/")) ||
            new Response(
              "<!doctype html><html><body><main style='font-family:system-ui;padding:2rem;text-align:center'><h1>You are offline</h1><p>Reconnect to the internet and reload MarketHub.</p></main></body></html>",
              {
                status: 503,
                headers: { "Content-Type": "text/html; charset=utf-8" },
              },
            )
          );
        }),
    );
    return;
  }

  // Cache-first for immutable content-hashed Vite bundle assets
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
    return;
  }

  // Stale-while-revalidate for remaining static assets
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    }),
  );
});
