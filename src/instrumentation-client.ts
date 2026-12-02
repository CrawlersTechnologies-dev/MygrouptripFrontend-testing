import { beginNavigation } from "./lib/navigationProgress";

// Next observes actual link, push, replace and back/forward transitions here.
export function onRouterTransitionStart(url: string) {
  beginNavigation(url);
}
