import type { Metadata } from "next";
import { POPULAR_CATEGORIES, generateCategoryMetadata } from "@/lib/seo/metadataGenerators";
import { buildDirectoryMetadata, DirectoryJsonLd, type DirectoryPage } from "@/app/directory-head";
import CategoryLandingGate from "@/app/category-landing-gate";
import DirectorySemanticContent from "@/components/seo/DirectorySemanticContent";

export const revalidate = 1800; // 30 minutes ISR

const CATEGORY = POPULAR_CATEGORIES["adventure-trips"];
const SEO = generateCategoryMetadata(CATEGORY);

const PAGE: DirectoryPage = {
  path: CATEGORY.path,
  title: SEO.title,
  description: SEO.description,
  breadcrumb: CATEGORY.name,
  keywords: SEO.keywords,
};

export const metadata: Metadata = buildDirectoryMetadata(PAGE);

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
