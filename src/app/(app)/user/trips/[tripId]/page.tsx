import type { Metadata } from "next";
import TripDetailClient from "./trip-detail-client";

/**
 * `/user/trips/:tripId` — the trip cockpit: chat, live map, convoy, expenses,
 * members, SOS, regroup, polls and checklist.
 *
 * The heaviest screen in the app, and the reason the `/app` shell had to become a
 * real persistent layout. It deliberately stays a Client Component loaded with
 * `ssr: false`: it opens sockets, subscribes to location and touches `window`,
 * none of which belong in a server render.
 *
 * Sibling static segments (`new`, `edit`) take precedence over this dynamic one.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function TripDetailPage() {
  return <TripDetailClient />;
}
