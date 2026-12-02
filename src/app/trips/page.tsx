import type { Metadata } from "next";
import { buildDirectoryMetadata, DirectoryJsonLd, type DirectoryPage } from "@/app/directory-head";
import TripsGate from "./trips-gate";

/**
 * `/trips` — the trips explore directory, converted from the SPA to a real App Router route.
 *
 * Takes precedence over `[...slug]` automatically: App Router matches the static
 * `trips` segment before the catch-all, so the SPA route for this exact path is
 * removed from `App.jsx`.
 *
 * `title`/`description` below are the exact strings `PublicTripsExplore` passed to
 * `<SEOHead>` before conversion. They are indexable pages with existing
 * rankings, so this copy is parity data, not something to improve here — the
 * route migration must not change what these URLs say about themselves.
 * `scripts/verify-route-seo.mjs` asserts both against a hand-transcribed oracle.
 *
 * Fully static, no `revalidate`: the list is fetched in the browser by the
 * screen, and every SEO value is a compile-time literal.
 */
const PAGE: DirectoryPage = {
  path: "/trips",
  title:
    "Discover Trips — Group Tours & Departures | MyGroupTrip",
  description:
    "Explore upcoming group trips and tours from verified operators and travel hosts. Filter by destination, trip style, or dates and book your spot on MyGroupTrip.",
  breadcrumb: "Trips",
};

export const metadata: Metadata = buildDirectoryMetadata(PAGE);

import DirectorySemanticContent from "@/components/seo/DirectorySemanticContent";
import { getCachedTourOperatorTrips } from "@/lib/server/cachedData";

export const revalidate = 900; // 15 minutes ISR

export default async function Page() {
  const initialTrips = await getCachedTourOperatorTrips({ throwOnError: false });

  return (
    <>
      <DirectoryJsonLd page={PAGE} />
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <DirectorySemanticContent
        title={PAGE.title}
        headline="Discover Trips — Group Tours & Departures"
        description={PAGE.description}
        breadcrumb={PAGE.breadcrumb}
        path={PAGE.path}
      />
      {/* Interactive client application layer with skeleton fallback */}
      <TripsGate initialTrips={initialTrips} />
    </>
  );
}
