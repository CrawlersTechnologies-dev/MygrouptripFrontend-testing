import type { Metadata } from "next";
import { POPULAR_CATEGORIES, generateCategoryMetadata } from "@/lib/seo/metadataGenerators";
import { buildDirectoryMetadata, DirectoryJsonLd, type DirectoryPage } from "@/app/directory-head";
import CategoryLandingGate from "@/app/category-landing-gate";

/**
 * `/holiday-packages` — holiday/tour package landing.
 *
 * Built to the same shape as `/group-tours` (see that file for why the head is
 * emitted server-side via `buildDirectoryMetadata` rather than by
 * react-helmet-async after hydration).
 *
 * Two things are specific to this route:
 *
 * 1. It is the commercial head-term category. `tour packages` (27.1k IND),
 *    `trip packages` (22.2k) and `holiday packages` (6.6k) are the largest
 *    terms in the research set, and unlike `/group-tours` this category has no
 *    `filterType`, so the landing lists every active departure — the widest
 *    possible inventory for the widest possible intent.
 * 2. This route must exist for as long as `CategoryTripsLanding` and
 *    `LandingFooter` link to it — both cross-link every `POPULAR_CATEGORIES`
 *    entry unconditionally, so deleting this page without also removing those
 *    two links would advertise a 404. That coupling is deliberate: an earlier
 *    `hasLandingPage` flag was added to filter the links and then reverted,
 *    because the two not-yet-converted category routes (`/adventure-trips`,
 *    `/road-trips`) are live SPA routes returning 200, not 404s, and hiding
 *    them was hiding working inventory. The filter had no correct behaviour
 *    for either case.
 */
const CATEGORY = POPULAR_CATEGORIES["holiday-packages"];
const SEO = generateCategoryMetadata(CATEGORY);

const PAGE: DirectoryPage = {
  path: CATEGORY.path,
  title: SEO.title,
  description: SEO.description,
  breadcrumb: CATEGORY.name,
  // The registry has always carried a keyword set for this category; passing it
  // through is what makes it reach the document. See `DirectoryPage.keywords`.
  keywords: SEO.keywords,
};

export const metadata: Metadata = buildDirectoryMetadata(PAGE);

import DirectorySemanticContent from "@/components/seo/DirectorySemanticContent";

export const revalidate = 1800; // 30 minutes ISR

export default function Page() {
  return (
    <>
      <DirectoryJsonLd page={PAGE} />
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <DirectorySemanticContent
        title={PAGE.title}
        headline={CATEGORY.headline}
        description={PAGE.description}
        breadcrumb={PAGE.breadcrumb}
        path={PAGE.path}
      />
      {/* Interactive client application layer */}
      <CategoryLandingGate categorySlug={CATEGORY.slug} />
    </>
  );
}
