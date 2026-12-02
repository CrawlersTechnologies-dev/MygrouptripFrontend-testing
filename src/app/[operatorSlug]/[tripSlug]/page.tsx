import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCachedTrip } from "@/lib/server/cachedData";
import { generateTripMetadata } from "@/lib/seo/metadataGenerators";
import { generateTripSchema } from "@/lib/seo/schemaGenerators";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import TripSemanticContent from "@/components/seo/TripSemanticContent";
import TripGate from "./trip-gate";

export const revalidate = 300; // 5 minutes ISR for active commercial departures

export async function generateMetadata({
  params,
}: {
  params: Promise<{ operatorSlug: string; tripSlug: string }>;
}): Promise<Metadata> {
  const { operatorSlug, tripSlug } = await params;
  const trip = await getCachedTrip(operatorSlug, tripSlug);

  if (!trip || trip.visibility === "private" || (trip as any).is_published === false) {
    return {
      title: "Trip Not Found | MyGroupTrip",
      description: "The requested group trip departure could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const meta = generateTripMetadata(trip);
  const canonical = buildCanonicalUrl(`/${operatorSlug}/${tripSlug}`);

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

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ operatorSlug: string; tripSlug: string }>;
}) {
  const { operatorSlug, tripSlug } = await params;
  let trip = await getCachedTrip(operatorSlug, tripSlug);

  if (!trip && tripSlug) {
    try {
      const { tripsService } = await import("@/services/marketplace/trips.service");
      trip = await tripsService.fetchTripDetails(tripSlug);
    } catch {
      trip = null;
    }
  }

  if (trip && (trip.visibility === "private" || (trip as any).is_published === false)) {
    notFound();
  }

  const canonical = buildCanonicalUrl(`/${operatorSlug}/${tripSlug}`);
  const schema = trip ? generateTripSchema(trip) : null;

  return (
    <>
      <meta name="twitter:url" content={canonical} />
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
        />
      )}
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      {trip && <TripSemanticContent trip={trip} />}
      {/* Interactive client application layer */}
      <TripGate operatorSlug={operatorSlug} tripSlug={tripSlug} initialTrip={trip || undefined} />
    </>
  );
}
