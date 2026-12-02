import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { buildBreadcrumbSchema } from "@/lib/seo/schemaGenerators";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import { STATIC_PAGES, type StaticPagePath } from "@/lib/seo/staticPages";

/**
 * Shared head for the static public pages (`STATIC_PAGES`).
 *
 * These pages have no data, no params and no runtime behaviour, so their
 * metadata is fully determined by the registry entry. Factoring it here keeps
 * each `page.tsx` to a re-export plus a `<StaticPageJsonLd />`, instead of
 * eighty copied lines that would drift from one another.
 *
 * The emitted shape matches the legacy prerender contract that
 * `scripts/verify-route-seo.mjs` checks: title, description, canonical,
 * `en-IN` + `x-default` alternates, OpenGraph, Twitter, and a robots directive
 * that flips to noindex on staging.
 */
export function buildStaticPageMetadata(pagePath: StaticPagePath): Metadata {
  const page = STATIC_PAGES[pagePath];
  const canonical = buildCanonicalUrl(page.path);

  return {
    title: page.title,
    description: page.description,
    alternates: {
      canonical,
      languages: { "en-IN": canonical, "x-default": canonical },
    },
    openGraph: {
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
 * The `@graph` JSON-LD for a static page: WebPage + BreadcrumbList.
 *
 * A BreadcrumbList is what earns the rich result for a policy or help page, and
 * it is built from the shared helper so it cannot drift from the destination and
 * trip routes. Rendered as a raw `<script>` in the server tree — these pages are
 * static, so the structured data belongs in the initial HTML rather than being
 * injected by react-helmet-async after hydration.
 */
export function StaticPageJsonLd({ pagePath }: { pagePath: StaticPagePath }) {
  const page = STATIC_PAGES[pagePath];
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
          { name: page.breadcrumb ?? page.title, url: page.path },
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
