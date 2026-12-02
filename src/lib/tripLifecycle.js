/**
 * Canonical Trip Lifecycle & Status Utilities
 * Single Source of Truth for Decoupled Trip Architecture:
 *
 * Trip Phase
 * ├── UPCOMING
 * ├── STARTED
 * ├── COMPLETED
 * ├── CANCELLED
 * └── ARCHIVED
 *
 * Booking
 * ├── OPEN
 * ├── CLOSED
 * └── SOLD_OUT
 *
 * Inquiry
 * ├── OPEN
 * ├── CLOSED
 * └── HISTORICAL
 *
 * Trip Space
 * ├── ACTIVE
 * └── HISTORICAL
 */

import { getSeatsLeft } from "./agencyTrip.js";

/**
 * 1. Trip Phase (Chronological Lifecycle Only)
 */
export const TRIP_PHASES = Object.freeze({
  UPCOMING: "TRIP_UPCOMING",
  STARTED: "TRIP_STARTED",
  COMPLETED: "TRIP_COMPLETED",
  CANCELLED: "TRIP_CANCELLED",
  ARCHIVED: "TRIP_ARCHIVED",
  UNKNOWN: "UNKNOWN",
});

/**
 * 2. Booking Status (Inventory Dimension)
 */
export const BOOKING_STATUS = Object.freeze({
  OPEN: "OPEN",
  CLOSED: "CLOSED",
  SOLD_OUT: "SOLD_OUT",
});

/**
 * 3. Inquiry Status (Communication Dimension)
 */
export const INQUIRY_STATUS = Object.freeze({
  OPEN: "OPEN",
  CLOSED: "CLOSED",
  HISTORICAL: "HISTORICAL",
});

/**
 * 4. Trip Space Status (Member Space Dimension)
 */
export const TRIP_SPACE_STATUS = Object.freeze({
  ACTIVE: "ACTIVE",
  HISTORICAL: "HISTORICAL",
  RESTRICTED: "RESTRICTED",
});

/**
 * 5. Normalized Raw Database Status Constants
 */
export const RAW_TRIP_STATUS = Object.freeze({
  PLANNING: "planning",
  ACTIVE: "active",
  STARTED: "started",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  ARCHIVED: "archived",
  DRAFT: "draft",
});

/**
 * 6. Standard Booking Close Reason Constants
 */
export const BOOKING_CLOSE_REASONS = Object.freeze({
  DEPARTURE_CANCELLED: "DEPARTURE_CANCELLED",
  DEPARTURE_COMPLETED: "DEPARTURE_COMPLETED",
  DEPARTURE_ARCHIVED: "DEPARTURE_ARCHIVED",
  DEPARTURE_STARTED: "DEPARTURE_STARTED",
  CAPACITY_REACHED: "CAPACITY_REACHED",
  BOOKING_DEADLINE: "BOOKING_DEADLINE",
  AGENCY_CLOSED: "AGENCY_CLOSED",
  DEPARTURE_INACTIVE: "DEPARTURE_INACTIVE",
});

/**
 * 7. Standard Human-Readable Status Labels
 */
export const TRIP_STATUS_LABELS = Object.freeze({
  UPCOMING: "Upcoming",
  BOOKINGS_OPEN: "Bookings Open",
  BOOKINGS_CLOSED: "Bookings Closed",
  SOLD_OUT: "Sold Out",
  STARTED: "Departure has started",
  COMPLETED: "Trip Completed",
  CANCELLED: "Departure Cancelled",
  ARCHIVED: "Trip Archived",
  INACTIVE: "Inactive",
  UNKNOWN: "Unknown",
});

/**
 * Normalizes input status strings safely to prevent casing, spacing, and null errors.
 * e.g., "COMPLETED", " Completed ", "completed" -> "completed"
 * @param {unknown} val
 * @returns {string}
 */
export function normalizeStatus(val) {
  if (typeof val !== "string") return "";
  return val.trim().toLowerCase();
}

/**
 * Determines whether a trip departure date/time has passed or marked as started.
 * @param {Object|string|Date} trip - Trip object or travel date
 * @param {string} [statusOverride] - Optional status string
 * @returns {boolean}
 */
