// Visual feedback only: never intercept navigation or change router/history state.
let pending = false;
let origin = "";
let timer;
const listeners = new Set();
const routeKey = (url) => url.pathname + url.search;
const publish = () => listeners.forEach((listener) => listener());

export function finishNavigation(route) {
  if (!pending || (route !== undefined && route === origin)) return;
  clearTimeout(timer);
  pending = false;
  publish();
}

export function beginNavigation(href) {
  if (typeof window === "undefined") return;
  let target;
  try { target = new URL(href, window.location.href); } catch { return; }
  if (target.origin !== window.location.origin) return;
  const current = routeKey(window.location);
  // Anchor links and repeated clicks on the current page do not load a page.
  if (routeKey(target) === current) return;
  origin = current;
  clearTimeout(timer);
  pending = true;
  // Aborted transitions and errors must never leave permanent loading feedback.
  timer = setTimeout(() => finishNavigation(), 30000);
  publish();
}

export const subscribeNavigation = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getNavigationSnapshot = () => pending;
export const getServerNavigationSnapshot = () => false;
