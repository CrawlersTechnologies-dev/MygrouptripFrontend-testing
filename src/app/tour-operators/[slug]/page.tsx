import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getCachedOperator, getCachedExploreTrips } from "@/lib/server/cachedData";
import { generateAgencyMetadata } from "@/lib/seo/metadataGenerators";
import { generateAgencySchema } from "@/lib/seo/schemaGenerators";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import OperatorSemanticContent from "@/components/seo/OperatorSemanticContent";
import OperatorGate from "./operator-gate";

export const revalidate = 1800; // 30 minutes ISR for tour operator profiles

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const operator = await getCachedOperator(slug);

  if (!operator) {
    return {
      title: "Tour Operator Not Found | MyGroupTrip",
      description: "The requested tour operator profile could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const meta = generateAgencyMetadata(operator);
  const canonical = buildCanonicalUrl(`/tour-operators/${operator.slug || slug}`);

  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical,
      languages: { "en-IN": canonical, "x-default": canonical },
    },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: SEO_CONFIG.siteName,
      title: meta.title,
      description: meta.description,
      images: [meta.ogImage || SEO_CONFIG.defaultOgImage],
      locale: SEO_CONFIG.defaultMarket.locale.replace("-", "_"),
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [meta.ogImage || SEO_CONFIG.defaultOgImage],
    },
    robots: isStagingBuild()
      ? { index: false, follow: false, nocache: true }
      : {
        index: !meta.noindex,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
  };
}

export default async function OperatorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const operator = await getCachedOperator(slug);

  if (!operator) {
    notFound();
  }

  // Name-derived or hyphen-variant links resolve to the operator; send them to
  // the stored slug so every visitor and crawler ends up on one URL.
  if (operator.slug && operator.slug !== decodeURIComponent(slug)) {
    permanentRedirect(`/tour-operators/${encodeURIComponent(operator.slug)}`);
  }

  const allTrips = await getCachedExploreTrips();
  const operatorTrips = allTrips.filter(
    (t) => t.operator_slug === slug || (t as any).agency_id === operator.id
  );

  const canonical = buildCanonicalUrl(`/tour-operators/${slug}`);
  const schema = generateAgencySchema(operator);

  return (
    <>
      <meta name="twitter:url" content={canonical} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
      />
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <OperatorSemanticContent operator={operator} trips={operatorTrips} />
      {/* Interactive client application layer */}
      <OperatorGate slug={slug} />
    </>
  );
}