export function isTripStarted(trip, statusOverride) {
  if (!trip) return false;

  let rawStatus = normalizeStatus(statusOverride);
  let departureDate = null;
  let departureTimeStr = null;

  if (typeof trip === "string" || trip instanceof Date) {
    departureDate = trip;
  } else if (typeof trip === "object") {
    if (!rawStatus) {
      rawStatus = normalizeStatus(trip.status || trip.trip_status);
    }
    departureDate = trip.travel_date || trip.start_date;
    departureTimeStr = trip.travel_time;
  }

  // Completed, Cancelled, or Archived trips are treated as past departure
  if (
    rawStatus === RAW_TRIP_STATUS.COMPLETED ||
    rawStatus === RAW_TRIP_STATUS.CANCELLED ||
    rawStatus === RAW_TRIP_STATUS.ARCHIVED
  ) {
    return true;
  }

  if (rawStatus === RAW_TRIP_STATUS.STARTED) {
    return true;
  }

  if (!departureDate) return false;

  try {
    let dateStr = "";
    if (departureDate instanceof Date) {
      dateStr = departureDate.toISOString().split("T")[0];
    } else if (typeof departureDate === "string") {
      dateStr = departureDate.split("T")[0];
    }

    if (!dateStr) return false;

    let hours = 0;
    let minutes = 0;
    if (departureTimeStr && typeof departureTimeStr === "string") {
      const match = departureTimeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (match) {
        hours = parseInt(match[1], 10);
        minutes = parseInt(match[2], 10);
        const ampm = match[3]?.toUpperCase();
        if (ampm === "PM" && hours < 12) hours += 12;
        if (ampm === "AM" && hours === 12) hours = 0;
      }
    }

    const departureTimestamp = new Date(
      `${dateStr}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`
    ).getTime();

    if (!isNaN(departureTimestamp)) {
      return Date.now() >= departureTimestamp;
    }
  } catch {
    /* fallback to plain date parse */
    const plainTime = new Date(departureDate).getTime();
    if (!isNaN(plainTime)) {
      return Date.now() >= plainTime;
    }
  }

  return false;
}

/**
 * Marketplace visibility gate for "live" departures.
 *
 * SINGLE SOURCE OF TRUTH for every departure listing surface (home page,
 * /trips explore, /app trips tab, service-level fetches). A departure is
 * active for listing only when it has NOT:
 *   - been completed / cancelled / archived / drafted (by status),
 *   - been flagged `is_completed`,
 *   - been auto-closed by a terminal booking close reason (started,
 *     completed, cancelled, archived, inactive), or
 *   - already started / departed (travel date & time have passed).
 *
 * The server-side /trips/explore gate already restricts what it returns
 * (public + planning/active/PUBLISHED host + departure start_date >= today);
 * this predicate is the client-side complement so cached or joined payloads
 * (e.g. hosted + explored lists) never leak stale departures into a listing.
 */
export function isActiveDeparture(trip) {
  if (!trip) return false;

  const rawStatus = normalizeStatus(trip.status || trip.trip_status);
  if (
    rawStatus === RAW_TRIP_STATUS.COMPLETED ||
    rawStatus === RAW_TRIP_STATUS.CANCELLED ||
    rawStatus === RAW_TRIP_STATUS.ARCHIVED ||
    rawStatus === RAW_TRIP_STATUS.DRAFT ||
    rawStatus === RAW_TRIP_STATUS.STARTED
  ) {
    return false;
  }

  if (trip.is_completed === true) return false;

  const closeReason = typeof trip.booking_close_reason === "string" ? trip.booking_close_reason.toUpperCase() : "";
  if (
    closeReason === BOOKING_CLOSE_REASONS.DEPARTURE_STARTED ||
    closeReason === BOOKING_CLOSE_REASONS.DEPARTURE_COMPLETED ||
    closeReason === BOOKING_CLOSE_REASONS.DEPARTURE_CANCELLED ||
    closeReason === BOOKING_CLOSE_REASONS.DEPARTURE_ARCHIVED ||
    closeReason === BOOKING_CLOSE_REASONS.DEPARTURE_INACTIVE
  ) {
    return false;
  }

  if (isTripStarted(trip)) return false;

  return true;
}

