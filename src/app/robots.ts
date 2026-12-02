import type { MetadataRoute } from "next";
import { isStagingBuild } from "@/lib/seo/stagingEnv";

/**
 * Programmatic Next.js App Router robots.txt generator.
 *
 * Adheres strictly to production crawl hygiene rules:
 * 1. Staging builds emit a blanket Disallow: / and omit the sitemap directive.
 * 2. Production allows indexable content while restricting truly private areas (/user/, /admin/, /api/).
 * 3. Auth routes (/login, /register, etc.) are NOT blocked here so crawlers can discover
 *    and honour their page-level `noindex, nofollow` directives.
 * 4. Query parameter facets (*?*sort=, *?*filter=, etc.) are blocked to prevent crawl-budget waste.
 */
export default function robots(): MetadataRoute.Robots {
  if (isStagingBuild()) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/user/",
          "/admin/",
          "/api/",
          "/*?*destination=",
          "/*?*type=",
          "/*?*month=",
          "/*?*budget=",
          "/*?*vehicle=",
          "/*?*filter=",
          "/*?*q=",
          "/*?*sort=",
          "/*?*page=",
          "/*?*search=",
        ],
      },
    ],
    sitemap: "https://www.mygrouptrip.in/sitemap.xml",
    host: "https://www.mygrouptrip.in",
  };
}
