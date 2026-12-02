/**
 * Centralized Constants for MyGroupTrip Web Application v1.0-CANONICAL
 */

const configuredPartnerUrl = (process.env.NEXT_PUBLIC_PARTNER_URL || "").trim();

/**
 * Partner app origin.
 *
 * Deliberately a single value with no `typeof window` branch. `NEXT_PUBLIC_*` is
 * inlined at build time, so the server and the client must always agree on this
 * string. The previous window/SSR branch made them disagree whenever
 * `NEXT_PUBLIC_PARTNER_URL` was unset or loopback: the server rendered
 * `href=""` while the client rendered `href="http://localhost:3001"`, which is
 * a real hydration mismatch ("A tree hydrated but some attributes of the server
 * rendered HTML didn't match"). It also surfaces Next's dev error overlay, which
 * injects an extra `[role="dialog"]` node and breaks every dialog-scoped spec.
 *
 * Set it per environment — see `.env.example`, which uses the real
 * `https://partner.mygrouptrip.in`. Unset means "no partner origin" and callers
 * must handle that.
 */
export const PARTNER_BASE_URL = configuredPartnerUrl;

export const BUSINESS_CATEGORIES = {
  TOUR_OPERATOR: "TOUR_OPERATOR",
  EVENT_ORGANIZER: "EVENT_ORGANIZER",
};

export const ACCOUNT_TYPES = {
  ADMIN: "ADMIN",
  TOUR_OPERATOR: "TOUR_OPERATOR",
  EVENT_ORGANIZER: "EVENT_ORGANIZER",
  USER: "USER",
};

export const PROFESSIONAL_TYPES = {
  TOUR_OPERATOR: "TOUR_OPERATOR",
  EVENT_ORGANIZER: "EVENT_ORGANIZER",
  COMMUNITY_HOST: "COMMUNITY_HOST",
};



export const CREATOR_TYPES = {
  INDIVIDUAL: "INDIVIDUAL",
  PROFESSIONAL: "PROFESSIONAL",
};

export const TRIP_TYPES = {
  ALL: "all",
  AGENCY: "agency",
  COMMUNITY: "community",
};

export const AGENCY_STATUS = {
  DRAFT: "draft",
  SUBMITTED: "submitted",
  UNDER_REVIEW: "under_review",
  APPROVED: "approved",
  REJECTED: "rejected",
  BLOCKED: "blocked",
};

export const TRIP_STATUS = {
  PLANNING: "planning",
  ACTIVE: "active",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

export const SETTLEMENT_STATUS = {
  PENDING: "PENDING",
  ELIGIBLE: "ELIGIBLE",
  ON_HOLD: "ON_HOLD",
  PROCESSING: "PROCESSING",
  SETTLED: "SETTLED",
  FAILED: "FAILED",
};

export const SETTLEMENT_RULES = {
  TRIP_COMPLETED: "TRIP_COMPLETED",
  DAYS_AFTER_DEPARTURE: "DAYS_AFTER_DEPARTURE",
  IMMEDIATE: "IMMEDIATE",
};

export const EVENT_STATUS = {
  DRAFT: "draft",
  PUBLISHED: "published",
  LIVE: "live",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

export const BOOKING_STATUS = {
  PENDING_PAYMENT: "PENDING_PAYMENT",
  CONFIRMED: "CONFIRMED",
  CHECKED_IN: "CHECKED_IN",
  CANCELLED: "CANCELLED",
  EXPIRED: "EXPIRED",
  REFUNDED: "REFUNDED",
};

export const PAYMENT_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  CREATED: "CREATED",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
};

export * from "./accountTypes";
export * from "./banks";
export * from "./eventCategories";
