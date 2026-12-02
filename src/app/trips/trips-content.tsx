"use client";

import AppProviders from "@/components/providers/AppProviders";
import PublicTripsExplore from "@/screens/public/PublicTripsExplore";

/**
 * Interactive /trips content, loaded in the browser only (see the gate).
 *
 * `withSEO={false}` hands head ownership to the server route: `SEOHead` writes
 * through react-helmet-async *after* hydration, which would overwrite the tags
 * `buildDirectoryMetadata` already put in the initial HTML.
 *
 * `hardNavigateFrom` makes the screen's react-router `<Link>`s correct — there is
 * no `<Routes>` mounted here, so a `Link` would only rewrite the address bar and
 * leave the old page on screen.
 */
import { MarketplaceTrip } from "@/types/marketplace";

export default function TripsContent({ initialTrips }: { initialTrips?: MarketplaceTrip[] }) {
  return (
    <AppProviders hardNavigateFrom="/trips">
      <PublicTripsExplore withSEO={false} initialTrips={initialTrips} />
    </AppProviders>
  );
}
