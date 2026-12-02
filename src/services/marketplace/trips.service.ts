import { bookingUnitPrice } from "@/lib/bookingPrice";
import { api } from "@/lib/api";
import { MarketplaceTrip } from "@/types/marketplace";
import { isCommercialTrip } from "@/lib/tripClassification";
import { isActiveDeparture } from "@/lib/tripLifecycle";
import { getDurationLabel, getSeatCapacity, getSeatsLeft, isAgencyVerified, isOnlineBookingEnabled } from "@/lib/agencyTrip";

export interface TripFilterParams {
  destination?: string;
  type?: string;
  vehicle?: string;
  search?: string;
  limit?: number;
  page?: number;
  includeCompleted?: boolean;
  throwOnError?: boolean;
}

const DESTINATION_FALLBACKS: Record<string, string> = {
  kerala: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/kerala.jpg",
  munnar: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/kerala.jpg",
  alleppey: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/kerala.jpg",
  manali: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/manali.jpg",
  solang: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/manali.jpg",
  ladakh: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/ladakh.jpg",
  leh: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/ladakh.jpg",
  pangong: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/ladakh.jpg",
  rishikesh: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/rishikesh.jpg",
  ganga: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/rishikesh.jpg",
  goa: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/goa.jpg",
  spiti: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/spiti.jpg",
  coorg: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/coorg.jpg",
  chikmagalur: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/coorg.jpg",
  rajasthan: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/rajasthan.jpg",
  jaipur: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/jaipur.jpg",
  udaipur: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/udaipur.jpg",
  meghalaya: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/meghalaya.jpg",
  shillong: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/meghalaya.jpg",
  himalayas: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/manali.jpg",
  ooty: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/ooty.jpg",
  kashmir: "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/kashmir.jpg",
};

export function getFallbackTripImage(dest?: string, title?: string): string {
  const combined = `${dest || ""} ${title || ""}`.toLowerCase();
  for (const [key, url] of Object.entries(DESTINATION_FALLBACKS)) {
    if (combined.includes(key)) return url;
  }
  return "https://pub-ac91bcc873dd438fbb5b0a436c900b04.r2.dev/destinations/rajasthan.jpg";
}

export function isPastDate(dateVal?: string | Date | null, timeVal?: string | null): boolean {
  if (!dateVal) return false;
  try {
    if (typeof dateVal === "string" && dateVal.toLowerCase().includes("upcoming")) return false;
    let baseStr = "";
    if (dateVal instanceof Date) {
      baseStr = dateVal.toISOString().split("T")[0];
    } else if (typeof dateVal === "string") {
      baseStr = dateVal.split("T")[0];
    }
    if (!baseStr) return false;

    let hours = 23;
    let minutes = 59;
    if (timeVal && typeof timeVal === "string") {
      const match = timeVal.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (match) {
        hours = parseInt(match[1], 10);
        minutes = parseInt(match[2], 10);
        const ampm = match[3]?.toUpperCase();
        if (ampm === "PM" && hours < 12) hours += 12;
        if (ampm === "AM" && hours === 12) hours = 0;
      }
    }
    const departureTime = new Date(`${baseStr}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`).getTime();
    if (!isNaN(departureTime)) {
      return Date.now() >= departureTime;
    }
    const fallbackDate = new Date(dateVal);
    return !isNaN(fallbackDate.getTime()) && fallbackDate.getTime() < Date.now();
  } catch {
    return false;
  }
}

