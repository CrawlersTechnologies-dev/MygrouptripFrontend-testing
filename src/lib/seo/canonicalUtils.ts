import { SEO_CONFIG } from "./seoConfig";

const TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "ref",
  "source",
  "v",
  "ts",
  "_gl",
  "_ga",
]);

const FILTER_PARAMS = new Set([
  "destination",
  "type",
  "category",
  "month",
  "budget",
  "vehicle",
  "q",
  "sort",
  "page",
  "filter",
  "view",
]);

/**
 * Normalizes a URL path:
 * - Ensures leading slash
 * - Removes trailing slashes (except root "/")
 * - Lowercases where appropriate
 */
export function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  let clean = path.trim().split("?")[0].split("#")[0];
  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    try {
      const url = new URL(clean);
      clean = url.pathname;
    } catch {
      clean = "/";
    }
  }
  if (!clean.startsWith("/")) clean = "/" + clean;
  if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
  return clean || "/";
}

/**
 * Builds an absolute canonical URL from a pathname, stripping tracking parameters.
 * If keepAllowedFilters is false (default for SEO canonicals), strips all search params
 * so filtered permutations consolidate their link equity to the root canonical page.
 */
export function buildCanonicalUrl(path: string, searchParams?: URLSearchParams | string): string {
  const cleanPath = normalizePath(path);
  const baseUrl = SEO_CONFIG.baseUrl.replace(/\/$/, "");
  const targetBase = `${baseUrl}${cleanPath === "/" ? "/" : cleanPath}`;

  if (!searchParams) {
    return targetBase;
  }

  const params = typeof searchParams === "string" ? new URLSearchParams(searchParams) : new URLSearchParams(searchParams);

  // Strip all tracking parameters
  for (const key of Array.from(params.keys())) {
    if (TRACKING_PARAMS.has(key.toLowerCase())) {
      params.delete(key);
    }
  }

  const queryString = params.toString();
  return `${targetBase}${queryString ? `?${queryString}` : ""}`;
}

/**
 * Canonical URL for trip departure pages
 */
export function getTripCanonical(slugOrId: string, operatorSlug?: string): string {
  const cleanSlug = encodeURIComponent(slugOrId.replace(/^\//, ""));
  if (operatorSlug) {
    const cleanOp = encodeURIComponent(operatorSlug.replace(/^\//, ""));
    return `${SEO_CONFIG.baseUrl}/${cleanOp}/${cleanSlug}`;
  }
  return `${SEO_CONFIG.baseUrl}/trips/${cleanSlug}`;
}

/**
 * Canonical URL for Travel Agency / Tour Operator profile pages
 */
export function getAgencyCanonical(agencySlugOrId: string): string {
  const cleanSlug = encodeURIComponent(agencySlugOrId.replace(/^\//, ""));
  return `${SEO_CONFIG.baseUrl}/tour-operators/${cleanSlug}`;
}

/**
 * Canonical URL for Destination guide pages
 */
export function getDestinationCanonical(destinationSlug: string): string {
  const cleanSlug = encodeURIComponent(destinationSlug.replace(/^\//, ""));
  return `${SEO_CONFIG.baseUrl}/destinations/${cleanSlug}`;
}

/**
 * Canonical URL for dynamic category discovery landing pages
 */
export function getCategoryCanonical(categorySlug: string): string {
  const cleanSlug = normalizePath(categorySlug);
  return `${SEO_CONFIG.baseUrl}${cleanSlug}`;
}

/**
 * Evaluates whether a page must emit "noindex, follow" robots directive.
 * 
 * Rules:
 * 1. Internal application & admin routes are ALWAYS noindex
 * 2. Auth, checkout, settings, and join flows are ALWAYS noindex
 * 3. Filtered/searched catalog pages (e.g. ?destination=manali&type=trek) are noindex
 *    to avoid crawl bloat and duplicate thin facet pages
 */
export function shouldNoindexPage(
  pathname: string,
  searchParams?: URLSearchParams | string
): boolean {
  const cleanPath = normalizePath(pathname);

  // 1. Private and internal app routes
  const privatePrefixes = [
    "/app",
    "/admin",
    "/checkout",
    "/payment",
    "/settings",
    "/my-bookings",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/verify-otp",
    "/join",
  ];

  if (privatePrefixes.some((prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`))) {
    return true;
  }

  // 2. Faceted filter inspection on catalog pages
  if (searchParams) {
    const params = typeof searchParams === "string" ? new URLSearchParams(searchParams) : searchParams;
    for (const key of Array.from(params.keys())) {
      if (FILTER_PARAMS.has(key.toLowerCase()) && params.get(key)) {
        return true; // Apply noindex, follow on faceted filter permutations
      }
    }
  }

  return false;
}
