import { SEO_CONFIG } from "./seoConfig";
import { buildCanonicalUrl, shouldNoindexPage } from "./canonicalUtils";
import { GROUP_TOUR_PACKAGES_META, HOLIDAY_PACKAGES_META } from "./keywords";
import {
  generateHomeSchema,
  generateTripSchema,
  generateDestinationSchema,
  generateAgencySchema,
  generateCollectionSchema,
  generateEventSchema,
  FAQItem,
} from "./schemaGenerators";

export interface SEOMetadata {
  title: string;
  description: string;
  canonical: string;
  keywords?: string;
  ogType?: string;
  ogImage?: string;
  noindex?: boolean;
  schema?: any;
}

export interface CategorySEOConfig {
  slug: string;
  path: string;
  name: string;
  headline: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  filterType?: string;
  faqs: FAQItem[];
}

export const POPULAR_CATEGORIES: Record<string, CategorySEOConfig> = {
  "group-tours": {
    slug: "group-tours",
    path: "/group-tours",
    name: "Group Tours",
    headline: "Discover & Join Curated Group Tours",
    metaTitle: "Group Tours & Departures | Discover & Book | MyGroupTrip",
    metaDescription:
      "Discover upcoming group tours, departures, and travel itineraries across Destinations on MyGroupTrip.",
    keywords: GROUP_TOUR_PACKAGES_META,
    faqs: [],
  },
  "holiday-packages": {
    slug: "holiday-packages",
    path: "/holiday-packages",
    name: "Holiday Packages",
    headline: "Holiday & Tour Packages, India & Abroad",
    metaTitle: "Holiday Packages & Tour Packages | Domestic & International | MyGroupTrip",
    metaDescription:
      "Browse holiday packages, tour packages and vacation deals across India and international destinations. Compare group departures and book with MyGroupTrip.",
    keywords: HOLIDAY_PACKAGES_META,
    // No `filterType`: this is the widest intent on the site, so the landing
    // deliberately shows every active departure rather than one slice. Adding a
    // filter here would silently hide inventory from the highest-volume terms.
    faqs: [],
  },
  "weekend-trips": {
    slug: "weekend-trips",
    path: "/weekend-trips",
    name: "Weekend Trips",
    headline: "Weekend Getaways & Group Escapes",
    metaTitle: "Weekend Trips & Short Group Getaways | MyGroupTrip",
    metaDescription:
      "Discover weekend group trips, short getaways, and departures across Destinations on MyGroupTrip.",
    keywords: "weekend trips, weekend getaways, short group tours, weekend treks, 2 day trips",
    filterType: "weekend",
    faqs: [],
  },
  "trekking-trips": {
    slug: "trekking-trips",
    path: "/trekking-trips",
    name: "Trekking & Mountain Expeditions",
    headline: "Himalayan & Mountain Trekking Groups",
    metaTitle: "Trekking Trips & Mountain Expeditions | Group Treks | MyGroupTrip",
    metaDescription:
      "Explore mountain trekking routes, trails, and group hiking departures across India on MyGroupTrip.",
    keywords: "trekking trips, group treks, Himalayan treks, mountain hiking groups, weekend treks",
    filterType: "trek",
    faqs: [],
  },
  "adventure-trips": {
    slug: "adventure-trips",
    path: "/adventure-trips",
    name: "Adventure Trips",
    headline: "Thrill-Seeking Adventure Group Expeditions",
    metaTitle: "Adventure Trips & Expeditions | MyGroupTrip Marketplace",
    metaDescription:
      "Explore adventure group departures, river rafting, safaris, and outdoor expeditions across India on MyGroupTrip.",
    keywords: "adventure trips, rafting expeditions, paragliding tours, adventure travel marketplace, group adventures",
    faqs: [],
  },
  "road-trips": {
    slug: "road-trips",
    path: "/road-trips",
    name: "Road Trips & Expeditions",
    headline: "Scenic Road Trips & Vehicle Convoys",
    metaTitle: "Road Trips & Overland Group Expeditions | MyGroupTrip",
    metaDescription:
      "Explore road trip departures, scenic highway circuits, and overland group journeys across India on MyGroupTrip.",
    keywords: "road trips, group road trip, overland expedition, SUV convoy trips, scenic drive tours",
    filterType: "roadtrip",
    faqs: [],
  },
};

/**
 * Metadata generator for Homepage
 */
