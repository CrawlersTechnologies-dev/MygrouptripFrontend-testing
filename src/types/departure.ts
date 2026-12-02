import type { Tour } from "./tour";
import type { User } from "./user";

export type DepartureStatus = "OPEN" | "SOLD_OUT" | "COMPLETED" | "CANCELLED";

export interface Departure {
  departure_id: string;
  tour_id: string;
  start_date: string;
  end_date: string;
  price_paise: number; // Stored in paise (e.g. ₹14,999 = 1499900)
  total_seats: number;
  booked_seats: number;
  status: DepartureStatus;
  tour?: Tour;
  created_at: string;
}

export interface SeatHold {
  hold_id: string;
  departure_id: string;
  user_id: string;
  seats_count: number;
  expires_at: string;
  user?: User;
  departure?: Departure;
  created_at: string;
}
