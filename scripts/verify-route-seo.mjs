#!/usr/bin/env node
/**
 * SEO parity gate for converted App Router routes (plan §8 / Phase 4).
 *
 * Fetches a running server and asserts that the <head> emitted by the initial
 * HTML response matches the contract that `scripts/prerender-seo-routes.js` used
 * to write into `dist/` on the Vite build. Only crawlers-visible output is
 * checked: everything here must be present in the raw HTTP response, not
 * injected after hydration. That is the whole point of the migration, and it is
 * the one thing a Playwright test cannot prove.
 *
 * Usage:
 *   node scripts/verify-route-seo.mjs                    # verify every known route
 *   node scripts/verify-route-seo.mjs --route=/         # one route
 *   node scripts/verify-route-seo.mjs --base=http://localhost:3001
 *
 * Exit code 0 = parity, 1 = one or more mismatches.
 */

import http from "node:http";

const args = process.argv.slice(2);
const argOf = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const BASE = argOf("base", process.env.SEO_VERIFY_BASE || "http://localhost:3000").replace(/\/$/, "");
const ONLY = argOf("route", null);
const WITH_STAGING = args.includes("--staging");

/**
 * Expected head for each converted route.
 *
 * `canonicalSlashInsensitive` exists because Next normalises
 * `alternates.canonical` against `trailingSlash: false` and emits the root as
 * `https://www.mygrouptrip.in`, whereas the legacy prerender hard-coded
 * `BASE_URL + "/"` and emitted `https://www.mygrouptrip.in/`.
 *
 * Google treats the two as the same URL, and the emitted form is the one the
 * server actually answers 200 on (the trailing-slash form 308s), so a
 * canonical that pointed at the redirect was the weaker of the two. We keep
 * Next's normalisation and assert equivalence rather than chasing a byte-identical
 * string that would be worse for SEO. See README "Known intentional deviations".
 */
