import type { NextConfig } from "next";

/**
 * Legacy inbound paths that now resolve to a different canonical URL.
 *
 * Status is an explicit `301`, not `permanent: true`. `permanent: true` emits a
 * `308`, which is a different code than the `301` these URLs were originally
 * served with and than what link equity is conventionally passed with, so the
 * status is pinned here rather than derived.
 *
 * `redirects()` is evaluated before filesystem routing, which is what lets these
 * take precedence over the alias pages that used to answer them (see the note on
 * the alias pages below).
 *
 * Destinations for the seven static aliases come from `STATIC_PAGE_ALIASES` in
 * `src/lib/seo/staticPages.ts`; they are repeated literally below so a redirect
 * is a static, auditable table rather than a value derived at config load.
 *
 * Deliberately excluded:
 *   - `/cancellation-policy`, `/payment-and-booking-policy` — no legacy evidence
 *     in either the SPA router or the edge `_redirects`. Inventing a redirect to
 *     a URL that may not be canonical is worse than a 404.
 *   - `/user/home` — already resolves to `/user/trips` through
 *     `AppIndexRedirect`, and `APP-GROUP-007` covers it. A second redirect layer
 *     would only add a hop.
 */
const redirects = [
  // Static-page aliases, previously 200 + in-place replace.
  { source: "/about", destination: "/about-us", statusCode: 301 },
  { source: "/contact", destination: "/help", statusCode: 301 },
  { source: "/faq", destination: "/help", statusCode: 301 },
  { source: "/support", destination: "/help", statusCode: 301 },
  { source: "/help-center", destination: "/help", statusCode: 301 },
  { source: "/terms", destination: "/terms-and-conditions", statusCode: 301 },
  { source: "/privacy", destination: "/privacy-policy", statusCode: 301 },

  // Legacy marketplace aliases. These had no App Router route at all, so they
  // were falling through to the SPA 404 catch-all rather than resolving.
  { source: "/agency-trips", destination: "/trips", statusCode: 301 },
  { source: "/tours", destination: "/trips", statusCode: 301 },

  // Pre-cutover booking path for the signed-in ticket wallet.
  { source: "/events/my-tickets", destination: "/user/events/my-tickets", statusCode: 301 },

  // Cashfree return_url for orders created before it pointed at My Bookings.
  // Those orders stay payable for weeks, so the old address must keep working.
  { source: "/user/bookings", destination: "/user/my-bookings", statusCode: 301 },

  // Third-party compliance scanners probe `/cookie-policy`. The privacy policy
  // is the canonical home for this content. No fragment: the page currently has
  // no section anchors at all, so a `#...` target would be a dead link. Point at
  // the page root and add the anchor when the storage-disclosure section lands.
  { source: "/cookie-policy", destination: "/privacy-policy", statusCode: 301 },

  // In-app copies of public pages, retired once signed-in travellers shared the
  // public layout. Old bookmarks and links land on the public page.
  { source: "/user/community-trips", destination: "/community-trips", statusCode: 301 },
  { source: "/user/tour-operators/:slug", destination: "/tour-operators/:slug", statusCode: 301 },
];

/**
 * Baseline security headers (audit item 18).
 *
 * Only the low-risk set is enabled. A Content-Security-Policy is deliberately
 * NOT set here: checkout loads Razorpay and Cashfree SDKs, mapping loads Google
 * Maps and OpenStreetMap tiles, and auth loads Google Identity. A policy
 * authored without report-only telemetry against those flows would break
 * payments. CSP belongs in `Content-Security-Policy-Report-Only` after an
 * inventory, not in this block.
 *
 * `Permissions-Policy` grants camera and microphone to same-origin rather than
 * denying them. Both are used: `TripChat.jsx` and `VoiceTab.jsx` both call
 * `navigator.mediaDevices.getUserMedia({ audio: true })` for voice notes, so
 * `microphone=()` would break trip chat outright. `(self)` still blocks a
 * third-party page from framing the app with those devices granted.
 * `geolocation=(self)` is required by `useSmartLocation`, `SOSTab`, and the
 * live map.
 *
 * `X-Frame-Options: SAMEORIGIN` keeps the app out of third-party frames. The one
 * `<iframe>` in the codebase (`AdminAgencies.jsx`) is outgoing (embeds a third
 * party), so it is unaffected.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(self)",
  },
  ...(process.env.NODE_ENV === "production"
    ? [
      {
        key: "Cross-Origin-Opener-Policy",
        value: "same-origin-allow-popups",
      },
    ]
    : []),
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),

  // Next dev matches Origin hostnames only: no ports, and * matches exactly one label.
  // Keep the known LAN testing addresses explicit for development hot reload.
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.1.114",
    "192.168.1.9",
  ],

  // Plan §5.1 — Node runtime, NOT `output: "export"`.
  // Required for ISR, on-demand revalidation, per-request rendering,
  // middleware and server-side locale resolution. Do not add `output`.
  reactStrictMode: false,

  // The floating dev badge sits on top of the mobile bottom tab bar. Build and
  // runtime errors are still shown in development.
  devIndicators: false,

  async redirects() {
    return redirects;
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
