import { getPublicTripUrl } from "@/lib/utils";

type TripLike = Record<string, any> | null | undefined;

/** Placeholder operator segment for links that only know a trip id. */
export const ID_ONLY_TRIP_SEGMENT = "trip";

/**
 * The booking page lives under the `/:operator/:trip` route. Trips whose public
 * URL has another shape (or callers that only know an id) use the placeholder
 * segment; the booking page then looks the trip up by id alone.
 * `from` is where the traveler returns afterwards, when it isn't the trip page.
 */
export function getTripBookingUrl(trip: TripLike, from?: string | null): string {
  const base: string = getPublicTripUrl(trip);
  const id = trip?.public_trip_id || trip?.slug || trip?.trip_id || trip?.id || "";
  const isOperatorUrl = /^\/(?!trips\/|tours\/|community-trips\/)[^/]+\/[^/]+$/.test(base);
  const path = isOperatorUrl ? `${base}/book` : `/${ID_ONLY_TRIP_SEGMENT}/${encodeURIComponent(id)}/book`;
  return from && from !== base ? `${path}?from=${encodeURIComponent(from)}` : path;
}

/** Shapes a payment verification response into the booking the boarding pass renders. */
export function toConfirmedBooking(verifyRes: any, trip: TripLike, user: TripLike) {
  return verifyRes?.booking || verifyRes?.order || {
    order_reference: verifyRes?.order_reference || verifyRes?.reference_id,
    booking_reference: verifyRes?.booking_reference,
    order_id: verifyRes?.order_id,
    booking_id: verifyRes?.booking_id,
    tickets: verifyRes?.tickets || [],
    qr_code_hash: verifyRes?.qr_code_hash || null,
    seats: verifyRes?.seats || verifyRes?.seats_confirmed || verifyRes?.ticket_count || 1,
    amount_paid: verifyRes?.amount_paid ?? verifyRes?.total_price_inr ?? null,
    travel_date: trip?.travel_date || trip?.start_date,
    start_location: trip?.start_location || trip?.start_city,
    trip_name: trip?.title || trip?.name,
    agency_name: trip?.agency_name || trip?.host_display_name,
    booking_status: verifyRes?.status || verifyRes?.booking_status,
    payment_status: verifyRes?.payment_status,
    passenger_name: verifyRes?.passenger_details?.name || user?.name,
    passenger_email: verifyRes?.passenger_details?.email || user?.email,
    passenger_phone: verifyRes?.passenger_details?.phone || user?.phone,
  };
}

/** The trip page reads this cache so the pass shows before My Bookings has caught up. */
export function rememberConfirmedBooking(trip: TripLike, booking: unknown, extraKeys: string[] = []) {
  try {
    const serialized = JSON.stringify(booking);
    const keys = [trip?.trip_id, trip?.id, trip?.slug, trip?.public_trip_id, ...extraKeys].filter(Boolean);
    for (const key of new Set(keys)) sessionStorage.setItem(`mgt_booking_${key}`, serialized);
  } catch { }
}
