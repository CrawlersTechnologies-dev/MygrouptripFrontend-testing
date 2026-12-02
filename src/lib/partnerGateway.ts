/**
 * Tour Operator / Agency portal gateway.
 *
 * The partner app is a separate origin (port 3001 in development). A handful of
 * public paths on this site are pure "hand off to the partner app" gateways.
 *
 * ## Why this is server-side
 *
 * The legacy SPA implemented these as a `PartnerRedirect` component that called
 * `window.location.href` from a `useEffect`, so the browser first downloaded and
 * hydrated the whole consumer bundle, rendered a "Redirecting to Tour Operator
 * Partner Portal..." loader, and only then left for port 3001. A 307 from a route
 * handler does it in one hop with no JavaScript required, which is what a
 * gateway should be.
 *
 * The Next cutover dropped the gateway routes entirely, so `/tour-operator/login`
 * and its siblings resolved through `[...slug]`, rendered the SPA's not-found
 * state, and returned 404. Nothing in the app failed loudly — the "Become a Tour
 * Operator" call to action simply 404'd for operators who followed it.
 *
 * The two-segment paths additionally had to be declared here: `app/[operatorSlug]/
 * [tripSlug]` is more specific than the `app/[...slug]` catch-all, so without a
 * static `tour-operator` / `operator` prefix these URLs were claimed by the trip
 * route and hard-404'd before reaching any handler. This is the same shadowing
 * that took out the admin console.
 */

const DEFAULT_PARTNER_URL = "https://partner.mygrouptrip.in";

/**
 * Resolve the partner origin.
 *
 * Server-side, so this is read from the environment per request rather than
 * inlined from `NEXT_PUBLIC_*` at build time. Falls back to the real production
 * origin instead of an empty string so a missing env var degrades to a working
 * link to the live portal rather than a redirect to `undefined/login`.
 */
export function partnerBaseUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_PARTNER_URL || "").trim().replace(/\/+$/, "");
  return configured || DEFAULT_PARTNER_URL;
}

/**
 * Path map preserved verbatim from the legacy SPA's `PartnerRedirect` routes.
 * Note that `register` maps to `/login?register=true` — the partner app has no
 * `/register` route; registration is a mode of its login screen.
 */
const PARTNER_PATH_ALIASES: Record<string, string> = {
  login: "/login",
  register: "/login?register=true",
  onboarding: "/onboarding",
  manage: "/manage/dashboard",
};

/**
 * Map an incoming gateway path onto the partner app's own path.
 *
 * `fallback` is used for the bare prefixes, which differ between the two
 * gateways: `/tour-operator` lands on the partner login, while `/operator` lands
 * on the partner dashboard (matching the legacy routes).
 */
export function partnerTargetFor(segments: string[], fallback = "/login"): string {
  if (segments.length === 0) return fallback;
  const [head, ...tail] = segments;
  const alias = PARTNER_PATH_ALIASES[head];
  if (alias) return alias;
  return `/${[head, ...tail].join("/")}`;
}
