/**
 * SEO registry for the static, content-only public pages.
 *
 * ## Why a registry instead of literals in each `page.tsx`
 *
 * Every one of these screens already carried a full `<SEOHead>` config (title,
 * description, canonical, JSON-LD) that the client rendered after hydration.
 * Moving the head to the server means that config has to exist in
 * `generateMetadata` too, and transcribing it by hand into eight `page.tsx`
 * files is exactly how the two copies drift.
 *
 * So the values live here once, transcribed verbatim from the screens' existing
 * `SEOHead` props, and the screens keep rendering their own copy for the legacy
 * path. `scripts/verify-route-seo.mjs` asserts the served head matches this
 * table, so a typo here fails the gate rather than shipping.
 *
 * ## Canonical URLs
 *
 * The screens hardcode `https://www.mygrouptrip.in/<path>`. The server routes
 * build theirs with `buildCanonicalUrl(path)` instead, which honours
 * `SEO_CONFIG.baseUrl` and therefore tracks the staging host. Same URL in
 * production; correct in staging, which the hardcoded form got wrong.
 *
 * ## Adding a page
 *
 * Add an entry, then a `page.tsx` that calls `buildStaticPageMetadata`. The
 * parity gate in `verify-route-seo.mjs` must be updated in the same commit —
 * it enumerates the routes it checks, and a new page that is not listed will not
 * be covered.
 */
export type StaticPageSeo = {
  /** URL path, e.g. "/about-us". Also the canonical path. */
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /**
   * Crumb label for the BreadcrumbList. Defaults to `title` minus the
   * " | MyGroupTrip" suffix when omitted.
   */
  readonly breadcrumb?: string;
};

export const STATIC_PAGES = {
  "/about-us": {
    path: "/about-us",
    title: "About Us — Our Mission & Story | MyGroupTrip",
    description:
      "Learn about MyGroupTrip, India's group travel platform empowering travelers to discover, plan, book, and experience journeys together.",
    breadcrumb: "About Us",
  },
  "/help": {
    path: "/help",
    title: "Help Center & FAQ | MyGroupTrip Support",
    description:
      "Find answers to frequently asked questions about booking group trips, payments, cancellations, tour operators, and group coordination on MyGroupTrip.",
    breadcrumb: "Help Center",
  },
  "/terms-and-conditions": {
    path: "/terms-and-conditions",
    title: "Terms & Conditions | MyGroupTrip",
    description:
      "Review the official terms of service and user agreements governing the use of the MyGroupTrip group travel platform.",
    breadcrumb: "Terms & Conditions",
  },
  "/privacy-policy": {
    path: "/privacy-policy",
    title: "Privacy Policy | MyGroupTrip",
    description:
      "Read the MyGroupTrip privacy policy detailing how your personal data, booking details, and privacy are collected, protected, and used.",
    breadcrumb: "Privacy Policy",
  },
  "/cancellation-and-refund-policy": {
    path: "/cancellation-and-refund-policy",
    title: "Cancellation & Refund Policy | MyGroupTrip",
    description:
      "Understand the cancellation timelines, refund processing rules, and operator dispute handling policies on MyGroupTrip.",
    breadcrumb: "Cancellation & Refund Policy",
  },
  "/payment-and-booking-policy": {
    path: "/payment-and-booking-policy",
    title: "Payment & Booking Policy | MyGroupTrip",
    description:
      "How prices, taxes, payments, booking confirmations and failed or duplicate payments work on MyGroupTrip.",
    breadcrumb: "Payment & Booking Policy",
  },
  "/operator-terms": {
    path: "/operator-terms",
    title: "Tour Operator & Host Terms | MyGroupTrip",
    description:
      "Terms for tour operators, travel agencies and trip organisers on MyGroupTrip: verification, listings, safety, cancellations, payments and responsibilities.",
    breadcrumb: "Tour Operator & Host Terms",
  },
  "/community-guidelines": {
    path: "/community-guidelines",
    title: "Community Guidelines | Safe & Respectful Travel | MyGroupTrip",
    description:
      "Our community code of conduct ensuring inclusive and respectful group travel experiences for all adventurers on MyGroupTrip.",
    breadcrumb: "Community Guidelines",
  },
} as const satisfies Record<string, StaticPageSeo>;

export type StaticPagePath = keyof typeof STATIC_PAGES;
