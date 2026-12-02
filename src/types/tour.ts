import type { Business } from "./business";

export type TourStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface TourItineraryDay {
  day: number;
  title: string;
  description: string;
  activities?: string[];
  meals?: string[];
  stay?: string;
  images?: string[];
  photos?: string[];
}

export interface Tour {
  tour_id: string;
  business_id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  duration_days: number;
  duration_nights: number;
  start_city: string;
  destination_city: string;
  cover_image_url: string;
  gallery_images: string[];
  itinerary: TourItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  cancellation_policy: string;
  is_featured?: boolean;
  status: TourStatus;
  business?: Business;
  created_at: string;
  updated_at: string;
}
