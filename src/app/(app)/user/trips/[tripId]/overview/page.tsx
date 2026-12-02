import type { Metadata } from "next";
import TripOverviewClient from "./overview-client";

/**
 * `/user/trips/:tripId/overview` — the cockpit's overview tab.
 *
 * Renders the shared `TripOverview` screen with `router="next"`, which makes it
 * read its params and navigate through the App Router rather than react-router.
 * The same screen also serves `/community-trips/:slug` and
 * `/:operatorSlug/:tripSlug`, which are native routes now and pass
 * `router="next"` as well; only the `src/App.jsx` instances default to the
 * react-router behaviour. See the comment on the screen.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function TripOverviewPage() {
  return <TripOverviewClient />;
}
