import type { Metadata } from "next";
import SpaShell from "@/app/[...slug]/spa-shell";

/**
 * SPA passthrough for the admin console's nested routes.
 *
 * ## Why this route has to exist
 *
 * `src/app/[operatorSlug]/[tripSlug]/page.tsx` is a bare two-segment dynamic
 * route, and it calls `notFound()` when the pair is not a real trip. In Next's
 * routing precedence a static segment always beats a dynamic one, but a
 * *dynamic* segment does not lose to a catch-all either — `[operatorSlug]/
 * [tripSlug]` is more specific than `[...slug]`, so it claimed every other
 * two-segment URL in the app and hard-404'd them.
 *
 * That silently took out the whole admin console. `/admin` is a single segment
 * and resolved fine, so an operator could sign in, click through to
 * `/admin/users`, and everything worked — soft client-side navigation never asks
 * the server for a document. But any *direct* load of a child URL 404'd:
 * a refresh, a bookmark, or a link pasted into Slack. All sixteen children were
 * affected (`users`, `dashboard`, `settings`, `tickets`, `kyc`, `payments`,
 * `payouts`, `agencies`, `agency-kyc`, `hosts`, `analytics`, `audit-logs`,
 * `deletions`, `support`, `events`, `trips`).
 *
 * Declaring `/admin/[...rest]` puts a static `admin` segment in front of the
 * dynamic pair, so these paths resolve here again and fall through to the SPA,
 * which owns the `ProtectedRoute` and `AdminLayout` wrapper. The trip route keeps
 * its own `notFound()`, which is what it needs for SEO: a genuinely missing trip
 * must 404 rather than soft-404 behind an in-page message.
 *
 * `[...rest]` is a catch-all, so it needs at least one segment. `/admin` itself
 * still resolves through `[...slug]`, and `/admin`  `/admin/dashboard` is
 * handled by the SPA's own index redirect.
 *
 * Do not delete this as redundant with `[...slug]`. It is load-bearing for every
 * hard navigation into the admin console, and the failure mode is silent — the
 * console still looks fine to anyone who reaches it by clicking.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminPassthrough() {
  return <SpaShell />;
}
