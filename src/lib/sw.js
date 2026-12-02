// Registers the service worker (PWA install + offline support)
export function registerSW() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  // In development or local IP access, unregister existing service worker and clear stale caches
  if ((process.env.NODE_ENV !== 'production') || window.location.hostname !== "www.mygrouptrip.in") {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const reg of regs) {
        reg.unregister();
      }
    }).catch(() => {});
    if ("caches" in window) {
      caches.keys().then((keys) => {
        for (const k of keys) caches.delete(k);
      }).catch(() => {});
    }
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/service-worker.js")
      .then(() => {})
      .catch(() => {});
  });
}