const ROUTES = {
  "/": {
    canonicalSlashInsensitive: true,
    expect: {
      title: "MyGroupTrip | Discover, Plan & Book a Group Trip",
      description:
        "Looking to plan or join a group trip? MyGroupTrip (My Group Trip) is a group travel platform for discovering, planning, booking, and experiencing trips together. Explore verified trips from tour operators, create or join community trips, and use tools to plan and coordinate your journey with your group.",
      keywords:
        "a group trip, group trips, mygrouptrip, my group trip, travel marketplace, tour operators india, wanderon alternative, thrillophilia alternative, capture a trip alternative, justwravel alternative, makemytrip group tours, makemytrip holiday packages alternative, easemytrip tour packages alternative, tripoto group trips, community trips, weekend trips, trekking trips, adventure travel, group tour packages in india",
      canonical: "https://www.mygrouptrip.in/",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/",
        "x-default": "https://www.mygrouptrip.in/",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["Organization", "WebSite", "WebApplication", "WebPage"],
    },
  },

  /**
   * `/destinations` — plan §8, second converted surface.
   *
   * Two deliberate differences from what the legacy prerender wrote, both
   * recorded here so they are not mistaken for drift:
   *   - no `keywords` meta. The legacy prerender only emitted keywords when the
   *     route config supplied them, and this route never did, so parity means
   *     still not emitting it. The check is skipped by omitting the key.
   *   - `twitter:card` is present. Legacy emitted twitter:title/description/image
   *     and twitter:url but no card type, leaving X to infer one. We emit
   *     `summary_large_image`, which is the same value Home uses and what the
   *     runtime `SEOHead` was already setting after hydration.
   */
  "/destinations": {
    canonicalSlashInsensitive: true,
    expect: {
      title: "Destinations Directory — Top Group Trip Circuits | MyGroupTrip",
      description:
        "Explore top travel destinations and group circuits across India. From Goa beaches to Ladakh passes and Spiti expeditions, find trips on MyGroupTrip.",
      canonical: "https://www.mygrouptrip.in/destinations",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/destinations",
        "x-default": "https://www.mygrouptrip.in/destinations",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/destinations",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/destinations",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },

  /**
   * `/destinations/[destination]` — plan §8, third converted surface.
   *
   * Two of the 14 prerendered destinations are asserted. All 14 come from the
   * same `generateDestinationMetadata()` call, so a second and a far-flung
   * region are enough to catch a generator regression without turning this file
   * into a second copy of `destinations.data.ts`.
   *
   * Three things here are deliberate, not drift:
   *   - no `keywords` meta. The generator never sets `keywords` for a
   *     destination, so parity means still not emitting it.
   *   - `og:type` is `place`. Next's `openGraph` union has no `place` variant,
   *     so the route omits the typed key and renders `<meta property="og:type">`
   *     from the server component. Asserted here so a future edit that starts
   *     letting Next write the key cannot quietly downgrade this to `website`
   *     or emit it twice.
   *   - `og:image` is the default brand image, NOT the destination cover.
   *     `generateDestinationMetadata` reads `destination.image`, but
   *     `DestinationInfo` has no such field — the data uses `cover` — so the
   *     generator always falls through to `SEO_CONFIG.defaultOgImage`. This is
   *     a known bug, encoded as-is so the gate stays honest; fixing it will
   *     deliberately fail this assertion.
   */
  "/destinations/goa": {
    expect: {
      title: "Goa Group Trips & Travel Guide | MyGroupTrip",
      description:
        "Discover group trips, tours, top attractions, and travel itineraries to Goa, West Coast. Join other travelers on MyGroupTrip.",
      canonical: "https://www.mygrouptrip.in/destinations/goa",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/destinations/goa",
        "x-default": "https://www.mygrouptrip.in/destinations/goa",
      },
      ogType: "place",
      ogUrl: "https://www.mygrouptrip.in/destinations/goa",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/destinations/goa",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["Organization", "WebSite", "CollectionPage", "BreadcrumbList", "TouristDestination"],
    },
  },

  "/destinations/ladakh": {
    expect: {
      title: "Ladakh Group Trips & Travel Guide | MyGroupTrip",
      description:
        "Discover group trips, tours, top attractions, and travel itineraries to Ladakh, Union Territory. Join other travelers on MyGroupTrip.",
      canonical: "https://www.mygrouptrip.in/destinations/ladakh",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/destinations/ladakh",
        "x-default": "https://www.mygrouptrip.in/destinations/ladakh",
      },
      ogType: "place",
      ogUrl: "https://www.mygrouptrip.in/destinations/ladakh",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/destinations/ladakh",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["Organization", "WebSite", "CollectionPage", "BreadcrumbList", "TouristDestination"],
    },
  },

  /**
   * `/community-trips` — plan §8, fourth converted surface.
   *
   * Same shape as the directory: no `keywords` (the screen never passed one),
   * `og:type` is `website` (SEOHead's default, which this screen relied on), and
   * the trip grid is fetched in the browser so nothing here depends on live
   * data. `canonicalSlashInsensitive` is not needed — a non-root path does not
   * differ under Next's `trailingSlash: false` normalisation.
   */
  "/community-trips": {
    expect: {
      title: "Community Trips & Group Travel | Join Trips | MyGroupTrip",
      description:
        "Discover and join community-hosted group trips. Connect with travel companions, coordinate itineraries, and explore destinations together on MyGroupTrip.",
      canonical: "https://www.mygrouptrip.in/community-trips",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/community-trips",
        "x-default": "https://www.mygrouptrip.in/community-trips",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/community-trips",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/community-trips",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },

  /**
   * Static public pages — the About / Help / policy batch.
   *
   * Every entry here is asserted against values written out by hand rather than
   * imported from `src/lib/seo/staticPages.ts`. That duplication is the point: if
   * the gate read the same registry the routes build their metadata from, a typo
   * in the registry would satisfy the gate and ship. Here the expected values are
   * an independent oracle, transcribed from the `SEOHead` props the screens
   * carried before conversion.
   *
   * All eight share one shape, asserted uniformly:
   *   - no `keywords` meta, because no screen passed one (parity = still absent);
   *   - `og:type` `website`, which was `SEOHead`'s default;
   *   - `jsonLdTypes` `WebPage` + `BreadcrumbList` from `<StaticPageJsonLd />`;
   *   - indexable in production, noindex on staging (see `verify:seo --staging`).
   */
  "/about-us": {
    expect: {
      title: 'About Us — Our Mission & Story | MyGroupTrip',
      description: "Learn about MyGroupTrip, India's group travel platform empowering travelers to discover, plan, book, and experience journeys together.",
      canonical: "https://www.mygrouptrip.in/about-us",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/about-us",
        "x-default": "https://www.mygrouptrip.in/about-us",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/about-us",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/about-us",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/help": {
    expect: {
      title: 'Help Center & FAQ | MyGroupTrip Support',
      description: 'Find answers to frequently asked questions about booking group trips, payments, cancellations, tour operators, and group coordination on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/help",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/help",
        "x-default": "https://www.mygrouptrip.in/help",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/help",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/help",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/terms-and-conditions": {
    expect: {
      title: 'Terms & Conditions | MyGroupTrip',
      description: 'Review the official terms of service and user agreements governing the use of the MyGroupTrip group travel platform.',
      canonical: "https://www.mygrouptrip.in/terms-and-conditions",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/terms-and-conditions",
        "x-default": "https://www.mygrouptrip.in/terms-and-conditions",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/terms-and-conditions",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/terms-and-conditions",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/privacy-policy": {
    expect: {
      title: 'Privacy Policy | MyGroupTrip',
      description: 'Read the MyGroupTrip privacy policy detailing how your personal data, booking details, and privacy are collected, protected, and used.',
      canonical: "https://www.mygrouptrip.in/privacy-policy",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/privacy-policy",
        "x-default": "https://www.mygrouptrip.in/privacy-policy",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/privacy-policy",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/privacy-policy",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/cancellation-and-refund-policy": {
    expect: {
      title: 'Cancellation & Refund Policy | MyGroupTrip',
      description: 'Understand the cancellation timelines, refund processing rules, and operator dispute handling policies on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/cancellation-and-refund-policy",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/cancellation-and-refund-policy",
        "x-default": "https://www.mygrouptrip.in/cancellation-and-refund-policy",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/cancellation-and-refund-policy",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/cancellation-and-refund-policy",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/payment-and-booking-policy": {
    expect: {
      title: 'Payment & Booking Policy | MyGroupTrip',
      description: 'Information about payment methods, booking confirmations, deposit structures, and policies on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/payment-and-booking-policy",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/payment-and-booking-policy",
        "x-default": "https://www.mygrouptrip.in/payment-and-booking-policy",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/payment-and-booking-policy",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/payment-and-booking-policy",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/operator-terms": {
    expect: {
      title: 'Tour Operator & Host Terms | MyGroupTrip',
      description: 'Terms, listing guidelines, and payout structures for tour operators, travel agencies, and trip leaders on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/operator-terms",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/operator-terms",
        "x-default": "https://www.mygrouptrip.in/operator-terms",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/operator-terms",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/operator-terms",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/community-guidelines": {
    expect: {
      title: 'Community Guidelines | Safe & Respectful Travel | MyGroupTrip',
      description: 'Our community code of conduct ensuring inclusive and respectful group travel experiences for all adventurers on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/community-guidelines",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/community-guidelines",
        "x-default": "https://www.mygrouptrip.in/community-guidelines",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/community-guidelines",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/community-guidelines",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },

  /**
   * Public directory routes — the trips/operator explore pages and the
   * high-intent category landings.
   *
   * Titles and descriptions are transcribed from what each screen passed to
   * `<SEOHead>` before conversion, NOT from `POPULAR_CATEGORIES` or the page
   * modules. That distinction is the whole reason these entries exist: an
   * earlier revision of the migration "improved" the `/trips` and
   * `/tour-operators` copy while moving them, which silently rewrote the
   * title and description of two indexed pages. A gate that read the same
   * source the route reads would have passed that change.
   *
   * All five assert uniformly:
   *   - no `keywords` meta — none of these screens passed one;
   *   - `og:type` `website`, the `SEOHead` default;
   *   - the full robots directive set, which the earlier revision dropped to a
   *     bare `index, follow` on two of them;
   *   - WebPage + BreadcrumbList JSON-LD, in place of the CollectionPage +
   *     ItemList graph the screens built from client-fetched data. See
   *     `src/app/directory-head.tsx` for why that trade was made.
   */
  "/trips": {
    expect: {
      title: 'Discover Trips — Group Tours & Departures | MyGroupTrip',
      description: 'Explore upcoming group trips and tours from verified operators and travel hosts. Filter by destination, trip style, or dates and book your spot on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/trips",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/trips",
        "x-default": "https://www.mygrouptrip.in/trips",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/trips",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/trips",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/tour-operators": {
    expect: {
      title: 'Tour Operators & Travel Agencies Directory | MyGroupTrip',
      description: 'Browse registered tour operators and travel agencies. Explore curated group departures, compare itineraries, and connect directly with organizers on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/tour-operators",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/tour-operators",
        "x-default": "https://www.mygrouptrip.in/tour-operators",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/tour-operators",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/tour-operators",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  /**
   * `/group-tours` — keyword set replaced with the researched
   * "Group Tour Packages" list (99 IND terms, see `src/lib/seo/keywords.ts`).
   *
   * Recorded deviation from the legacy contract, not drift: the legacy prerender
   * emitted no `keywords` tag here, and the registry's keyword string was dead.
   * It is now published, so this route intentionally has a tag the others in
   * the batch do not. `keywords` is omitted from `expect` because transcribing
   * 99 terms would make the oracle a second copy of the data; the head terms are
   * pinned via `keywordsMustInclude` instead.
   */
  "/group-tours": {
    keywordsMustInclude: ["group tour packages", "group travel packages", "group tour packages in india"],
    expect: {
      title: 'Group Tours & Departures | Discover & Book | MyGroupTrip',
      description: 'Discover upcoming group tours, departures, and travel itineraries across Destinations on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/group-tours",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/group-tours",
        "x-default": "https://www.mygrouptrip.in/group-tours",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/group-tours",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/group-tours",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/holiday-packages": {
    keywordsMustInclude: ["tour packages", "holiday packages", "holiday packages in india"],
    expect: {
      title: "Holiday Packages & Tour Packages | Domestic & International | MyGroupTrip",
      description:
        "Browse holiday packages, tour packages and vacation deals across India and international destinations. Compare group departures and book with MyGroupTrip.",
      canonical: "https://www.mygrouptrip.in/holiday-packages",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/holiday-packages",
        "x-default": "https://www.mygrouptrip.in/holiday-packages",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/holiday-packages",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/holiday-packages",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },

  "/weekend-trips": {
    keywordsMustInclude: ["weekend trips", "weekend getaways"],
    expect: {
      title: 'Weekend Trips & Short Group Getaways | MyGroupTrip',
      description: 'Discover weekend group trips, short getaways, and departures across Destinations on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/weekend-trips",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/weekend-trips",
        "x-default": "https://www.mygrouptrip.in/weekend-trips",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/weekend-trips",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/weekend-trips",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
  "/trekking-trips": {
    keywordsMustInclude: ["trekking trips", "group treks"],
    expect: {
      title: 'Trekking Trips & Mountain Expeditions | Group Treks | MyGroupTrip',
      description: 'Explore mountain trekking routes, trails, and group hiking departures across India on MyGroupTrip.',
      canonical: "https://www.mygrouptrip.in/trekking-trips",
      hreflang: {
        "en-IN": "https://www.mygrouptrip.in/trekking-trips",
        "x-default": "https://www.mygrouptrip.in/trekking-trips",
      },
      ogType: "website",
      ogUrl: "https://www.mygrouptrip.in/trekking-trips",
      ogSiteName: "MyGroupTrip",
      ogImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      twitterCard: "summary_large_image",
      twitterUrl: "https://www.mygrouptrip.in/trekking-trips",
      twitterImage: "https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2",
      robotsDirectives: ["index", "follow", "max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"],
      jsonLdTypes: ["WebPage", "BreadcrumbList"],
    },
  },
};

const decode = (s = "") =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");

function parseHead(html) {
  const head = html.split("</head>")[0] || html;
  const attr = (tag, name) => {
    const m = tag.match(new RegExp(`${name}=["']([^"']*)["']`, "i"));
    return m ? decode(m[1]) : null;
  };
  const all = head.match(/<(?:meta|link|title)\b[^>]*>/gi) || [];

  const meta = {};
  for (const tag of all) {
    const key = attr(tag, "name") || attr(tag, "property") || attr(tag, "rel");
    if (key) meta[key.toLowerCase()] = attr(tag, "content") ?? attr(tag, "href");
  }

  const titleTag = (head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
  const hreflang = {};
  for (const tag of all) {
    if (!/rel=["']alternate["']/i.test(tag)) continue;
    // Next serialises the attribute as `hrefLang`; HTML attribute names are
    // case-insensitive so both spellings mean hreflang to any parser.
    const lang = attr(tag, "hreflang");
    if (lang) hreflang[lang] = attr(tag, "href");
  }

  // JSON-LD is scanned from the whole document, not just <head>: Google's parser
  // reads structured data anywhere in the page, and our server components emit
  // the <script> tags in the body.
  const jsonLd = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map((m) => {
      try {
        return JSON.parse(m[1]);
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  return {
    title: titleTag ? decode(titleTag.trim()) : null,
    description: meta.description,
    keywords: meta.keywords,
    robots: meta.robots,
    canonical: meta.canonical,
    hreflang,
    ogType: meta["og:type"],
    ogUrl: meta["og:url"],
    ogSiteName: meta["og:site_name"],
    ogImage: meta["og:image"],
    twitterCard: meta["twitter:card"],
    twitterUrl: meta["twitter:url"],
    twitterImage: meta["twitter:image"],
    jsonLd,
  };
}

const canon = (u) => (u || "").replace(/\/+$/, "");
const sameUrl = (a, b) => canon(a) === canon(b);

/**
 * Runtime staging check.
 *
 * Uses node:http rather than fetch because `Host` is a forbidden header in the
 * fetch spec — undici silently drops it, which would make every request look
 * like production and let a broken middleware pass. The point of the check is to
 * confirm the Host header actually reaches middleware.
 */
function requestWithHost(path, host) {
  return new Promise((resolve, reject) => {
    const { hostname, port } = new URL(BASE);
    const req = http.request(
      { hostname, port: port || 80, path, method: "GET", headers: { host } },
      (res) => {
        res.resume();
        res.on("end", () => resolve(res));
      }
    );
    req.on("error", reject);
    req.end();
  });
}

async function checkStaging() {
  const EXPECTED = "noindex, nofollow, noarchive, nosnippet";
  console.log("\nStaging anti-indexing (middleware.ts)");
  let bad = 0;

  const staging = await requestWithHost("/", "staging.mygrouptrip.in");
  const got = staging.headers["x-robots-tag"];
  const okStaging = got === EXPECTED;
  if (!okStaging) bad++;
  console.log(`  ${okStaging ? "✓" : "✗"} staging.mygrouptrip.in -> X-Robots-Tag: ${got || "(absent)"}`);

  // The production host must stay fully indexable: a middleware that leaked
  // noindex onto prod would be a far worse outage than a missing staging guard.
  const prod = await requestWithHost("/", "www.mygrouptrip.in");
  const okProd = prod.headers["x-robots-tag"] === undefined;
  if (!okProd) bad++;
  console.log(
    `  ${okProd ? "✓" : "✗"} www.mygrouptrip.in     -> X-Robots-Tag: ${prod.headers["x-robots-tag"] || "(absent, correct)"}`
  );

  // Host header with an explicit port must still be matched.
  const withPort = await requestWithHost("/", "staging.mygrouptrip.in:443");
  const okPort = withPort.headers["x-robots-tag"] === EXPECTED;
  if (!okPort) bad++;
  console.log(`  ${okPort ? "✓" : "✗"} staging host with :443 port -> X-Robots-Tag: ${withPort.headers["x-robots-tag"] || "(absent)"}`);

  return bad;
}

function check(route, cfg, head) {
  const e = cfg.expect;
  const results = [];
  const add = (name, actual, expected, opts = {}) => {
    let ok;
    if (Array.isArray(expected)) {
      const got = new Set((actual || "").split(",").map((s) => s.trim()).filter(Boolean));
      // robots is a directive set: order is irrelevant, so compare as sets.
      ok = expected.length === got.size && expected.every((x) => got.has(x));
    } else if (opts.url) {
      ok = sameUrl(actual, expected);
    } else {
      ok = actual === expected;
    }
    results.push({ name, ok, actual, expected });
  };

  add("title", head.title, e.title);
  add("description", head.description, e.description);
  // Omitted from `expect` means "the legacy route emitted no keywords meta";
  // asserting an empty string instead would pass on a stray tag.
  if (e.keywords !== undefined) add("keywords", head.keywords, e.keywords);
  // For the category routes the keyword set is ~95-100 terms, so the oracle
  // pins the head terms instead of transcribing the whole string. This is
  // deliberately weaker than an exact match: it cannot catch a reordered or
  // dropped long-tail term. It exists because the alternative is no assertion
  // at all — `POPULAR_CATEGORIES.keywords` was silently dead for every category
  // route until the `DirectoryPage.keywords` plumbing was added, and nothing in
  // the suite noticed. Use `keywords` (exact) for short sets.
  for (const want of cfg.keywordsMustInclude || []) {
    results.push({
      name: `meta keywords includes "${want}"`,
      ok: (head.keywords || "").toLowerCase().includes(want.toLowerCase()),
      actual: head.keywords ? `${head.keywords.split(",").length} terms` : "(none)",
      expected: want,
    });
  }
  add("canonical", head.canonical, e.canonical, { url: cfg.canonicalSlashInsensitive !== false });
  add("og:url", head.ogUrl, e.ogUrl, { url: cfg.canonicalSlashInsensitive !== false });
  add("og:type", head.ogType, e.ogType);
  add("og:site_name", head.ogSiteName, e.ogSiteName);
  add("og:image", head.ogImage, e.ogImage);
  add("twitter:card", head.twitterCard, e.twitterCard);
  add("twitter:image", head.twitterImage, e.twitterImage);
  if (e.twitterUrl) add("twitter:url", head.twitterUrl, e.twitterUrl, { url: true });

  if (e.robotsDirectives) add("robots", head.robots, e.robotsDirectives);

  for (const [lang, href] of Object.entries(e.hreflang || {})) {
    add(`hreflang[${lang}]`, head.hreflang[lang], href, { url: true });
  }

  // The generators emit a single {"@context","@graph":[...]} document per page
  // (matching what the legacy prerender injected), so @graph has to be
  // unwrapped before @type can be read. Top-level arrays and bare nodes are
  // accepted too, so a future route can use either shape.
  const nodes = head.jsonLd.flatMap((n) => {
    if (Array.isArray(n)) return n;
    if (n && Array.isArray(n["@graph"])) return n["@graph"];
    return [n];
  });
  const types = nodes.map((n) => n && n["@type"]).filter(Boolean);
  for (const want of e.jsonLdTypes || []) {
    results.push({
      name: `json-ld @type=${want}`,
      ok: types.includes(want),
      actual: types.join(", ") || "(none)",
      expected: want,
    });
  }

  return results;
}

let failed = 0;
let checked = 0;

for (const [route, cfg] of Object.entries(ROUTES)) {
  if (ONLY && route !== ONLY) continue;
  checked++;

  let html;
  try {
    const res = await fetch(BASE + route, { redirect: "manual" });
    if (res.status >= 400) {
      console.error(`\n✗ ${route} — HTTP ${res.status}`);
      failed++;
      continue;
    }
    html = await res.text();
  } catch (err) {
    console.error(`\n✗ ${route} — request failed: ${err.message}`);
    console.error(`  Is the server running? Try: npm run build && npm run start`);
    failed++;
    continue;
  }

  const results = check(route, cfg, parseHead(html));
  const bad = results.filter((r) => !r.ok);
  console.log(`\n${bad.length ? "✗" : "✓"} ${route}  (${results.length - bad.length}/${results.length} checks)`);
  for (const r of results) {
    if (r.ok) continue;
    failed++;
    console.log(`    ${r.name}`);
    console.log(`      expected: ${r.expected}`);
    console.log(`      actual:   ${r.actual}`);
  }
}

if (WITH_STAGING) failed += await checkStaging();

console.log(
  failed
    ? `\n${failed} mismatch(es) across ${checked} route(s).`
    : `\nAll ${checked} route(s) match the legacy prerender contract.`
);
process.exit(failed ? 1 : 0);
