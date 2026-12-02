import React from "react";
import { Helmet } from "react-helmet-async";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { isStagingEnvironment, STAGING_ROBOTS } from "@/lib/seo/stagingEnv";

/**
 * @param {Object} props
 * @param {string} [props.title]
 * @param {string} [props.description]
 * @param {string} [props.keywords]
 * @param {string} [props.canonical]
 * @param {string} [props.ogType]
 * @param {string} [props.ogImage]
 * @param {boolean} [props.noindex]
 * @param {object|object[]} [props.schema]
 */
export default function SEOHead({
  title = SEO_CONFIG.brand.primaryTitle || `${SEO_CONFIG.siteName} | Book Verified Group Trips & Tours in India`,
  description = SEO_CONFIG.brand.positioning,
  keywords = null,
  canonical = null,
  ogType = "website",
  ogImage = SEO_CONFIG.defaultOgImage,
  noindex = false,
  schema,
}) {
  const fullTitle = title.includes(SEO_CONFIG.siteName) ? title : `${title} | ${SEO_CONFIG.siteName}`;
  const cleanCanonical = canonical ? buildCanonicalUrl(canonical) : null;
  const staging = isStagingEnvironment();

  const schemaArray = Array.isArray(schema) ? schema : schema ? [schema] : [];

  return (
    <Helmet>
      {/* Primary HTML Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta
        name="robots"
        content={
          staging
            ? STAGING_ROBOTS
            : noindex
              ? "noindex, follow"
              : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        }
      />
      {!noindex && !staging && cleanCanonical && <link rel="canonical" href={cleanCanonical} />}

      {/* Hreflang-ready architecture */}
      {!noindex && !staging && cleanCanonical && <link rel="alternate" hrefLang="en-IN" href={cleanCanonical} />}
      {!noindex && !staging && cleanCanonical && <link rel="alternate" hrefLang="x-default" href={cleanCanonical} />}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      {!staging && cleanCanonical && <meta property="og:url" content={cleanCanonical} />}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:site_name" content={SEO_CONFIG.siteName} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      {!staging && cleanCanonical && <meta name="twitter:url" content={cleanCanonical} />}
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Connected Schema.org JSON-LD Structured Data */}
      {!staging &&
        schemaArray.map((s, idx) => (
          <script key={idx} type="application/ld+json" data-rh="true">
            {JSON.stringify(s)}
          </script>
        ))}
    </Helmet>
  );
}
