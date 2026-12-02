import type { Metadata } from "next";
import { buildDirectoryMetadata, DirectoryJsonLd, type DirectoryPage } from "@/app/directory-head";
import TourOperatorsGate from "./tour-operators-gate";

/**
 * `/tour-operators` — the tour-operator directory, converted from the SPA to a real App Router route.
 *
 * Takes precedence over `[...slug]` automatically: App Router matches the static
 * `tour-operators` segment before the catch-all, so the SPA route for this exact path is
 * removed from `App.jsx`.
 *
 * `title`/`description` below are the exact strings `TourOperatorsDirectory` passed to
 * `<SEOHead>` before conversion. They are indexable pages with existing
 * rankings, so this copy is parity data, not something to improve here — the
 * route migration must not change what these URLs say about themselves.
 * `scripts/verify-route-seo.mjs` asserts both against a hand-transcribed oracle.
 *
 * Fully static, no `revalidate`: the list is fetched in the browser by the
 * screen, and every SEO value is a compile-time literal.
 */
const PAGE: DirectoryPage = {
  path: "/tour-operators",
  title:
    "Tour Operators & Travel Agencies Directory | MyGroupTrip",
  description:
    "Browse registered tour operators and travel agencies. Explore curated group departures, compare itineraries, and connect directly with organizers on MyGroupTrip.",
  breadcrumb: "Tour Operators",
};

export const metadata: Metadata = buildDirectoryMetadata(PAGE);

import DirectorySemanticContent from "@/components/seo/DirectorySemanticContent";

export const revalidate = 900; // 15 minutes ISR

export default function Page() {
  return (
    <>
      <DirectoryJsonLd page={PAGE} />
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <DirectorySemanticContent
        title={PAGE.title}
        headline="Tour Operators & Travel Agencies Directory"
        description={PAGE.description}
        breadcrumb={PAGE.breadcrumb}
        path={PAGE.path}
      />
      {/* Interactive client application layer */}
      <TourOperatorsGate />
    </>
  );
}