export function isTripCompleted(raw: any): boolean {
  if (!raw) return false;
  if (raw.is_completed === true) return true;
  if (raw.status === "completed") return true;
  if (raw.booking_close_reason === "DEPARTURE_STARTED" || raw.booking_close_reason === "DEPARTURE_INACTIVE" || raw.booking_close_reason === "DEPARTURE_CONCLUDED") return true;
  if (
    raw.booking_status === "CLOSED" &&
    (raw.booking_close_reason === "DEPARTURE_STARTED" || isPastDate(raw.travel_date || raw.start_date || raw.end_date, raw.travel_time))
  ) {
    return true;
  }

  // Commercial / Tour Packages:
  // A tour operator trip is completed if all scheduled departures are concluded or none are upcoming
  if (isCommercialTrip(raw)) {
    if (raw.active_departures_count !== undefined && raw.active_departures_count === 0 && (raw.departures_count ?? 0) > 0) {
      return true;
    }
    if (Array.isArray(raw.departures)) {
      if (raw.departures.length === 0 && !raw.departure_id) {
        return true;
      }
      if (raw.departures.length > 0) {
        const hasUpcoming = raw.departures.some((d: any) => {
          const s = (d.status || "").toUpperCase();
          if (s === "CANCELLED" || s === "COMPLETED") return false;
          const dDate = d.start_date || d.departure_date;
          return dDate && !isPastDate(dDate);
        });
        if (!hasUpcoming) {
          return true;
        }
      }
    }
    // If dates are defaulted to "Upcoming Weekend" because no upcoming departure exists
    if (
      (!raw.start_date || String(raw.start_date).toLowerCase().includes("upcoming")) &&
      (!raw.travel_date || String(raw.travel_date).toLowerCase().includes("upcoming")) &&
      !raw.departure_id &&
      (!raw.departures || raw.departures.length === 0)
    ) {
      return true;
    }
  }

  return isPastDate(raw.end_date || raw.travel_date || raw.start_date, raw.travel_time);
}

/**
 * Normalizes raw backend trip data into a clean, typed MarketplaceTrip
 */
