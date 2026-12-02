/**
 * Unified Domain Types for MyGroupTrip Marketplace
 */

export type TripType = "weekend" | "roadtrip" | "trek" | "expedition" | "coastal" | "cultural" | "general";
export type CreatorType = "INDIVIDUAL" | "PROFESSIONAL";
export type ProfessionalType = "TOUR_OPERATOR" | "COMMUNITY_HOST";

export interface ItineraryDay {
  day_number?: number;
  day?: number;
  dayNumber?: number;
  title: string;
  subtitle?: string;
  short_description?: string;
  description: string;
  activities?: string[];
  meals?: string[];
  mealsIncluded?: string;
  stay?: string;
  stay_location?: string;
  images?: string[];
  photos?: string[];
}

export interface TourOperatorProfile {
  id: string;
  user_id?: string;
  name: string;
  display_name?: string;
  slug: string;
  logo?: string;
  logo_url?: string;
  cover?: string;
  cover_url?: string;
  picture?: string;
  bio?: string;
  location?: string;
  city?: string;
  state?: string;
  rating?: number | string | null;
  reviews_count?: number;
  total_trips?: number;
  total_travelers?: number;
  is_verified?: boolean;
  aadhaar_verified?: boolean;
  gst_verified?: boolean;
  phone?: string;
  email?: string;
  whatsapp?: string;
  website?: string;
  social_links?: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
  };
  created_at?: string;
  updated_at?: string;
}

export interface MarketplaceTrip {
  trip_id: string;
  db_trip_id?: string;
  joining_open?: boolean;
  id?: string;
  tour_id?: string;
  /** Departure that the shown price, seats and online_booking_enabled refer to (tour packages only). */
  departure_id?: string | null;
  title: string;
  name?: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
  destination: string;
  location?: string;
  start_location?: string;
  cover_image?: string;
  cover_url?: string;
  cover?: string;
  image?: string;
  image_url?: string;
  gallery_images?: string[];
  images?: string[];
  travel_date?: string;
  start_date?: string;
  end_date?: string;
  duration?: string;
  duration_days?: number;
  duration_nights?: number;
  price_per_person?: number;
  unit_price?: number;
  price?: number;
  base_price?: number;
  /** Lowest future OPEN departure price, else base price; null means hide the price. */
  starting_price?: number | null;
  original_price?: number;
  total_seats?: number | null;
  seat_capacity?: number | null;
  max_members?: number | null;
  available_seats?: number | null;
  held_seats?: number;
  availability_status?: string;
  member_count?: number;
  booked_seats?: number | null;
  booked_quantity?: number | null;
  booked_count?: number | null;
  transport_type?: string;
  vehicle_type?: string;
  pickup_point?: string;
  pickup_location?: string;
  category?: string;
  trip_category?: string;
  type?: TripType | string;
  is_community?: boolean;
  creator_type?: CreatorType | string;
  professional_type?: ProfessionalType | string;

  // Host / Operator Info
  host_profile_id?: string;
  leader_name?: string | null;
  leader_picture?: string | null;
  agency_name?: string;
  host_display_name?: string;
  host_name?: string;
  host_avatar?: string;
  host_person_name?: string | null;
  host_person_picture?: string | null;
  operator_logo?: string;
  operator_slug?: string;
  slug?: string;
  public_trip_id?: string;
  verified?: boolean;
  agency_verified?: boolean;
  online_booking_enabled?: boolean;
  rating?: number | string | null;

  // Itinerary & Details
  itinerary?: ItineraryDay[];
  inclusions?: string[];
  exclusions?: string[];
  things_to_carry?: string[];
  cancellation_policy?: string;
  important_notes?: string[];

  // Lifecycle & Booking Status
  status?: string;
  booking_status?: "OPEN" | "CLOSED" | string;
  booking_close_reason?: string | null;
  booking_close_label?: string | null;
  is_auto_closed?: boolean;
  is_completed?: boolean;
  // Declared here because the normalizer in
  // src/services/marketplace/trips.service.ts emits them, and
  // MarketplaceTripCard.tsx reads `leader_id`. Previously absent, which made
  // `next build` fail its type check (Vite never type-checked, so the gap
  // was invisible). Values are nullable — the normalizer falls back to null.
  visibility?: string;
  user_request_status?: string | null;
  leader_id?: string | null;
  creator_id?: string | null;
  is_member?: boolean;
  is_joined?: boolean;
  user_booking?: any;
}

export interface DestinationFAQ {
  q: string;
  a: string;
}

export interface DestinationInfo {
  slug: string;
  name: string;
  region: string;
  state: string;
  cover: string;
  tagline: string;
  touristSpots: string[];
  overview: string;
  bestSeason: string;
  altitude: string;
  transport: string;
  faqs?: DestinationFAQ[];
}

export interface PassengerDetail {
  id?: string;
  full_name: string;
  age?: number | string;
  gender?: "male" | "female" | "other" | "";
  phone?: string;
  email?: string;
}

export interface BookingPayload {
  trip_id: string;
  seat_count: number;
  total_amount: number;
  traveler_name: string;
  traveler_email: string;
  traveler_phone: string;
  passengers: PassengerDetail[];
  notes?: string;
}

export interface WishlistSnapshot {
  tripId: string;
  title: string;
  coverImage?: string;
  destination: string;
  type: "operator" | "community";
  savedAt: number;
  price?: number;
  duration?: string;
}

export interface OrganizerModalData {
  id?: string;
  name: string;
  display_name?: string;
  agency_name?: string;
  organizer_name?: string;
  picture?: string;
  logo_url?: string;
  avatar_url?: string;
  cover?: string;
  rating?: number | string;
  location?: string;
  city?: string;
  state?: string;
  isCommunity?: boolean;
  trip_type?: string;
  type?: string;
  bio?: string;
  about?: string;
  tagline?: string;
  verified?: boolean;
  trips_count?: number;
  reviewsCount?: number;
  reviews_count?: number;
  host_id?: string;
  user_id?: string;
  trips?: MarketplaceTrip[] | any[];
}
