import type { Business } from "./business";

export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";

export interface Event {
  event_id: string;
  business_id: string;
  title: string;
  slug: string;
  description: string;
  cover_image_url: string;
  location_name: string;
  city: string;
  start_time: string;
  end_time: string;
  is_featured?: boolean;
  ticket_types?: EventTicketType[];
  business?: Business;
  created_at: string;
}

export interface EventTicketType {
  ticket_type_id: string;
  event_id: string;
  name: string;
  price_paise: number;
  capacity: number;
  sold_count: number;
  created_at: string;
}
