import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { buildBreadcrumbSchema } from "@/lib/seo/schemaGenerators";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import DestinationsGate from "./destinations-gate";

const TITLE = "Destinations Directory — Top Group Trip Circuits | MyGroupTrip";
const DESCRIPTION =
  "Explore top travel destinations and group circuits across India. From Goa beaches to Ladakh passes and Spiti expeditions, find trips on MyGroupTrip.";
const PATH = "/destinations";

/**
 * `/destinations` — the destination index, second surface converted to a real
 * App Router route (plan §8, value order: Home  Destinations  …).
 *
 * Takes precedence over `[...slug]` automatically: App Router matches static
 * segments before dynamic ones, so no route-ordering change is needed and the
 * SPA route for this path is removed from `App.jsx`.
 *
 * ## Why this is fully static, not "static + revalidate"
 *
 * Plan §4 asks for "Static + revalidate" on the destination index, on the
 * assumption the page reads data that can change. It does not:
 * `destinationsService.getAllDestinations()` returns `allIndiaDestinations`, a
 * compile-time object literal bundled from `src/data/destinations.data.ts`.
 * There is no fetch, so `revalidate` could not pick up a change even in
 * principle — the list is frozen into the client bundle at build time and
 * updating it requires a rebuild regardless. Declaring a `revalidate` interval
 * would advertise a freshness guarantee the route cannot honour, so it is
 * omitted. Add it in the same commit that moves destinations behind an API.
 */

export function generateMetadata(): Metadata {
  const canonical = buildCanonicalUrl(PATH);

  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: {
      canonical,
      languages: { "en-IN": canonical, "x-default": canonical },
    },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: SEO_CONFIG.siteName,
      title: TITLE,
      description: DESCRIPTION,
      images: [SEO_CONFIG.defaultOgImage],
      locale: SEO_CONFIG.defaultMarket.locale.replace("-", "_"),
    },
    twitter: {
      card: "summary_large_image",
      title: TITLE,
      description: DESCRIPTION,
      images: [SEO_CONFIG.defaultOgImage],
    },
    // The SPA noindexed this page while a search filter was active
    // (`noindex={Boolean(searchQuery)}`). That state is component-local and
    // never appears in a crawlable URL, so the indexable case is what a crawler
    // ever sees. Kept indexable deliberately: the legacy prerender served this
    // page indexable.
    robots: isStagingBuild()
      ? { index: false, follow: false, nocache: true }
      : {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
  };
}

import DirectorySemanticContent from "@/components/seo/DirectorySemanticContent";

export const revalidate = 3600; // 1 hour ISR

export default function DestinationsPage() {
  const canonical = buildCanonicalUrl(PATH);

  // Same @graph shape the legacy prerender emitted: WebPage + BreadcrumbList.
  // BreadcrumbList is required for the directory to earn rich results, and the
  // node is built from the shared helper so it cannot drift from the trip and
  // destination-detail routes.
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: TITLE,
        description: DESCRIPTION,
        isPartOf: { "@id": `${SEO_CONFIG.baseUrl}/#website` },
      },
      buildBreadcrumbSchema(
        [
          { name: "Home", url: "/" },
          { name: "Top Travel Destinations & Group Circuits in India", url: PATH },
        ],
        canonical
      ),
    ],
  };

  return (
    <>
      {/* Next's `twitter` metadata type has no `url`; see app/page.tsx. */}
      <meta name="twitter:url" content={canonical} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
      />
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <DirectorySemanticContent
        title={TITLE}
        headline="Destinations Directory — Top Group Trip Circuits in India"
        description={DESCRIPTION}
        breadcrumb="Destinations"
        path={PATH}
      />
      {/* Interactive client application layer */}
      <DestinationsGate />
    </>
  );
}
