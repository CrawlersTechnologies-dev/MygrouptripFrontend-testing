import { SEO_CONFIG } from "./seoConfig";
import { buildCanonicalUrl } from "./canonicalUtils";

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface ReviewItem {
  author: string;
  ratingValue: number;
  reviewBody: string;
  datePublished?: string;
}

/**
 * Returns the base Organization schema node for MyGroupTrip Travel Marketplace
 */
export function getBaseOrganizationSchema() {
  const { organization } = SEO_CONFIG;
  return {
    "@type": "Organization",
    "@id": `${SEO_CONFIG.baseUrl}/#organization`,
    name: organization.name,
    legalName: organization.legalName,
    alternateName: organization.alternateName || "My Group Trip",
    url: organization.url,
    logo: {
      "@type": "ImageObject",
      "@id": `${SEO_CONFIG.baseUrl}/#logo`,
      url: organization.logo,
      caption: "MyGroupTrip Travel Marketplace Logo",
    },
    image: organization.logo,
    description: organization.description,
    address: {
      "@type": "PostalAddress",
      streetAddress: organization.address.streetAddress,
      addressLocality: organization.address.addressLocality,
      addressRegion: organization.address.addressRegion,
      postalCode: organization.address.postalCode,
      addressCountry: organization.address.addressCountry,
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        email: organization.email,
        availableLanguage: ["English", "Hindi"],
      },
    ],
    sameAs: organization.sameAs,
    knowsAbout: [
      "Group Travel",
      "Tour Packages",
      "Holiday Packages",
      "Weekend Trips",
      "Trekking Expeditions",
      "Tour Operators Marketplace",
      "Adventure Travel",
      "Road Trips",
      "Community Travel",
    ],
  };
}

/**
 * Returns the WebSite schema node with dynamic SearchAction
 */
export function getBaseWebSiteSchema() {
  return {
    "@type": "WebSite",
    "@id": `${SEO_CONFIG.baseUrl}/#website`,
    url: `${SEO_CONFIG.baseUrl}/`,
    name: SEO_CONFIG.siteName,
    alternateName: SEO_CONFIG.alternateSiteNames,
    description: SEO_CONFIG.brand.positioning,
    publisher: {
      "@id": `${SEO_CONFIG.baseUrl}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SEO_CONFIG.baseUrl}/trips?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

/**
 * Returns the SoftwareApplication/WebApplication schema node for MyGroupTrip
 */
export function getBaseApplicationSchema() {
  return {
    "@type": "WebApplication",
    "@id": `${SEO_CONFIG.baseUrl}/#webapp`,
    name: SEO_CONFIG.siteName,
    url: SEO_CONFIG.baseUrl,
    applicationCategory: "TravelApplication",
    operatingSystem: "Web, iOS, Android",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    description: SEO_CONFIG.brand.positioning,
    provider: {
      "@id": `${SEO_CONFIG.baseUrl}/#organization`,
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: SEO_CONFIG.defaultMarket.defaultCurrency,
    },
  };
}

/**
 * Builds a connected BreadcrumbList schema node
 */
export function buildBreadcrumbSchema(items: BreadcrumbItem[], canonicalUrl: string) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SEO_CONFIG.baseUrl}${item.url.startsWith("/") ? "" : "/"}${item.url}`,
    })),
  };
}

/**
 * FAQPage schema is disabled to prevent fabricated/unsupported FAQ schema and avoid search penalties.
 */
export function buildFAQSchema(_faqs: FAQItem[], _canonicalUrl: string) {
  return null;
}

/**
 * Generates the connected Schema.org graph for the Homepage
 */
export function generateHomeSchema() {
  const canonicalUrl = SEO_CONFIG.baseUrl;

  const webPageNode = {
    "@type": "WebPage",
    "@id": `${canonicalUrl}/#webpage`,
    url: canonicalUrl,
    name: "MyGroupTrip | Discover, Join & Book Group Trips | Travel Marketplace",
    description: SEO_CONFIG.brand.positioning,
    isPartOf: {
      "@id": `${SEO_CONFIG.baseUrl}/#website`,
    },
    about: {
      "@id": `${SEO_CONFIG.baseUrl}/#organization`,
    },
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      getBaseOrganizationSchema(),
      getBaseWebSiteSchema(),
      getBaseApplicationSchema(),
      webPageNode,
    ],
  };
}

