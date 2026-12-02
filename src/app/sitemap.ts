import type { MetadataRoute } from "next";
import { allIndiaDestinations } from "@/data/destinations.data";
import { tripsService } from "@/services/marketplace/trips.service";
import { operatorsService } from "@/services/marketplace/operators.service";
import { getExploreEvents } from "@/lib/api";
import { isActiveDeparture } from "@/lib/tripLifecycle";

const BASE_URL = "https://www.mygrouptrip.in";

/** Safely parse an ISO date string into a Date, returning undefined if missing or invalid. */
function parseValidDate(dateVal?: string | Date | null): Date | undefined {
  if (!dateVal) return undefined;
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  return isNaN(d.getTime()) ? undefined : d;
}

/**
 * Announce that a dynamic sitemap section came back empty because its data source
 * failed, naming the section so the cause is greppable in build/deploy logs.
 */
function warnSectionOffline(section: string, err: unknown): void {
  const reason = err instanceof Error ? err.message : String(err);
  console.warn(
    `[sitemap] "${section}" could not be fetched, so these URLs are missing from this ` +
    `generation: ${reason}`
  );
}

/**
 * The API client has no timeout, and `next build` fails any page that takes more than
 * 60 seconds. When the backend doesn't answer, each section gives up after this long
 * and the sitemap ships without it; ISR fills it in on the next regeneration.
 */
