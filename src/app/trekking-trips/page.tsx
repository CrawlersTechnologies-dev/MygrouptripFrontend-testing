import type { Metadata } from "next";
import { POPULAR_CATEGORIES, generateCategoryMetadata } from "@/lib/seo/metadataGenerators";
import { buildDirectoryMetadata, DirectoryJsonLd, type DirectoryPage } from "@/app/directory-head";
import CategoryLandingGate from "@/app/category-landing-gate";

/**
 * `/trekking-trips` — trekking trips landing, converted from the SPA to a real App Router route.
 *
 * Title, description and canonical come from `generateCategoryMetadata`, which is
 * the same helper `CategoryTripsLanding` called for its `<SEOHead>`. Before this
 * conversion the page returned only `title` and `description` and discarded the
 * rest, so it shipped no canonical, no OpenGraph, no Twitter and — because there
 * was no `robots` key at all — stayed indexable on staging. It now goes through
 * the shared `buildDirectoryMetadata` like every other directory route.
 *
 * The screen renders with `withSEO={false}` so react-helmet-async cannot
 * overwrite the server head after hydration.
 */
const CATEGORY = POPULAR_CATEGORIES["trekking-trips"];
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