export function normalizeTrip(raw: any, isCommunityFallback = false): MarketplaceTrip {
  const isCommercial = isCommercialTrip(raw);
  const isCommunity = isCommunityFallback ? true : !isCommercial;
  const isCompleted = isTripCompleted(raw);

  const durationStr = getDurationLabel(raw) || "";

  const totalSeats = getSeatCapacity(raw);
  const currentMembers = raw.member_count || raw.booked_seats || 0;
  const availableSeats = isCompleted ? 0 : getSeatsLeft(raw);

  const tripTitle = raw.name || raw.title || "Group Trip Departure";
  const tripDest = raw.destination || raw.destination_city || raw.start_location || raw.start_city || "India";

  const resolvedCover =
    raw.cover_url ||
    raw.cover_image ||
    raw.cover_image_url ||
    raw.cover ||
    raw.image_url ||
    raw.image ||
    (Array.isArray(raw.images) && raw.images.length > 0 ? raw.images[0] : "") ||
    (Array.isArray(raw.gallery_images) && raw.gallery_images.length > 0 ? raw.gallery_images[0] : "") ||
    getFallbackTripImage(tripDest, tripTitle);

  return {
    trip_id: raw.trip_id || raw.tour_id || raw.id,
    db_trip_id: raw.db_trip_id,
    id: raw.trip_id || raw.tour_id || raw.id,
    tour_id: raw.tour_id,
    departure_id: raw.departure_id || null,
    title: tripTitle,
    name: tripTitle,
    description: raw.description || "",
    destination: tripDest,
    location: tripDest,
    start_location: raw.start_location || raw.start_city || "",
    cover_url: resolvedCover,
    cover_image: resolvedCover,
    cover: resolvedCover,
    image: resolvedCover,
    image_url: resolvedCover,
    gallery_images: Array.isArray(raw.gallery_images) && raw.gallery_images.length > 0
      ? raw.gallery_images
      : Array.isArray(raw.images) && raw.images.length > 0
        ? raw.images
        : [resolvedCover],
    images: Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images
      : Array.isArray(raw.gallery_images) && raw.gallery_images.length > 0
        ? raw.gallery_images
        : [resolvedCover],
    travel_date: raw.travel_date || raw.start_date || null,
    start_date: raw.start_date || raw.travel_date,
    end_date: raw.end_date,
    duration: durationStr,
    duration_days: raw.duration_days || null,
    duration_nights: raw.duration_nights ?? null,
    price_per_person: bookingUnitPrice(raw) ?? undefined,
    unit_price: bookingUnitPrice(raw) ?? undefined,
    price: raw.price_per_person || raw.unit_price || raw.price || raw.base_price || 0,
    base_price: raw.base_price != null ? Number(raw.base_price) : (raw.price_per_person || raw.unit_price || raw.price || 0),
    starting_price: raw.starting_price === undefined ? undefined : raw.starting_price == null ? null : Number(raw.starting_price),
    original_price: raw.original_price != null ? Number(raw.original_price) : (raw.mrp != null ? Number(raw.mrp) : 0),
    total_seats: totalSeats,
    seat_capacity: totalSeats,
    max_members: totalSeats,
    available_seats: availableSeats,
    member_count: currentMembers,
    booked_seats: currentMembers,
    booked_quantity: currentMembers,
    booked_count: currentMembers,
    transport_type: raw.transport_type || raw.vehicle_type || "",
    vehicle_type: raw.transport_type || raw.vehicle_type || "",
    pickup_point: raw.pickup_point || raw.pickup_location || "",
    category: raw.trip_category || raw.category || "General",
    trip_category: raw.trip_category || raw.category || "General",
    type: raw.trip_type || raw.type || "weekend",
    is_community: isCommunity,
    creator_type: raw.creator_type || (isCommercial ? "PROFESSIONAL" : "INDIVIDUAL"),
    professional_type: raw.professional_type || (isCommercial ? "TOUR_OPERATOR" : undefined),
    host_profile_id: raw.host_profile_id || raw.host_id || raw.agency_id || raw.host_profile?.host_id || raw.host_profile?.id || raw.host?.host_id,
    leader_name: raw.leader_name || raw.leader?.name || raw.host_person_name || null,
    leader_picture: raw.leader_picture || raw.leader?.picture || raw.host_person_picture || null,
    host_person_name: raw.host_person_name || raw.host_user_name || (isCommercial
      ? (raw.host_profile?.user?.name || raw.host?.user?.name || "")
      : (raw.leader_name || raw.leader?.name || "")),
    host_person_picture: raw.host_person_picture || raw.host_user_picture || (isCommercial
      ? (raw.host_profile?.user?.picture || raw.host?.user?.picture || "")
      : (raw.leader_picture || raw.leader?.picture || "")),
    agency_name: raw.agency_name || raw.host_display_name || raw.host_profile?.display_name || raw.host?.display_name || raw.host_profile?.legal_business_name || (isCommercial ? "Tour Operator" : ""),
    host_display_name: raw.host_display_name || raw.agency_name || raw.host_profile?.display_name || raw.host?.display_name || raw.host_profile?.legal_business_name || (isCommercial ? "Tour Operator" : ""),
    host_name: isCommercial
      ? (raw.host_person_name || raw.host_user_name || raw.host_profile?.user?.name || raw.host?.user?.name || raw.agency_name || raw.host_display_name || raw.host_profile?.display_name || raw.host?.display_name || raw.host_profile?.legal_business_name || raw.host?.name || "Tour Operator")
      : (raw.leader_name || raw.leader?.name || raw.host_person_name || (raw.host_name && raw.host_name !== "Community Host" ? raw.host_name : "") || "Community Host"),
    host_avatar: raw.leader_picture || raw.leader?.picture || raw.host_person_picture || raw.host_user_picture || raw.host_avatar || raw.host_logo_url || raw.agency_logo || raw.host_profile?.logo_url || raw.host?.logo_url || raw.host_profile?.logo || raw.operator_logo || raw.picture || "",
    operator_logo: raw.operator_logo || raw.agency_logo || raw.host_logo_url || raw.host_profile?.logo_url || raw.host?.logo_url || raw.host_profile?.logo || raw.host_avatar || "",
    operator_slug: raw.operator_slug || raw.host?.slug || raw.host_profile?.slug || null,
    slug: raw.slug || raw.trip_id || null,
    public_trip_id: raw.public_trip_id || raw.slug || raw.trip_id || null,
    verified: isCommercial && isAgencyVerified(raw),
    agency_verified: isCommercial && isAgencyVerified(raw),
    online_booking_enabled: isOnlineBookingEnabled(raw),
    rating: raw.rating || null,
    itinerary: Array.isArray(raw.itinerary) ? raw.itinerary : [],
    inclusions: Array.isArray(raw.inclusions) ? raw.inclusions : [],
    exclusions: Array.isArray(raw.exclusions) ? raw.exclusions : [],
    things_to_carry: Array.isArray(raw.things_to_carry) ? raw.things_to_carry : [],
    cancellation_policy: raw.cancellation_policy,
    important_notes: Array.isArray(raw.important_notes) ? raw.important_notes : [],

    // Lifecycle & Booking Status
    status: isCompleted ? "completed" : (raw.status || "active"),
    booking_status: isCompleted ? "CLOSED" : (raw.booking_status || "OPEN"),
    joining_open: raw.joining_open,
    booking_close_reason: isCompleted ? (raw.booking_close_reason || "DEPARTURE_STARTED") : (raw.booking_close_reason || null),
    booking_close_label: isCompleted ? (raw.booking_close_label || "Departure Concluded") : (raw.booking_close_label || null),
    is_auto_closed: raw.is_auto_closed ?? isCompleted,
    is_completed: isCompleted,
    visibility: raw.visibility || "public",
    user_request_status: raw.user_request_status || null,
    leader_id: raw.leader_id || raw.creator_id || null,
    creator_id: raw.creator_id || raw.leader_id || null,
    is_member: Boolean(raw.is_member || raw.user_request_status === "approved"),
    is_joined: Boolean(raw.is_joined || raw.user_request_status === "approved"),
    user_booking: raw.user_booking || (raw as any).booking || null,
    created_at: raw.created_at || raw.createdAt || undefined,
    updated_at: raw.updated_at || raw.updatedAt || undefined,
  };
}

