import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCachedEvent } from "@/lib/server/cachedData";
import { generateEventMetadata } from "@/lib/seo/metadataGenerators";
import { generateEventSchema } from "@/lib/seo/schemaGenerators";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import EventSemanticContent from "@/components/seo/EventSemanticContent";
import EventGate from "./event-gate";

export const revalidate = 300; // 5 minutes ISR for public event details

export async function generateMetadata({
  params,
}: {
  params: Promise<{ event_id: string }>;
}): Promise<Metadata> {
  const { event_id: eventId } = await params;
  const event = await getCachedEvent(eventId);

  if (!event || event.is_published === false || event.status === "CANCELLED") {
    return {
      title: "Event Not Found | MyGroupTrip",
      description: "The requested group travel event could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const meta = generateEventMetadata(event);
  const canonical = buildCanonicalUrl(`/events/${eventId}`);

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

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ event_id: string }>;
}) {
  const { event_id: eventId } = await params;
  const event = await getCachedEvent(eventId);

  if (!event || event.is_published === false || event.status === "CANCELLED") {
    notFound();
  }

  const canonical = buildCanonicalUrl(`/events/${eventId}`);
  const schema = generateEventSchema(event);

  return (
    <>
      <meta name="twitter:url" content={canonical} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
      />
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <EventSemanticContent event={event} />
      {/* Interactive client application layer */}
      <EventGate eventId={eventId} />
    </>
  );
}