const SECTION_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no response within ${SECTION_TIMEOUT_MS / 1000}s`)), SECTION_TIMEOUT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * A metadata `sitemap` route is a Route Handler, and Route Handlers are cached by
 * default. Without an explicit revalidation window the XML emitted by
 * `next build` is served forever, so any trip, operator or event created after the
 * build is invisible to crawlers until the next deploy — and a build that happened
 * while the backend was unreachable would ship a sitemap with no dynamic URLs at
 * all, with nothing to heal it.
 *
 * Five minutes keeps crawlers current without turning a sitemap fetch into a
 * per-request trip to the backend: the build-time value still serves as the seed,
 * and ISR regenerates it in the background once the TTL expires.
 */
export const revalidate = 300;

/**
 * Dynamic, database-aware XML sitemap generator for MyGroupTrip.
 *
 * Rules:
 * 1. Only canonical, public, indexable URLs are included.
 * 2. Static pages OMIT `lastModified` (never fabricate freshness with `new Date()`).
 * 3. Dynamic entities use authoritative `updated_at` or `created_at` timestamps when available.
 * 4. Draft, private, unlisted, and concluded departures are strictly excluded.
 * 5. Private areas (/user/*, /admin/*), auth modals, and facet queries are excluded.
 * 6. Resilient: if the backend API is unreachable the generator still returns every
 *    static and curated destination route, so `next build` never fails on it. That
 *    fallback is logged rather than swallowed — a silently truncated sitemap is
 *    indistinguishable from a healthy one, and it is the reason a whole section of
 *    the site can go unindexed with no error anywhere.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  // ---------------------------------------------------------------------------
  // 1. Static Core, Discovery & Legal Pages (No fabricated lastModified)
  // ---------------------------------------------------------------------------
  const staticRoutes: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }> = [
      // Primary Landing & Search
      { path: "", priority: 1.0, changeFrequency: "daily" },
      { path: "/trips", priority: 0.9, changeFrequency: "daily" },
      { path: "/community-trips", priority: 0.8, changeFrequency: "daily" },
      { path: "/destinations", priority: 0.8, changeFrequency: "daily" },
      { path: "/tour-operators", priority: 0.8, changeFrequency: "daily" },
      { path: "/events", priority: 0.8, changeFrequency: "daily" },

      // Curated Theme / Category Hubs
      { path: "/group-tours", priority: 0.8, changeFrequency: "daily" },
      { path: "/holiday-packages", priority: 0.8, changeFrequency: "daily" },
      { path: "/weekend-trips", priority: 0.8, changeFrequency: "daily" },
      { path: "/trekking-trips", priority: 0.8, changeFrequency: "daily" },
      { path: "/adventure-trips", priority: 0.8, changeFrequency: "daily" },
      { path: "/road-trips", priority: 0.8, changeFrequency: "daily" },

      // Group Travel Editorial Guides (Blog V1)
      { path: "/blog", priority: 0.8, changeFrequency: "weekly" },
      { path: "/blog/group-trips-from-bangalore", priority: 0.7, changeFrequency: "monthly" },
      { path: "/blog/bangalore-to-goa-group-trip", priority: 0.7, changeFrequency: "monthly" },
      { path: "/blog/how-to-plan-a-group-trip", priority: 0.7, changeFrequency: "monthly" },
      { path: "/blog/how-community-trips-work", priority: 0.7, changeFrequency: "monthly" },

      // Brand, Support & Trust
      { path: "/about-us", priority: 0.6, changeFrequency: "monthly" },
      { path: "/help", priority: 0.6, changeFrequency: "weekly" },

      // Legal Compliance & Marketplace Policies
      { path: "/terms-and-conditions", priority: 0.5, changeFrequency: "monthly" },
      { path: "/privacy-policy", priority: 0.5, changeFrequency: "monthly" },
      { path: "/cancellation-and-refund-policy", priority: 0.5, changeFrequency: "monthly" },
      { path: "/payment-and-booking-policy", priority: 0.5, changeFrequency: "monthly" },
      { path: "/operator-terms", priority: 0.5, changeFrequency: "monthly" },
      { path: "/community-guidelines", priority: 0.5, changeFrequency: "monthly" },
      { path: "/data-deletion", priority: 0.5, changeFrequency: "monthly" },
    ];

  for (const route of staticRoutes) {
    entries.push({
      url: `${BASE_URL}${route.path}`,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Curated Destinations
  // ---------------------------------------------------------------------------
  for (const slug of Object.keys(allIndiaDestinations)) {
    entries.push({
      url: `${BASE_URL}/destinations/${slug}`,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  const [operatorTripsResult, communityTripsResult, operatorsResult, eventsResult] = await Promise.allSettled([
    withTimeout(tripsService.fetchTourOperatorTrips()),
    withTimeout(tripsService.fetchCommunityTrips()),
    withTimeout(operatorsService.fetchTourOperators()),
    withTimeout(getExploreEvents()),
  ]);

  // ---------------------------------------------------------------------------
  // 3. Dynamic Commercial Trips (Tour Operators)
  // ---------------------------------------------------------------------------
  try {
    if (operatorTripsResult.status === "rejected") throw operatorTripsResult.reason;
    const operatorTrips = operatorTripsResult.value;
    for (const trip of operatorTrips) {
      if (!isActiveDeparture(trip)) continue;
      const opSlug = trip.operator_slug;
      const tripSlug = trip.slug || trip.trip_id;
      if (!opSlug || !tripSlug) continue;

      const updated = parseValidDate(trip.updated_at || trip.created_at);

      entries.push({
        url: `${BASE_URL}/${opSlug}/${tripSlug}`,
        ...(updated ? { lastModified: updated } : {}),
        changeFrequency: "daily",
        priority: 0.9,
      });
    }
  } catch (err) {
    warnSectionOffline("Tour Packages", err);
  }

  // ---------------------------------------------------------------------------
  // 4. Dynamic Community Trips
  // ---------------------------------------------------------------------------
  try {
    if (communityTripsResult.status === "rejected") throw communityTripsResult.reason;
    const communityTrips = communityTripsResult.value;
    for (const trip of communityTrips) {
      if (!isActiveDeparture(trip)) continue;
      if (trip.visibility === "private" || trip.visibility === "unlisted") continue;
      const slug = trip.slug || trip.trip_id;
      if (!slug) continue;

      const updated = parseValidDate(trip.updated_at || trip.created_at);

      entries.push({
        url: `${BASE_URL}/community-trips/${slug}`,
        ...(updated ? { lastModified: updated } : {}),
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  } catch (err) {
    warnSectionOffline("community trips", err);
  }

  // ---------------------------------------------------------------------------
  // 5. Verified Tour Operator Profiles
  // ---------------------------------------------------------------------------
  try {
    if (operatorsResult.status === "rejected") throw operatorsResult.reason;
    const operators = operatorsResult.value;
    for (const op of operators) {
      if (!op.slug) continue;
      // Only approved or verified operators have indexable profile pages
      if (!op.is_verified) continue;

      const updated = parseValidDate(op.updated_at || (op as any).created_at);

      entries.push({
        url: `${BASE_URL}/tour-operators/${op.slug}`,
        ...(updated ? { lastModified: updated } : {}),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch (err) {
    warnSectionOffline("verified operator profiles", err);
  }

  // ---------------------------------------------------------------------------
  // 6. Published Public Events
  // ---------------------------------------------------------------------------
  try {
    if (eventsResult.status === "rejected") throw eventsResult.reason;
    const eventsData = eventsResult.value;
    const eventList = Array.isArray(eventsData) ? eventsData : (eventsData?.events || eventsData?.items || []);
    for (const evt of eventList) {
      if (evt.is_published === false || evt.status === "CANCELLED") continue;
      const eventId = evt.id || evt.event_id;
      if (!eventId) continue;

      const updated = parseValidDate(evt.updated_at || evt.created_at);

      entries.push({
        url: `${BASE_URL}/events/${eventId}`,
        ...(updated ? { lastModified: updated } : {}),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch (err) {
    warnSectionOffline("public events", err);
  }

  return entries;
}