/**
 * Returns comprehensive decoupled lifecycle metadata and feature permissions for a trip.
 * Uses case-insensitive normalization and reusable constants.
 * @param {Object} trip - The trip entity or overview summary
 * @param {boolean} [isMember=false] - Whether the viewing user is a confirmed trip member
 */
export function getTripLifecycle(trip, isMember = false) {
  if (!trip) {
    return {
      phase: TRIP_PHASES.UNKNOWN,
      bookingStatus: BOOKING_STATUS.CLOSED,
      inquiryStatus: INQUIRY_STATUS.CLOSED,
      tripSpaceStatus: TRIP_SPACE_STATUS.RESTRICTED,
      isUpcoming: false,
      isBookingClosed: true,
      isStarted: false,
      isCompleted: false,
      isCancelled: false,
      isArchived: false,
      isSoldOut: false,
      canInquire: false,
      canBook: false,
      canBookMore: false,
      canAccessTripSpace: false,
      isGroupChatActive: false,
      isGroupChatHistorical: false,
      isLiveMapActive: false,
      statusLabel: TRIP_STATUS_LABELS.UNKNOWN,
      spotsLeft: 0,
    };
  }

  const rawStatus = normalizeStatus(trip.status || trip.trip_status || RAW_TRIP_STATUS.PLANNING);
  const isCancelled = rawStatus === RAW_TRIP_STATUS.CANCELLED;
  const isCompleted = rawStatus === RAW_TRIP_STATUS.COMPLETED;
  const isArchived = rawStatus === RAW_TRIP_STATUS.ARCHIVED || rawStatus === RAW_TRIP_STATUS.DRAFT;
  const isStarted = !isCancelled && !isCompleted && !isArchived && isTripStarted(trip);
  const isUpcoming = !isCancelled && !isCompleted && !isArchived && !isStarted;

  // 1. Determine Trip Phase (Chronological only)
  let phase = TRIP_PHASES.UNKNOWN;
  if (isCancelled) phase = TRIP_PHASES.CANCELLED;
  else if (isCompleted) phase = TRIP_PHASES.COMPLETED;
  else if (isArchived) phase = TRIP_PHASES.ARCHIVED;
  else if (isStarted) phase = TRIP_PHASES.STARTED;
  else if (isUpcoming) phase = TRIP_PHASES.UPCOMING;

  // 2. Determine Inventory & Booking Status
  const knownSpotsLeft = trip.spots_left ?? trip.available_spots ?? getSeatsLeft(trip);
  const hasSeatInfo = knownSpotsLeft != null;
  // Unknown capacity is treated as unlimited so it never reads as sold out.
  const spotsLeft = hasSeatInfo ? Number(knownSpotsLeft) : Number.POSITIVE_INFINITY;
  const isSoldOut = isUpcoming && spotsLeft <= 0;
  const isJoiningClosed = trip.joining_open === false;

  let deadlinePassed = false;
  if (trip.booking_deadline) {
    try {
      const deadline = new Date(trip.booking_deadline).getTime();
      if (!isNaN(deadline) && Date.now() >= deadline) {
        deadlinePassed = true;
      }
    } catch {
      /* ignore */
    }
  }

  let bookingStatus = BOOKING_STATUS.CLOSED;
  if (isUpcoming) {
    if (isSoldOut) {
      bookingStatus = BOOKING_STATUS.SOLD_OUT;
    } else if (isJoiningClosed || deadlinePassed) {
      bookingStatus = BOOKING_STATUS.CLOSED;
    } else {
      bookingStatus = BOOKING_STATUS.OPEN;
    }
  }

  const isBookingClosed = bookingStatus !== BOOKING_STATUS.OPEN;
  const canBook = isUpcoming && bookingStatus === BOOKING_STATUS.OPEN;
  const canBookMore = canBook;

  // 3. Determine Inquiry Status (Allowed for upcoming trips, historical once started)
  const canInquire = isUpcoming;
  const inquiryStatus = canInquire ? INQUIRY_STATUS.OPEN : INQUIRY_STATUS.HISTORICAL;

  // 4. Determine Trip Space Status & Feature Access
  let tripSpaceStatus = TRIP_SPACE_STATUS.RESTRICTED;
  if (isMember) {
    if (isCompleted || isArchived) {
      tripSpaceStatus = TRIP_SPACE_STATUS.HISTORICAL;
    } else if (!isCancelled) {
      tripSpaceStatus = TRIP_SPACE_STATUS.ACTIVE;
    }
  }

  const canAccessTripSpace = Boolean(isMember);
  const isGroupChatActive = Boolean(isMember) && (isUpcoming || isStarted);
  const isGroupChatHistorical = Boolean(isMember) && (isCompleted || isArchived);
  const isLiveMapActive = Boolean(isMember) && isStarted;

  // 5. Determine Primary Status Label
  let statusLabel = TRIP_STATUS_LABELS.UPCOMING;
  if (isCancelled) {
    statusLabel = TRIP_STATUS_LABELS.CANCELLED;
  } else if (isCompleted) {
    statusLabel = TRIP_STATUS_LABELS.COMPLETED;
  } else if (isArchived) {
    statusLabel = TRIP_STATUS_LABELS.ARCHIVED;
  } else if (isStarted) {
    statusLabel = TRIP_STATUS_LABELS.STARTED;
  } else if (isSoldOut) {
    statusLabel = TRIP_STATUS_LABELS.SOLD_OUT;
  } else if (isJoiningClosed) {
    statusLabel = TRIP_STATUS_LABELS.BOOKINGS_CLOSED;
  } else {
    statusLabel = TRIP_STATUS_LABELS.UPCOMING;
  }

  return {
    phase,
    bookingStatus,
    inquiryStatus,
    tripSpaceStatus,
    isUpcoming,
    isBookingClosed,
    isStarted,
    isCompleted,
    isCancelled,
    isArchived,
    isSoldOut,
    canInquire,
    canBook,
    canBookMore,
    canAccessTripSpace,
    isGroupChatActive,
    isGroupChatHistorical,
    isLiveMapActive,
    statusLabel,
    spotsLeft,
    hasSeatInfo,
  };
}

