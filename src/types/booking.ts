import type { User } from "./user";
import type { Departure } from "./departure";
import type { EventTicketType } from "./event";

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUNDED";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "CREATED"
  | "COMPLETED"
  | "FAILED"
  | "REFUNDED";

export type PayoutStatus =
  | "PENDING"
  | "ON_HOLD"
  | "ELIGIBLE"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface Booking {
  booking_id: string;
  user_id: string;
  booking_reference: string;
  status: BookingStatus;
  total_price_paise: number;
  items?: BookingItem[];
  payment?: PaymentTransaction;
  tickets?: AttendeeTicket[];
  user?: User;
  created_at: string;
}

export interface BookingItem {
  booking_item_id: string;
  item_id?: string; // Compatibility alias
  booking_id: string;
  departure_id?: string | null;
  event_ticket_type_id?: string | null;
  quantity: number;
  unit_price_paise: number;
  total_price_paise: number;
  departure?: Departure;
  ticket_type?: EventTicketType;
}

export interface AttendeeTicket {
  ticket_id: string;
  booking_id: string;
  qr_code_hash: string;
  attendee_name: string;
  attendee_email?: string | null;
  checked_in: boolean;
  checked_in_at?: string | null;
  created_at: string;
}

export interface PaymentTransaction {
  transaction_id: string;
  booking_id: string;
  razorpay_order_id: string;
  razorpay_payment_id?: string | null;
  razorpay_signature?: string | null;
  amount_paise: number;
  status: PaymentStatus;
  created_at: string;
}

export interface Payout {
  payout_id: string;
  business_id: string;
  bank_account_id?: string | null;
  source_type: "TOUR_DEPARTURE" | "EVENT";
  source_id: string;
  gross_amount_paise: number;
  commission_paise: number;
  net_payout_paise: number;
  status: PayoutStatus;
  utr?: string | null;
  processed_at?: string | null;
  created_at: string;
}