export function generateHomeMetadata(): SEOMetadata {
  const canonical = SEO_CONFIG.baseUrl;
  return {
    title: SEO_CONFIG.brand.primaryTitle || "MyGroupTrip | Discover, Plan & Book a Group Trip",
    description:
      SEO_CONFIG.brand.positioning ||
      "Looking to plan or join a group trip? MyGroupTrip (My Group Trip) is a group travel platform for discovering, planning, booking, and experiencing trips together. Explore verified trips from tour operators, create or join community trips, and travel together.",
    canonical,
    keywords:
      SEO_CONFIG.keywords ||
      "a group trip, group trips, mygrouptrip, my group trip, travel marketplace, tour operators india, community trips, weekend trips, trekking trips, adventure travel",
    ogType: "website",
    ogImage: SEO_CONFIG.defaultOgImage,
    noindex: false,
    schema: generateHomeSchema(),
  };
}

/**
 * Metadata generator for public trip explore / catalog page (/trips)
 */
export function generateExploreMetadata(searchParams?: URLSearchParams | string): SEOMetadata {
  const params = typeof searchParams === "string" ? new URLSearchParams(searchParams) : searchParams;
  const destination = params?.get("destination");
  const type = params?.get("type");
  const query = params?.get("q");

  const hasActiveFilters = Boolean(destination || type || query);
  const canonical = `${SEO_CONFIG.baseUrl}/trips`;

  let title = "Discover Trips — Group Tours & Departures | MyGroupTrip";
  let description =
    "Explore upcoming group trips and tours from verified operators and travel hosts. Filter by destination, trip style, or dates and book your spot on MyGroupTrip.";

  if (destination) {
    title = `Group Trips & Tours to ${destination} | MyGroupTrip`;
    description = `Find upcoming group departures to ${destination}. Join other travelers, compare itineraries and verified operators on MyGroupTrip.`;
  } else if (type) {
    title = `${type.charAt(0).toUpperCase() + type.slice(1)} Group Trips | MyGroupTrip`;
  }

  return {
    title,
    description,
    canonical,
    ogType: "website",
    ogImage: SEO_CONFIG.defaultOgImage,
    noindex: hasActiveFilters, // Noindex facet filters to eliminate duplicate thin pages
  };
}

/**
 * Metadata generator for a bookable Trip / Departure page
 */
export function generateTripMetadata(trip: any): SEOMetadata {
  if (!trip) {
    return {
      title: "Trip Overview | MyGroupTrip",
      description: "Explore group tour departures on MyGroupTrip.",
      canonical: `${SEO_CONFIG.baseUrl}/trips`,
      noindex: true,
    };
  }

  const tripName = trip.name || trip.title || "Group Trip";
  const destination = trip.destination || trip.location || "";
  const duration = trip.duration_days ? `${trip.duration_days}-Day ` : "";
  const operatorName = trip.agency_name || trip.host_display_name;
  const price = trip.price_per_person || trip.total_price;
  const isPrivate = trip.visibility === "private";

  const slug = trip.slug || trip.trip_id || trip.id || "";
  const canonical = trip.operator_slug
    ? `${SEO_CONFIG.baseUrl}/${trip.operator_slug}/${slug}`
    : `${SEO_CONFIG.baseUrl}/trips/${slug}`;

  const title = `${tripName}${destination ? ` to ${destination}` : ""} | MyGroupTrip`;
  const description = `Join ${duration}${tripName}${destination ? ` in ${destination}` : ""}${operatorName ? ` with ${operatorName}` : ""
    }.${price ? ` Book your place from ₹${price.toLocaleString()}.` : " Discover itinerary and book on MyGroupTrip."}`;

  return {
    title,
    description,
    canonical,
    ogType: "article",
    ogImage: trip.cover_image || trip.images?.[0] || SEO_CONFIG.defaultOgImage,
    noindex: isPrivate,
    schema: generateTripSchema(trip),
  };
}

/**
 * Metadata generator for Destination Guide pages (/destinations/:slug)
 */
export function generateDestinationMetadata(destination: any, activeTripCount = 0): SEOMetadata {
  if (!destination) {
    return {
      title: "Destinations Directory | MyGroupTrip",
      description: "Explore travel destinations and group circuits on MyGroupTrip.",
      canonical: `${SEO_CONFIG.baseUrl}/destinations`,
      noindex: true,
    };
  }

  const name = destination.name;
  const state = destination.state ? `, ${destination.state}` : "";
  const canonical = `${SEO_CONFIG.baseUrl}/destinations/${destination.slug}`;

  const title = `${name} Group Trips & Travel Guide | MyGroupTrip`;
  const description = `Discover group trips, tours, top attractions, and travel itineraries to ${name}${state}. Join other travelers on MyGroupTrip.`;

  // Quality gate: If a destination page has no active inventory AND very thin content, avoid crawling waste.
  //
  // This used to read `destination.attractions`, a field that does not exist on
  // `DestinationInfo` (src/types/marketplace.ts) and appears nowhere in
  // src/data/destinations.data.ts. The check was therefore always true and
  // `isThin` silently collapsed to `activeTripCount === 0`, noindexing every
  // destination that had no live departures regardless of how much content it
  // carried. The real content fields are `touristSpots`, `overview` and `faqs`.
  const hasContent =
    (destination.touristSpots?.length ?? 0) > 0 ||
    (destination.faqs?.length ?? 0) > 0 ||
    (destination.overview ?? "").trim().length > 0;
  const isThin = activeTripCount === 0 && !hasContent;

  return {
    title,
    description,
    canonical,
    ogType: "place",
    ogImage: destination.image || SEO_CONFIG.defaultOgImage,
    noindex: isThin,
    schema: generateDestinationSchema(destination),
  };
}

