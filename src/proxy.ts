import { NextResponse, type NextRequest } from "next/server";
import { STAGING_ROBOTS, isStagingHost } from "@/lib/seo/stagingEnv";

/**
 * Staging anti-indexing guard (plan §8 — moved out of the inline script and into
 * the request proxy).
 *
 * Previously this ran client-side in index.html: it located the robots meta tags
 * after the DOM was parsed and rewrote them. That is too late to be reliable —
 * a crawler that does not execute JavaScript, or that reads the head before
 * hydration, saw the production `index, follow` directive.
 *
 * The proxy sets `X-Robots-Tag`, the header Google and Bing honour, and which
 * takes precedence over any conflicting `robots` meta tag. Production hostnames
 * are never matched, so production SEO is untouched.
 *
 * This is additive to, not a replacement for, the build-time check in
 * `isStagingBuild()`: that one fixes the meta tag in the HTML, this one catches a
 * non-staging-flagged build that still landed on a staging hostname.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host") || "";
  if (!isStagingHost(host)) return NextResponse.next();

  const { pathname } = request.nextUrl;

  // Staging crawlers: absolute Disallow on /robots.txt
  if (pathname === "/robots.txt") {
    return new NextResponse("User-agent: *\nDisallow: /\n", {
      headers: {
        "Content-Type": "text/plain",
        "X-Robots-Tag": STAGING_ROBOTS,
      },
    });
  }

  // Staging crawlers: zero sitemap exposure
  if (pathname === "/sitemap.xml" || pathname.startsWith("/sitemap")) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: {
        "X-Robots-Tag": STAGING_ROBOTS,
      },
    });
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", STAGING_ROBOTS);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js)$).*)"],
};
