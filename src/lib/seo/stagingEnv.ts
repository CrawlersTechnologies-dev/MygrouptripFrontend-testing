/**
 * MyGroupTrip — Staging Environment Detection for SEO Protection
 *
 * Staging hosts (staging.mygrouptrip.in) must NEVER be indexed by search engines.
 * Production (www.mygrouptrip.in) is unaffected: the guards below only activate on
 * recognized staging hostnames or when the build was produced with
 * NEXT_PUBLIC_DEPLOY_ENV=staging.
 *
 * Two independent signals, because neither alone is sufficient:
 *
 *  - `isStagingBuild()`  — evaluated at BUILD time from NEXT_PUBLIC_DEPLOY_ENV.
 *    Usable inside `generateMetadata` and the root layout, so the robots meta tag
 *    itself is correct. Costs nothing at runtime and keeps routes static.
 *
 *  - `isStagingHost()` / `src/proxy.ts` — evaluated at REQUEST time from the Host
 *    header. Catches a production-flagged build that was nevertheless deployed to
 *    a staging hostname. Sets `X-Robots-Tag`, which is what Google and Bing
 *    actually honour, and which works even for crawlers that never execute
 *    JavaScript.
 */

export const STAGING_ROBOTS = "noindex, nofollow, noarchive, nosnippet";

export const STAGING_HOSTS: ReadonlySet<string> = new Set([
  "staging.mygrouptrip.in",
  "staging-partners.mygrouptrip.in",

]);

/** Build-time check. Safe to call from server components and generateMetadata. */
export function isStagingBuild(): boolean {
  const deployEnv = process.env.NEXT_PUBLIC_DEPLOY_ENV || "";
  return /^(staging|staging\.mygrouptrip\.in)$/i.test(deployEnv);
}

/** Request-time check against a hostname or Host header value. */
export function isStagingHost(hostname: string): boolean {
  const host = (hostname || "").split(":")[0].toLowerCase();
  return STAGING_HOSTS.has(host);
}

function getHostname(): string {
  if (typeof window === "undefined") return "";
  return (window.location.hostname || "").toLowerCase();
}

/**
 * True when the app is running on a known staging host OR was built/deployed
 * with NEXT_PUBLIC_DEPLOY_ENV=staging (set by the staging deploy pipeline).
 * Never true for production hosts, so production SEO behavior is unchanged.
 *
 * Client-side helper retained for the SPA surfaces that are not yet App Router
 * routes; those still call it through <SEOHead>.
 */
export function isStagingEnvironment(): boolean {
  return isStagingHost(getHostname()) || isStagingBuild();
}
