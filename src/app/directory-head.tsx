import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { buildBreadcrumbSchema } from "@/lib/seo/schemaGenerators";
import { isStagingBuild } from "@/lib/seo/stagingEnv";

/**
 * Shared head for the public *directory* routes (`/trips`, `/tour-operators`,
 * and the high-intent category landings).
 *
 * ## Why this exists
 *
 * These routes were each growing their own hand-copied `generateMetadata`, and
 * they had already drifted: two of them shipped a title/description that the
 * source screen never emitted, and the category landings emitted nothing but a
 * title and a description — no canonical, no OpenGraph, no Twitter, and no
 * `robots`, which quietly left them indexable on staging.
 *
 * One shape, one place to change it. `buildStaticPageMetadata` in
 * `static-page-head.tsx` does the same job for the content-only pages; the two
 * helpers emit identical tags by design.
 *
 * ## Parity is the point
 *
 * `title` and `description` must be the exact strings the screen passed to
 * `<SEOHead>` before conversion. These are indexable pages with existing
 * rankings, so "improving" the copy during a route migration is a silent SEO
 * change, not a cleanup. `scripts/verify-route-seo.mjs` asserts each one against
 * a hand-transcribed oracle for the same reason.
 */
export type DirectoryPage = {
  /** URL path, also the canonical path. */
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /** Crumb label for the BreadcrumbList. */
  readonly breadcrumb: string;
  /**
   * Optional `<meta name="keywords">` value.
   *
   * `POPULAR_CATEGORIES` has carried a `keywords` string for every category
   * since before the App Router conversion, but nothing ever emitted it: the
   * screens did not pass one, so parity meant not emitting the tag, and the
   * field sat unused. It is opt-in here so the routes that *do* have a vetted
   * keyword set (`/holiday-packages`, `/group-tours`) can publish it, while
   * `/trips` and `/tour-operators` keep their exact legacy head.
   */
  readonly keywords?: string;
};

export function buildDirectoryMetadata(page: DirectoryPage): Metadata {
  const canonical = buildCanonicalUrl(page.path);

  return {
    title: page.title,
    description: page.description,
    // Opt-in. Omitted for the routes whose legacy head had no keywords tag, so
    // their head stays byte-identical to what the prerender produced.
    ...(page.keywords ? { keywords: page.keywords } : {}),
    alternates: {
      canonical,
      languages: { "en-IN": canonical, "x-default": canonical },
    },
    openGraph: {
      // SEOHead's default ogType, which is what these screens relied on.
      type: "website",
      url: canonical,
      siteName: SEO_CONFIG.siteName,
      title: page.title,
      description: page.description,
      images: [SEO_CONFIG.defaultOgImage],
      locale: SEO_CONFIG.defaultMarket.locale.replace("-", "_"),
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [SEO_CONFIG.defaultOgImage],
    },
    // Staging flip, as on app/page.tsx. middleware.ts also sets X-Robots-Tag per
    // request, which is the header Google actually honours.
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

/**
 * `@graph` JSON-LD for a directory page: WebPage + BreadcrumbList.
 *
 * ## What is deliberately missing
 *
 * The screens also emitted a `CollectionPage` + `ItemList` graph built from the
 * operators/trips they had *fetched in the browser*, so it cannot be reproduced
 * without a server data layer (see `getPublicTripSummary` in `src/lib/api.js`).
 * Withdrawing it costs the ItemList rich result, but keeping the screens'
 * `SEOHead` alive to preserve it would mean react-helmet-async overwriting the
 * server head after hydration. This is the same trade-off already accepted for
 * `/community-trips` and `/destinations`; revisit together when the data layer
 * lands.
 */
export function DirectoryJsonLd({ page }: { page: DirectoryPage }) {
  const canonical = buildCanonicalUrl(page.path);

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: page.title,
        description: page.description,
        isPartOf: { "@id": `${SEO_CONFIG.baseUrl}/#website` },
      },
      buildBreadcrumbSchema(
        [
          { name: "Home", url: "/" },
          { name: page.breadcrumb, url: page.path },
        ],
        canonical,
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
    </>
  );
}