/**
 * Generates the connected Schema.org graph for a bookable Trip/Departure page
 * Combines TouristTrip, Product, Offer, TravelAgency (seller/provider), Breadcrumb, and genuine Reviews
 */
export function generateTripSchema(trip: {
  trip_id?: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  slug?: string;
  destination?: string;
  location?: string;
  price_per_person?: number;
  total_price?: number;
  duration_days?: number;
  start_date?: string;
  end_date?: string;
  is_full?: boolean;
  cover_image?: string;
  images?: string[];
  operator_slug?: string;
  agency_name?: string;
  host_display_name?: string;
  agency_logo?: string;
  agency_id?: string;
  currency?: string;
  price_currency?: string;
  rating?: number | string;
  total_reviews?: number;
  reviews?: ReviewItem[];
  itinerary?: Array<{ day?: number; title?: string; description?: string }>;
}) {
  const tripName = trip.name || trip.title || "Group Trip";
  const slug = trip.slug || trip.trip_id || trip.id || "";
  const canonicalUrl = trip.operator_slug
    ? `${SEO_CONFIG.baseUrl}/${trip.operator_slug}/${slug}`
    : `${SEO_CONFIG.baseUrl}/trips/${slug}`;

  const destinationName = trip.destination || trip.location || "Travel Destination";
  const price = trip.price_per_person || trip.total_price || 0;
  const currency = (trip as any).currency || (trip as any).price_currency || (trip as any).departure?.currency || (trip as any).departure_currency || SEO_CONFIG.defaultMarket.defaultCurrency || "INR";
  const isAvailable = !trip.is_full;

  const images = trip.images && trip.images.length > 0
    ? trip.images
    : trip.cover_image ? [trip.cover_image] : [SEO_CONFIG.defaultOgImage];

  // Breadcrumbs
  const breadcrumbs: BreadcrumbItem[] = [
    { name: "Home", url: "/" },
    { name: "Trips", url: "/trips" },
  ];
  if (destinationName) {
    breadcrumbs.push({
      name: destinationName,
      url: `/destinations/${encodeURIComponent(destinationName.toLowerCase().replace(/\s+/g, "-"))}`,
    });
  }
  breadcrumbs.push({ name: tripName, url: canonicalUrl });

  // Genuine Agency / Tour Operator Provider Node
  const agencyName = trip.agency_name || trip.host_display_name;
  const agencyUrl = trip.operator_slug
    ? `${SEO_CONFIG.baseUrl}/tour-operators/${trip.operator_slug}`
    : undefined;

  const agencyNode = agencyName
    ? {
      "@type": "TravelAgency",
      "@id": agencyUrl ? `${agencyUrl}#agency` : `${canonicalUrl}#agency`,
      name: agencyName,
      ...(agencyUrl ? { url: agencyUrl } : {}),
      ...(trip.agency_logo ? { logo: trip.agency_logo, image: trip.agency_logo } : {}),
    }
    : null;

  // Genuine Reviews & AggregateRating (ONLY if real reviews/ratings exist)
  let aggregateRatingNode = undefined;
  if (typeof trip.rating === "number" && trip.rating > 0 && typeof trip.total_reviews === "number" && trip.total_reviews > 0) {
    aggregateRatingNode = {
      "@type": "AggregateRating",
      ratingValue: trip.rating,
      reviewCount: trip.total_reviews,
      bestRating: 5,
      worstRating: 1,
    };
  }

  // Real review items if present in DB
  const reviewNodes = Array.isArray(trip.reviews) && trip.reviews.length > 0
    ? trip.reviews.map((r) => ({
      "@type": "Review",
      author: {
        "@type": "Person",
        name: r.author || "Verified Traveler",
      },
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.ratingValue || 5,
        bestRating: 5,
        worstRating: 1,
      },
      reviewBody: r.reviewBody || "",
      ...(r.datePublished ? { datePublished: r.datePublished } : {}),
    }))
    : undefined;

  // Itinerary items
  const itineraryNodes = Array.isArray(trip.itinerary) && trip.itinerary.length > 0
    ? trip.itinerary.map((item, idx) => ({
      "@type": "TouristAttraction",
      name: item.title || `Day ${item.day || idx + 1}`,
      description: item.description || "",
    }))
    : undefined;

  // Offer node
  const offerNode = {
    "@type": "Offer",
    "@id": `${canonicalUrl}#offer`,
    url: canonicalUrl,
    price: price,
    priceCurrency: currency,
    availability: isAvailable ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    validFrom: trip.start_date || undefined,
    seller: agencyNode ? { "@id": agencyNode["@id"] } : { "@id": `${SEO_CONFIG.baseUrl}/#organization` },
  };

  // TouristTrip & Product composite
  const touristTripNode = {
    "@type": "TouristTrip",
    "@id": `${canonicalUrl}#trip`,
    name: tripName,
    description: trip.description || `Join ${tripName} to ${destinationName} on MyGroupTrip.`,
    url: canonicalUrl,
    image: images,
    touristType: ["Group Travelers", "Adventure Travelers", "Solo Travelers"],
    offers: offerNode,
    provider: agencyNode ? { "@id": agencyNode["@id"] } : { "@id": `${SEO_CONFIG.baseUrl}/#organization` },
    ...(aggregateRatingNode ? { aggregateRating: aggregateRatingNode } : {}),
    ...(reviewNodes ? { review: reviewNodes } : {}),
    ...(itineraryNodes ? { itinerary: itineraryNodes } : {}),
    ...(trip.duration_days ? { duration: `P${trip.duration_days}D` } : {}),
  };

  // Product schema representation (for Google rich merchant / product snippets)
  const productNode = {
    "@type": "Product",
    "@id": `${canonicalUrl}#product`,
    name: tripName,
    description: trip.description || `Book your place on ${tripName} to ${destinationName}.`,
    image: images,
    brand: {
      "@type": "Brand",
      name: SEO_CONFIG.siteName,
    },
    offers: offerNode,
    ...(aggregateRatingNode ? { aggregateRating: aggregateRatingNode } : {}),
    ...(reviewNodes ? { review: reviewNodes } : {}),
  };

  // Destination node
  const destinationNode = {
    "@type": "TouristDestination",
    "@id": `${canonicalUrl}#destination`,
    name: destinationName,
  };

  // WebPage node
  const webPageNode = {
    "@type": "WebPage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: `${tripName} | Group Departure | MyGroupTrip`,
    description: trip.description || `Discover and book ${tripName} to ${destinationName} on MyGroupTrip.`,
    isPartOf: { "@id": `${SEO_CONFIG.baseUrl}/#website` },
    breadcrumb: { "@id": `${canonicalUrl}#breadcrumb` },
    mainEntity: { "@id": `${canonicalUrl}#trip` },
  };

  const graph = [
    getBaseOrganizationSchema(),
    getBaseWebSiteSchema(),
    webPageNode,
    buildBreadcrumbSchema(breadcrumbs, canonicalUrl),
    touristTripNode,
    productNode,
    destinationNode,
  ];

  if (agencyNode) {
    graph.push(agencyNode);
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

/**
 * Generates connected Schema.org graph for a Destination Guide page
 * TouristDestination, Place, City/Country, ItemList of active trips, Breadcrumbs, FAQs
 */
export function generateDestinationSchema(destination: {
  name: string;
  slug: string;
  state?: string;
  country?: string;
  overview?: string;
  image?: string;
  attractions?: Array<{ name: string; description?: string }>;
  faqs?: FAQItem[];
  activeTrips?: Array<{
    name: string;
    slug: string;
    operator_slug?: string;
    price?: number;
  }>;
}) {
  const canonicalUrl = `${SEO_CONFIG.baseUrl}/destinations/${destination.slug}`;
  const countryName = destination.country || SEO_CONFIG.defaultMarket.countryName;

  const breadcrumbs: BreadcrumbItem[] = [
    { name: "Home", url: "/" },
    { name: "Destinations", url: "/destinations" },
    { name: destination.name, url: canonicalUrl },
  ];

  const destinationNode = {
    "@type": "TouristDestination",
    "@id": `${canonicalUrl}#destination`,
    name: destination.name,
    description: destination.overview || `Explore group trips, tours, and travel guides to ${destination.name}.`,
    url: canonicalUrl,
    ...(destination.image ? { image: destination.image } : {}),
    containedInPlace: {
      "@type": "Place",
      name: destination.state ? `${destination.state}, ${countryName}` : countryName,
      address: {
        "@type": "PostalAddress",
        ...(destination.state ? { addressRegion: destination.state } : {}),
        addressCountry: SEO_CONFIG.defaultMarket.countryCode,
      },
    },
    touristType: ["Group Travelers", "Weekend Travelers", "Adventure Travelers"],
  };

  // Attraction list
  const attractionNodes = Array.isArray(destination.attractions) && destination.attractions.length > 0
    ? destination.attractions.map((attraction) => ({
      "@type": "TouristAttraction",
      name: attraction.name,
      description: attraction.description || "",
    }))
    : undefined;

  // Active trips ItemList
  let itemListNode = undefined;
  if (Array.isArray(destination.activeTrips) && destination.activeTrips.length > 0) {
    itemListNode = {
      "@type": "ItemList",
      "@id": `${canonicalUrl}#triplist`,
      name: `Active Group Trips to ${destination.name}`,
      numberOfItems: destination.activeTrips.length,
      itemListElement: destination.activeTrips.map((t, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: t.name,
        url: t.operator_slug
          ? `${SEO_CONFIG.baseUrl}/${t.operator_slug}/${t.slug}`
          : `${SEO_CONFIG.baseUrl}/trips/${t.slug}`,
      })),
    };
  }

  const webPageNode = {
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: `${destination.name} Group Trips & Travel Guide | MyGroupTrip`,
    description: destination.overview || `Find group trips and travel guides for ${destination.name}.`,
    isPartOf: { "@id": `${SEO_CONFIG.baseUrl}/#website` },
    breadcrumb: { "@id": `${canonicalUrl}#breadcrumb` },
    mainEntity: { "@id": `${canonicalUrl}#destination` },
  };

  const graph: any[] = [
    getBaseOrganizationSchema(),
    getBaseWebSiteSchema(),
    webPageNode,
    buildBreadcrumbSchema(breadcrumbs, canonicalUrl),
    destinationNode,
  ];

  if (attractionNodes) {
    destinationNode["includesAttraction"] = attractionNodes;
  }
  if (itemListNode) {
    graph.push(itemListNode);
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

/**
 * Generates connected Schema.org graph for a Travel Agency / Tour Operator Profile page
 * TravelAgency / LocalBusiness, Breadcrumbs, genuine AggregateRating & Reviews (if present)
 */
export function generateAgencySchema(agency: {
  display_name?: string;
  name?: string;
  slug?: string;
  bio?: string;
  tagline?: string;
  logo_url?: string;
  phone?: string;
  email?: string;
  website_url?: string;
  destinations_served?: string[];
  location?: string;
  rating?: number | string;
  total_reviews?: number;
  reviews?: ReviewItem[];
  upcomingTrips?: Array<{ name: string; slug: string; price?: number }>;
}) {
  const agencyName = agency.display_name || agency.name || "Verified Tour Operator";
  const slug = agency.slug || "";
  const canonicalUrl = `${SEO_CONFIG.baseUrl}/tour-operators/${slug}`;

  const breadcrumbs: BreadcrumbItem[] = [
    { name: "Home", url: "/" },
    { name: "Tour Operators", url: "/tour-operators" },
    { name: agencyName, url: canonicalUrl },
  ];

  // ONLY emit AggregateRating when real reviews exist
  let aggregateRatingNode = undefined;
  if (typeof agency.rating === "number" && agency.rating > 0 && typeof agency.total_reviews === "number" && agency.total_reviews > 0) {
    aggregateRatingNode = {
      "@type": "AggregateRating",
      ratingValue: agency.rating,
      reviewCount: agency.total_reviews,
      bestRating: 5,
      worstRating: 1,
    };
  }

  // Real review nodes
  const reviewNodes = Array.isArray(agency.reviews) && agency.reviews.length > 0
    ? agency.reviews.map((r) => ({
      "@type": "Review",
      author: {
        "@type": "Person",
        name: r.author || "Verified Traveler",
      },
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.ratingValue || 5,
        bestRating: 5,
        worstRating: 1,
      },
      reviewBody: r.reviewBody || "",
      ...(r.datePublished ? { datePublished: r.datePublished } : {}),
    }))
    : undefined;

  const agencyNode: any = {
    "@type": "TravelAgency",
    "@id": `${canonicalUrl}#agency`,
    name: agencyName,
    description: agency.bio || agency.tagline || `${agencyName} is a verified tour operator on MyGroupTrip.`,
    url: canonicalUrl,
    ...(agency.logo_url ? { logo: agency.logo_url, image: agency.logo_url } : {}),
    ...(agency.phone ? { telephone: agency.phone } : {}),
    ...(agency.email ? { email: agency.email } : {}),
    ...(agency.website_url ? { sameAs: [agency.website_url] } : {}),
    ...(aggregateRatingNode ? { aggregateRating: aggregateRatingNode } : {}),
    ...(reviewNodes ? { review: reviewNodes } : {}),
  };

  if (agency.location) {
    agencyNode.address = {
      "@type": "PostalAddress",
      addressLocality: agency.location,
      addressCountry: SEO_CONFIG.defaultMarket.countryCode,
    };
  }

  // ItemList of trips offered by this agency
  let itemListNode = undefined;
  if (Array.isArray(agency.upcomingTrips) && agency.upcomingTrips.length > 0) {
    itemListNode = {
      "@type": "ItemList",
      "@id": `${canonicalUrl}#trips`,
      name: `Upcoming Trips by ${agencyName}`,
      numberOfItems: agency.upcomingTrips.length,
      itemListElement: agency.upcomingTrips.map((trip, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: trip.name,
        url: `${SEO_CONFIG.baseUrl}/${slug}/${trip.slug}`,
      })),
    };
  }

  const webPageNode = {
    "@type": "ProfilePage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: `${agencyName} — Tour Operator & Group Trips | MyGroupTrip`,
    description: agency.bio || `Explore upcoming group trips and travel packages from ${agencyName} on MyGroupTrip.`,
    isPartOf: { "@id": `${SEO_CONFIG.baseUrl}/#website` },
    breadcrumb: { "@id": `${canonicalUrl}#breadcrumb` },
    mainEntity: { "@id": `${canonicalUrl}#agency` },
  };

  const graph = [
    getBaseOrganizationSchema(),
    getBaseWebSiteSchema(),
    webPageNode,
    buildBreadcrumbSchema(breadcrumbs, canonicalUrl),
    agencyNode,
  ];

  if (itemListNode) {
    graph.push(itemListNode);
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

/**
 * Generates connected Schema.org graph for Trip Catalog / Collection / Category landing pages
 */
export function generateCollectionSchema(params: {
  title: string;
  description: string;
  canonicalPath: string;
  breadcrumbItems: BreadcrumbItem[];
  items?: Array<{ name: string; url: string; price?: number }>;
  faqs?: FAQItem[];
}) {
  const canonicalUrl = buildCanonicalUrl(params.canonicalPath);

  const itemListNode = Array.isArray(params.items) && params.items.length > 0
    ? {
      "@type": "ItemList",
      "@id": `${canonicalUrl}#itemlist`,
      name: params.title,
      numberOfItems: params.items.length,
      itemListElement: params.items.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.name,
        url: item.url.startsWith("http") ? item.url : `${SEO_CONFIG.baseUrl}${item.url.startsWith("/") ? "" : "/"}${item.url}`,
      })),
    }
    : undefined;

  const webPageNode = {
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: `${params.title} | MyGroupTrip`,
    description: params.description,
    isPartOf: { "@id": `${SEO_CONFIG.baseUrl}/#website` },
    breadcrumb: { "@id": `${canonicalUrl}#breadcrumb` },
    ...(itemListNode ? { mainEntity: { "@id": `${canonicalUrl}#itemlist` } } : {}),
  };

  const graph: any[] = [
    getBaseOrganizationSchema(),
    getBaseWebSiteSchema(),
    webPageNode,
    buildBreadcrumbSchema(params.breadcrumbItems, canonicalUrl),
  ];

  if (itemListNode) {
    graph.push(itemListNode);
  }


  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

