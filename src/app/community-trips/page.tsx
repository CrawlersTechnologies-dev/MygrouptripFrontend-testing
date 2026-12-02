import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { buildBreadcrumbSchema } from "@/lib/seo/schemaGenerators";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import CommunityTripsGate from "./community-trips-gate";

const TITLE = "Community Trips & Group Travel | Join Trips | MyGroupTrip";
const DESCRIPTION =
  "Discover and join community-hosted group trips. Connect with travel companions, coordinate itineraries, and explore destinations together on MyGroupTrip.";
const PATH = "/community-trips";

/**
 * `/community-trips` — the community-trip index, fourth surface converted to a
 * real App Router route (plan §8 value order: Home  Destinations  Destination
 * detail  Community trips  Trip detail  …).
 *
 * Takes precedence over `[...slug]` automatically: App Router matches the
 * static `community-trips` segment before the catch-all, so the SPA route for
 * this exact path is removed from `App.jsx`. `/community-trips/:slug` is trip
 * *detail* and is a later phase — it still resolves through `[...slug]`.
 *
 * ## Why this is fully static
 *
 * The page carries no server-side data. The trip grid comes from
 * `useMarketplaceTrips("community")`, which fetches in the browser, and every
 * SEO value here was already a compile-time literal in the screen's `<SEOHead>`.
 * So there is nothing for `revalidate` to re-fetch and it is omitted rather than
 * advertise a freshness guarantee the route cannot honour.
 *
 * The title/description/schema are moved here verbatim from
 * `src/screens/public/PublicCommunityTrips.tsx`, which now renders with
 * `withSEO={false}` so react-helmet-async cannot overwrite these tags after
 * hydration. The screen keeps its own copy for any caller that renders it with
 * the default `withSEO`.
 */

export function generateMetadata(): Metadata {
  const canonical = buildCanonicalUrl(PATH);

  return {
    title: TITLE,
    description: DESCRIPTION,
    // No `keywords`: the screen never passed one, so parity means still not
    // emitting the tag.
    alternates: {
      canonical,
      languages: { "en-IN": canonical, "x-default": canonical },
    },
    openGraph: {
      // SEOHead's default ogType, which is what this screen relied on.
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
    // Staging flip, as on app/page.tsx. middleware.ts still sets X-Robots-Tag
    // per request, which is what Google actually honours. The indexable case is
    // what a crawler ever sees: the screen's search box filters client-side and
    // never appears in a crawlable URL.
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

export const revalidate = 900; // 15 minutes ISR

export default function CommunityTripsPage() {
  const canonical = buildCanonicalUrl(PATH);

  // Same @graph shape the screen emitted: WebPage + BreadcrumbList. Built from
  // the shared helper so it cannot drift from the destination-detail route.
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
          { name: "Community Trips & Group Travel", url: PATH },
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
        headline="Community Trips & Group Travel"
        description={DESCRIPTION}
        breadcrumb="Community Trips"
        path={PATH}
      />
      {/* Interactive client application layer */}
      <CommunityTripsGate />
    </>
  );
}