// In-memory cache & in-flight request deduplication for fast response times
let exploreCache: { data: MarketplaceTrip[]; timestamp: number; key: string } | null = null;
let inFlightExploreMap = new Map<string, Promise<MarketplaceTrip[]>>();
const CACHE_TTL_MS = 15_000; // 15 seconds

export const tripsService = {
  /**
   * Fetches all public departures and separates them cleanly (with deduplication and caching)
   */
  async fetchExploreTrips(params?: TripFilterParams): Promise<MarketplaceTrip[]> {
    const queryParams = new URLSearchParams();
    if (params?.destination) queryParams.set("destination", params.destination);
    if (params?.search) queryParams.set("search", params.search);
    if (params?.type) queryParams.set("type", params.type);

    const qs = queryParams.toString();
    // Cache per signed-in user (never per token: the session is an httpOnly cookie).
    const viewer = typeof window !== "undefined" ? (sessionStorage.getItem("mgt_viewer_id") || "anon") : "anon";
    const cacheKey = `${qs}_${viewer}`;

    // Return cached if fresh
    const now = Date.now();
    if (exploreCache && exploreCache.key === cacheKey && now - exploreCache.timestamp < CACHE_TTL_MS) {
      return exploreCache.data;
    }

    // Deduplicate in-flight requests for the same key
    if (inFlightExploreMap.has(cacheKey)) {
      return inFlightExploreMap.get(cacheKey)!;
    }

    const fetchPromise = (async () => {
      try {
        const endpoint = qs ? `/trips/explore?${qs}` : "/trips/explore";
        const res = await api.get(endpoint);
        const list = Array.isArray(res?.data) ? res.data : (res?.data?.items || res?.data?.trips || res?.data?.data || []);
        const normalized = list
          .map((item: any) => normalizeTrip(item))
          .filter((item: MarketplaceTrip) => (params?.includeCompleted ? true : isActiveDeparture(item)));

        exploreCache = { data: normalized, timestamp: Date.now(), key: cacheKey };
        return normalized;
      } catch (error) {
        if (params?.throwOnError) throw error;
        return [];
      } finally {
        inFlightExploreMap.delete(cacheKey);
      }
    })();

    inFlightExploreMap.set(cacheKey, fetchPromise);
    return fetchPromise;
  },

  /**
   * Fetches only Tour Operator departures
   */
  async fetchTourOperatorTrips(params?: TripFilterParams): Promise<MarketplaceTrip[]> {
    const all = await this.fetchExploreTrips(params);
    return all.filter((t) => !t.is_community && (params?.includeCompleted || isActiveDeparture(t)));
  },

  /**
   * Fetches only Community trips
   */
  async fetchCommunityTrips(params?: TripFilterParams): Promise<MarketplaceTrip[]> {
    const all = await this.fetchExploreTrips(params);
    return all.filter((t) => t.is_community && (params?.includeCompleted || isActiveDeparture(t)));
  },

  /**
   * Fetches complete details for a single trip by ID or by (operatorSlug, tripSlug)
   */
  async fetchTripDetails(slugOrId: string, maybeTripSlug?: string): Promise<MarketplaceTrip | null> {
    try {
      if (maybeTripSlug) {
        // Hierarchy lookup: /api/trips/public/:operator_slug/:trip_slug
        const res = await api.get(`/trips/public/${slugOrId}/${maybeTripSlug}`).catch(() => null);
        if (res?.data?.trip || res?.data) {
          return normalizeTrip(res.data.trip || res.data);
        }

        // Direct trip lookup fallback by maybeTripSlug (ID or slug)
        const resDirect = await api.get(`/trips/public/${maybeTripSlug}`).catch(() => null);
        if (resDirect?.data?.trip || resDirect?.data) {
          return normalizeTrip(resDirect.data.trip || resDirect.data);
        }

        const resDirectTrip = await api.get(`/trips/${maybeTripSlug}`).catch(() => null);
        if (resDirectTrip?.data?.trip || resDirectTrip?.data) {
          return normalizeTrip(resDirectTrip.data.trip || resDirectTrip.data);
        }

        const resTourDirect = await api.get(`/tours/${maybeTripSlug}`).catch(() => null);
        if (resTourDirect?.data?.tour || resTourDirect?.data) {
          return normalizeTrip(resTourDirect.data.tour || resTourDirect.data);
        }
      }

      // 1. Try public summary endpoint
      const res = await api.get(`/trips/public/${slugOrId}`).catch(() => null);
      if (res?.data?.trip || res?.data) {
        return normalizeTrip(res.data.trip || res.data);
      }

      // 2. Try direct trip endpoint
      const res2 = await api.get(`/trips/${slugOrId}`).catch(() => null);
      if (res2?.data?.trip || res2?.data) {
        return normalizeTrip(res2.data.trip || res2.data);
      }

      // 3. Try tours endpoint
      const resTour = await api.get(`/tours/${maybeTripSlug || slugOrId}`).catch(() => null);
      if (resTour?.data?.tour || resTour?.data) {
        return normalizeTrip(resTour.data.tour || resTour.data);
      }

      // 4. Fallback from explore trips
      const all = await this.fetchExploreTrips();
      const targetIdentifier = maybeTripSlug || slugOrId;
      const found = all.find((t) =>
        t.trip_id === targetIdentifier ||
        t.id === targetIdentifier ||
        (t.slug && t.slug === targetIdentifier) ||
        (t.public_trip_id && t.public_trip_id === targetIdentifier) ||
        (maybeTripSlug &&
          (t.slug === maybeTripSlug || t.public_trip_id === maybeTripSlug || t.trip_id === maybeTripSlug) &&
          t.operator_slug === slugOrId)
      );
      return found || null;
    } catch {
      return null;
    }
  },
};