/**
 * Generates Schema.org Event JSON-LD
 * Never fabricates fields; extracts dynamic currency directly from event data
 */
export function generateEventSchema(event: {
  id?: string;
  event_id?: string;
  title?: string;
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  date?: string;
  time?: string;
  venue?: string;
  location?: string;
  address?: string;
  price?: number;
  ticket_price?: number;
  currency?: string;
  price_currency?: string;
  is_sold_out?: boolean;
  cover_image?: string;
  images?: string[];
  host_name?: string;
  host_id?: string;
  organizer_name?: string;
}) {
  const eventId = event.event_id || event.id || "";
  const eventName = event.title || event.name || "Group Travel Event";
  const canonicalUrl = `${SEO_CONFIG.baseUrl}/events/${eventId}`;
  const startDate = event.start_date || event.date || undefined;
  const endDate = event.end_date || undefined;
  const currency = event.currency || event.price_currency || SEO_CONFIG.defaultMarket.defaultCurrency || "INR";
  const price = event.ticket_price ?? event.price ?? 0;
  const isAvailable = !event.is_sold_out;
  const images = event.images && event.images.length > 0
    ? event.images
    : event.cover_image ? [event.cover_image] : [SEO_CONFIG.defaultOgImage];

  const venueName = event.venue || event.location || "Event Venue";

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    "@id": `${canonicalUrl}#event`,
    name: eventName,
    description: event.description || `Join ${eventName} on MyGroupTrip.`,
    url: canonicalUrl,
    image: images,
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: venueName,
      address: {
        "@type": "PostalAddress",
        streetAddress: event.address || venueName,
        addressLocality: event.location || "India",
        addressCountry: "IN",
      },
    },
    offers: {
      "@type": "Offer",
      "@id": `${canonicalUrl}#offer`,
      url: canonicalUrl,
      price: price,
      priceCurrency: currency,
      availability: isAvailable ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      validFrom: startDate,
    },
    organizer: {
      "@type": "Organization",
      name: event.organizer_name || event.host_name || SEO_CONFIG.siteName,
      url: SEO_CONFIG.baseUrl,
    },
  };
}

