import type { Metadata } from "next";
import TripMapClient from "./map-client";

/**
 * `/user/trips/:tripId/map` — the fullscreen live map.
 *
 * Stays a Client Component: it owns a map instance, a resize observer and a
 * location subscription.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function TripMapPage() {
  return <TripMapClient />;
}
