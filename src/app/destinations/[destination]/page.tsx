import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { getDestinationBySlug, getAllDestinationsList } from "@/data/destinations.data";
import { generateDestinationMetadata } from "@/lib/seo/metadataGenerators";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import DestinationSemanticContent from "@/components/seo/DestinationSemanticContent";
import DestinationDetailGate from "./destination-detail-gate";

export const revalidate = 3600; // 1 hour ISR for destination guides

/** Prerenders the 14 curated destinations; unknown slugs fall through to on-demand. */
export function generateStaticParams() {
  return getAllDestinationsList().map((d) => ({ destination: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ destination: string }>;
}): Promise<Metadata> {
  const { destination: slug } = await params;
  const destination = getDestinationBySlug(slug);

  if (!destination) {
    return {
      title: "Destination Not Found | MyGroupTrip",
      description: "The requested destination guide could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const meta = generateDestinationMetadata(destination, 0);
  const canonical = buildCanonicalUrl(meta.canonical);

  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical,
      languages: { "en-IN": canonical, "x-default": canonical },
    },
    openGraph: {
      url: canonical,
      siteName: SEO_CONFIG.siteName,
      title: meta.title,
      description: meta.description,
      images: [meta.ogImage],
      locale: SEO_CONFIG.defaultMarket.locale.replace("-", "_"),
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [meta.ogImage],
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

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ destination: string }>;
}) {
  const { destination: slug } = await params;
  const destination = getDestinationBySlug(slug);

  // An unknown slug must stay a 200 with an in-page not-found, not a hard 404.
  // The SPA always answered 200 here and plan §4.1 makes URL/status preservation a
  // hard constraint, so turning this into `notFound()` silently changed the
  // response status for every bogus destination URL.
  //
  // The SEO risk of a 200 on a missing page is handled in `generateMetadata`,
  // which already returns `robots: { index: false, follow: false }` for an
  // unknown slug, so these URLs stay out of the index. `DestinationGuide` renders
  // the "Destination Not Found" state itself once it cannot resolve the slug, so
  // handing the gate the raw slug gives the same in-page result the SPA showed.
  //
  // The curated guides below are unaffected: they are prerendered by
  // `generateStaticParams` and still emit their full server head and semantic body.
  if (!destination) {
    return <DestinationDetailGate slug={slug} />;
  }

  const meta = generateDestinationMetadata(destination, 0);
  const canonical = buildCanonicalUrl(meta.canonical);
  const jsonLd = meta.schema ? [meta.schema] : [];

  return (
    <>
      <meta name="twitter:url" content={canonical} />
      {meta.ogType ? <meta property="og:type" content={meta.ogType} /> : null}
      {jsonLd.map((node, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(node) }}
        />
      ))}
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <DestinationSemanticContent destination={destination} />
      {/* Interactive client application layer */}
      <DestinationDetailGate slug={slug} />
    </>
  );
}