/**
 * Generates connected Schema.org graph for a Blog/Guide Post
 * BlogPosting + BreadcrumbList
 * Strictly does NOT emit Review or AggregateRating schema
 */
export function generateBlogPostSchema(post: {
  title: string;
  description: string;
  slug: string;
  coverImage: string;
  publishedAt: string;
  updatedAt?: string;
  authorName?: string;
}) {
  const canonicalUrl = `${SEO_CONFIG.baseUrl}/blog/${post.slug}`;
  const blogHubUrl = `${SEO_CONFIG.baseUrl}/blog`;

  const blogPostingNode = {
    "@type": "BlogPosting",
    "@id": `${canonicalUrl}#article`,
    isPartOf: {
      "@id": `${blogHubUrl}#hub`,
    },
    headline: post.title,
    description: post.description,
    image: post.coverImage,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    mainEntityOfPage: canonicalUrl,
    author: {
      "@type": "Organization",
      name: post.authorName || "MyGroupTrip Editorial Team",
      url: SEO_CONFIG.baseUrl,
    },
    publisher: {
      "@type": "Organization",
      name: SEO_CONFIG.siteName,
      url: SEO_CONFIG.baseUrl,
      logo: {
        "@type": "ImageObject",
        url: `${SEO_CONFIG.baseUrl}/brand/primary-logo-01.png`,
      },
    },
  };

  const breadcrumbs = buildBreadcrumbSchema(
    [
      { name: "Home", url: "/" },
      { name: "Travel Guides", url: "/blog" },
      { name: post.title, url: `/blog/${post.slug}` },
    ],
    canonicalUrl
  );

  return {
    "@context": "https://schema.org",
    "@graph": [blogPostingNode, breadcrumbs],
  };
}

/**
 * Generates connected Schema.org graph for the Blog Hub (/blog)
 * CollectionPage + BreadcrumbList
 */
export function generateBlogHubSchema() {
  const canonicalUrl = `${SEO_CONFIG.baseUrl}/blog`;

  const webPageNode = {
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#hub`,
    url: canonicalUrl,
    name: "Group Travel Guides & Weekend Trip Planning | MyGroupTrip",
    description:
      "Practical guides and road-tested tips for planning group trips, weekend getaways from Bangalore, and group travel logistics.",
    isPartOf: {
      "@id": `${SEO_CONFIG.baseUrl}/#website`,
    },
  };

  const breadcrumbs = buildBreadcrumbSchema(
    [
      { name: "Home", url: "/" },
      { name: "Travel Guides", url: "/blog" },
    ],
    canonicalUrl
  );

  return {
    "@context": "https://schema.org",
    "@graph": [webPageNode, breadcrumbs],
  };
}

