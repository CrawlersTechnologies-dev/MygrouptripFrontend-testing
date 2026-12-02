import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCachedCommunityTrip } from "@/lib/server/cachedData";
import { generateTripMetadata } from "@/lib/seo/metadataGenerators";
import { generateTripSchema } from "@/lib/seo/schemaGenerators";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import TripSemanticContent from "@/components/seo/TripSemanticContent";
import CommunityTripGate from "./community-trip-gate";

export const revalidate = 300; // 5 minutes ISR for community trips

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const trip = await getCachedCommunityTrip(slug);

  if (!trip || trip.visibility === "private" || trip.visibility === "unlisted") {
    return {
      title: "Trip Not Found | MyGroupTrip",
      description: "The requested community trip could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const meta = generateTripMetadata(trip);
  const canonical = buildCanonicalUrl(`/community-trips/${slug}`);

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

export default async function CommunityTripDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const trip = await getCachedCommunityTrip(slug);

  if (!trip || trip.visibility === "private" || trip.visibility === "unlisted") {
    notFound();
  }

  const canonical = buildCanonicalUrl(`/community-trips/${slug}`);
  const schema = generateTripSchema(trip);

  return (
    <>
      <meta name="twitter:url" content={canonical} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
      />
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <TripSemanticContent trip={trip} />
      {/* Interactive client application layer */}
      <CommunityTripGate slug={slug} />
    </>
  );
}
