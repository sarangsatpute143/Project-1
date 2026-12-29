interface RegisterServiceWorkerOptions {
  isProd?: boolean;
  nav?: Pick<Navigator, "serviceWorker"> | null;
  win?: Pick<Window, "addEventListener"> | null;
  onUpdateAvailable?: (registration: ServiceWorkerRegistration) => void;
}

/**
 * Registers the PWA service worker in production builds and notifies when an update is waiting.
 */
export function registerServiceWorker({
  isProd = Boolean(import.meta.env?.PROD),
  nav = typeof navigator !== "undefined" ? navigator : null,
  win = typeof window !== "undefined" ? window : null,
  onUpdateAvailable,
}: RegisterServiceWorkerOptions = {}): boolean {
  if (!isProd || !nav?.serviceWorker || !win) {
    return false;
  }

  const register = () => {
    Promise.resolve(nav.serviceWorker.register("/sw.js"))
      .then((registration) => {
        if (!registration) return;

        if (registration.waiting && nav.serviceWorker.controller) {
          onUpdateAvailable?.(registration);
        }

        registration.addEventListener?.("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (
              worker.state === "installed" &&
              nav.serviceWorker.controller
            ) {
              onUpdateAvailable?.(registration);
            }
          });
        });
      })
      .catch(() => {
        // Offline caching is a progressive enhancement; ignore registration failures silently.
      });
  };

  if (typeof win.addEventListener === "function") {
    win.addEventListener("load", register, { once: true });
  } else {
    register();
  }

  return true;
}

/**
 * Instructs a waiting service worker to take over and reloads the page cleanly.
 */
export function applyServiceWorkerUpdate(
  registration?: ServiceWorkerRegistration | null,
): void {
  registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
  if (typeof window !== "undefined") {
    window.location.reload();
  }
}