/**
 * Universal evaluator for departure booking status and closing reason.
 * Uses typed constant reasons to prevent string spelling mistakes.
 * @param {Object} trip
 */
export function evaluateTripBookingStatus(trip) {
  if (!trip) {
    return {
      booking_status: BOOKING_STATUS.CLOSED,
      booking_close_reason: BOOKING_CLOSE_REASONS.DEPARTURE_INACTIVE,
      booking_close_label: TRIP_STATUS_LABELS.INACTIVE,
      joining_open: false,
      is_auto_closed: true,
    };
  }

  const lifecycle = getTripLifecycle(trip);

  let closeReason = null;
  if (lifecycle.isCancelled) closeReason = BOOKING_CLOSE_REASONS.DEPARTURE_CANCELLED;
  else if (lifecycle.isCompleted) closeReason = BOOKING_CLOSE_REASONS.DEPARTURE_COMPLETED;
  else if (lifecycle.isArchived) closeReason = BOOKING_CLOSE_REASONS.DEPARTURE_ARCHIVED;
  else if (lifecycle.isStarted) closeReason = BOOKING_CLOSE_REASONS.DEPARTURE_STARTED;
  else if (lifecycle.isSoldOut) closeReason = BOOKING_CLOSE_REASONS.CAPACITY_REACHED;
  else if (lifecycle.isBookingClosed) closeReason = BOOKING_CLOSE_REASONS.AGENCY_CLOSED;

  return {
    booking_status: lifecycle.isBookingClosed ? BOOKING_STATUS.CLOSED : BOOKING_STATUS.OPEN,
    booking_close_reason: closeReason,
    booking_close_label: lifecycle.statusLabel,
    joining_open: lifecycle.canBook,
    is_auto_closed: lifecycle.isBookingClosed && closeReason !== BOOKING_CLOSE_REASONS.AGENCY_CLOSED,
  };
}