/**
 * Metadata generator for Tour Operator / Travel Agency pages (/tour-operators/:slug)
 */
export function generateAgencyMetadata(agency: any): SEOMetadata {
  if (!agency) {
    return {
      title: "Tour Operators & Travel Agencies | MyGroupTrip",
      description: "Browse verified tour operators and travel agencies on MyGroupTrip.",
      canonical: `${SEO_CONFIG.baseUrl}/tour-operators`,
      noindex: true,
    };
  }

  const name = agency.display_name || agency.name || "Tour Operator";
  const slug = agency.slug || "";
  const canonical = `${SEO_CONFIG.baseUrl}/tour-operators/${slug}`;

  const title = `${name} Group Tours & Departures | Verified Operator | MyGroupTrip`;
  const description =
    agency.bio ||
    `Explore upcoming group trips and verified travel itineraries organized by ${name}. Book your place directly on MyGroupTrip.`;

  return {
    title,
    description,
    canonical,
    ogType: "profile",
    ogImage: agency.logo_url || SEO_CONFIG.defaultOgImage,
    noindex: false,
    schema: generateAgencySchema(agency),
  };
}

/**
 * Metadata generator for Category landing pages (/group-tours, /weekend-trips, etc.)
 */
export function generateCategoryMetadata(
  categoryConfig: CategorySEOConfig,
  tripsCount = 0,
  activeTrips: any[] = []
): SEOMetadata {
  const canonical = buildCanonicalUrl(categoryConfig.path);

  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: categoryConfig.name, url: categoryConfig.path },
  ];

  const items = activeTrips.map((t) => ({
    name: t.name || t.title,
    url: t.operator_slug ? `/${t.operator_slug}/${t.slug}` : `/trips/${t.slug || t.id}`,
    price: t.price_per_person || t.total_price,
  }));

  const schema = generateCollectionSchema({
    title: categoryConfig.metaTitle,
    description: categoryConfig.metaDescription,
    canonicalPath: categoryConfig.path,
    breadcrumbItems: breadcrumbs,
    items,
  });

  return {
    title: categoryConfig.metaTitle,
    description: categoryConfig.metaDescription,
    canonical,
    keywords: categoryConfig.keywords,
    ogType: "website",
    ogImage: SEO_CONFIG.defaultOgImage,
    // Only index category pages when there is active inventory or substantial curated content
    noindex: false,
    schema,
  };
}

/**
 * Metadata generator for Public Event pages (/events/:event_id)
 */
export function generateEventMetadata(event: any): SEOMetadata {
  if (!event) {
    return {
      title: "Events & Experiences | MyGroupTrip",
      description: "Explore group travel events, meetups, and experiential journeys on MyGroupTrip.",
      canonical: `${SEO_CONFIG.baseUrl}/events`,
      noindex: true,
    };
  }

  const eventName = event.title || event.name || "Group Travel Event";
  const eventId = event.event_id || event.id || "";
  const canonical = `${SEO_CONFIG.baseUrl}/events/${eventId}`;
  const location = event.venue || event.location || "";
  const dateStr = event.date || event.start_date || "";
  const price = event.ticket_price ?? event.price;
  const currency = event.currency || event.price_currency || "INR";

  const title = `${eventName}${location ? ` in ${location}` : ""} | MyGroupTrip Events`;
  const description = `${event.description ? event.description.slice(0, 150) + "..." : `Join ${eventName} on MyGroupTrip.`}${dateStr ? ` Date: ${dateStr}.` : ""}${price != null ? ` Tickets from ${currency === "INR" ? "₹" : currency + " "}${price}.` : ""}`;

  return {
    title,
    description,
    canonical,
    ogType: "article",
    ogImage: event.cover_image || event.images?.[0] || SEO_CONFIG.defaultOgImage,
    noindex: event.is_published === false || event.status === "CANCELLED",
    schema: generateEventSchema(event),
  };
}

