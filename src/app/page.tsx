import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { generateHomeMetadata } from "@/lib/seo/metadataGenerators";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import HomeGate from "./home-gate";

/**
 * Home — first surface converted from the React Router SPA to a real App Router
 * server route (plan §8, value order starts with Home).
 *
 * The SEO below is a byte-for-byte reproduction of what
 * `scripts/prerender-seo-routes.js` used to write into `dist/index.html`, so the
 * Phase 4 parity gate compares like with like. Values come from the existing
 * `generateHomeMetadata()` rather than being re-declared, so the SPA and the
 * server route cannot drift.
 *
 * Note the title differs from the root layout default on purpose: the layout
 * carries the generic `index.html` title, while Home's real title has always
 * been "…Book a Group Trip" (with the article), previously applied by
 * react-helmet-async after hydration.
 */
export function generateMetadata(): Metadata {
  const meta = generateHomeMetadata();
  const canonical = buildCanonicalUrl(meta.canonical);

  return {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    alternates: {
      canonical,
      languages: {
        "en-IN": canonical,
        "x-default": canonical,
      },
    },
    openGraph: {
      type: "website",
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
    // Matches SEOHead's indexable directive exactly. On a staging build the
    // directive is flipped at build time so the meta tag in the HTML is honest —
    // page-level metadata overrides the layout's, so the layout's staging-aware
    // robots would otherwise be discarded here. middleware.ts still sets
    // X-Robots-Tag per request, which is what Google actually honours.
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

export const revalidate = 900; // 15 minutes ISR

export default function HomePage() {
  // Emitted from the server component tree, replacing the build-time
  // <!-- ROUTE_SCHEMA_INJECTION --> placeholder.
  const meta = generateHomeMetadata();
  const canonical = buildCanonicalUrl(meta.canonical);
  const jsonLd = Array.isArray(meta.schema) ? meta.schema : meta.schema ? [meta.schema] : [];

  return (
    <>
      {/*
        Next's `twitter` metadata type has no `url` field, so it never emits
        `twitter:url`. The legacy prerender did, and X/Twitter fall back to
        `og:url` when it is absent — but keeping it removes any doubt about
        which URL a card is pinned to. Next hoists raw <meta> rendered in a
        Server Component into <head>, so this is safe to declare here.
      */}
      <meta name="twitter:url" content={canonical} />
      {jsonLd.map((node, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(node) }}
        />
      ))}
      {/* Interactive client application layer */}
      <HomeGate />
    </>
  );
}
