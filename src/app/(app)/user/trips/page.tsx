import type { Metadata } from "next";
import TripsGate from "./trips-gate";

/**
 * `/user/trips` — the first authenticated screen converted to a real App Router
 * route (plan §5/§10: convert authenticated surfaces only where Next adds value;
 * here the value is retiring the SPA, not SEO).
 *
 * `AppLayout` reads `matchPath("/user/trips/:tripId")` to decide between the
 * trips sidebar and the per-trip feature sidebar. That keeps working because the
 * group layout mounts the same `BrowserRouter` the SPA used, and `useLocation`
 * tracks the real URL.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function TripsPage() {
  return <TripsGate />;
}
