// Data-driven helpers for agency departures; mirrors mygrouptrip_app_cli/src/utils/agencyTrip.js.

/** Online checkout is server-controlled; without the flag packages fall back to agency chat. */
export const isOnlineBookingEnabled = (trip) => trip?.online_booking_enabled === true;

export function isAgencyVerified(trip) {
  if (typeof trip?.agency_verified === "boolean") return trip.agency_verified;
  const status = String(trip?.host_profile?.status || trip?.agency_status || "").toLowerCase();
  return status === "approved" || status === "verified";
}

/** Seat capacity as reported by the backend; `null` when the agency hasn't set one. */
export function getSeatCapacity(trip) {
  const capacity = Number(trip?.max_members || trip?.total_seats || trip?.seat_capacity || 0);
  return capacity > 0 ? capacity : null;
}

export function getDurationLabel(trip) {
  if (trip?.duration) return trip.duration;
  const days = Number(trip?.duration_days || 0);
  if (days <= 0) return null;
  const nights = trip?.duration_nights != null ? Number(trip.duration_nights) : Math.max(0, days - 1);
  return `${days}D / ${nights}N`;
}

export function getSeatsLeft(trip) {
  if (trip?.available_seats != null) return Math.max(0, Number(trip.available_seats));
  const capacity = getSeatCapacity(trip);
  if (capacity == null) return null;
  return Math.max(0, capacity - Number(trip?.member_count ?? trip?.booked_seats ?? 0));
}
