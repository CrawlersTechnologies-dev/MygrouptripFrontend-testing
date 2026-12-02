import { isConfirmedBooking } from "./paymentConfirmation.js";

/**
 * My Bookings reads two server feeds:
 *  - /agency/bookings/my : legacy agency-trip PaymentOrders + commercial-trip memberships
 *  - /tours/bookings/my  : canonical tour Booking rows (Tour → Departure)
 * The agency feed skips orders whose event_id is a tour, so the two never describe
 * the same record. Rows are keyed by source + server ID, never by a display value.
 */


const TOUR_STATUS = {
  CONFIRMED: { booking_status: "CONFIRMED", payment_status: "PAID" },
  CANCELLED: { booking_status: "CANCELLED", payment_status: "CANCELLED" },
  REFUNDED: { booking_status: "CANCELLED", payment_status: "REFUNDED" },
  EXPIRED: { booking_status: "EXPIRED", payment_status: "EXPIRED" },
  PENDING_PAYMENT: { booking_status: "PAYMENT_PENDING", payment_status: "PENDING" },
};

function seatQuantity(value) {
  const count = Number(value);
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function normalizeTourBooking(booking) {
  const items = Array.isArray(booking?.items) ? booking.items : [];
  const departure = items.find((i) => i?.departure)?.departure || null;
  const tour = departure?.tour || null;
  const status = { ...(TOUR_STATUS[String(booking?.status || "").toUpperCase()] || {
    booking_status: String(booking?.status || "").toUpperCase(),
    payment_status: "",
  }) };
  const online = Boolean(booking.provider_order_id);
  const canViewTicket = booking.can_view_ticket === true ||
    (booking.can_view_ticket === undefined && String(booking.status).toUpperCase() === 'CONFIRMED' &&
      (!online || Boolean(booking.provider_payment_id && booking.paid_at)));
  status.payment_status = booking.payment_status || (canViewTicket && online ? 'PAID' : online ? 'PENDING' : 'UNKNOWN');
  if (String(booking.refund_status || "").toUpperCase() === "PENDING") status.payment_status = "REFUND_PENDING";
  const received = booking.amount_received ?? (status.payment_status === 'PAID' ? Number(booking.total_price_inr) : null);
  const seats = items.reduce((sum, i) => sum + seatQuantity(i?.quantity), 0)
    || seatQuantity(booking.seats ?? booking.ticket_count)
    || (Array.isArray(booking.tickets) ? booking.tickets.length : 0);
  const publicTourId = tour?.slug || tour?.tour_id || null;
  const ticket = Array.isArray(booking?.tickets) && booking.tickets.length > 0 ? booking.tickets[0] : null;

  return {
    source: "TOUR",
    row_key: `tour:${booking.booking_id}`,
    booking_id: booking.booking_id,
    user_id: booking.user_id || null,
    departure_id: items.find((item) => item?.departure_id)?.departure_id || departure?.departure_id || null,
    order_id: booking.provider_order_id || booking.booking_id,
    order_reference: booking.booking_reference || booking.order_reference || null,
    booking_reference: booking.booking_reference || null,
    trip_id: null,
    tour_id: tour?.tour_id || null,
    detail_url: publicTourId ? `/user/trips/${encodeURIComponent(publicTourId)}/overview` : null,
    trip_name: tour?.title || "",
    travel_date: formatDate(departure?.start_date),
    departure_date_raw: departure?.start_date || null,
    return_date: formatDate(departure?.end_date),
    return_date_raw: departure?.end_date || null,
    duration_days: tour?.duration_days || null,
    duration_nights: tour?.duration_nights ?? null,
    start_location: tour?.start_city || "",
    destination: tour?.destination_city || "",
    cover_url: tour?.cover_image_url || "",
    agency_name: tour?.host?.display_name || "",
    agency_logo: tour?.host?.logo_url || "",
    agency_verified: tour?.host?.status === "approved",
    host_profile_id: tour?.host?.host_id || null,
    seats,
    amount_paid: received,
    payment_provider: booking.payment_provider || null,
    provider_order_id: booking.provider_order_id || null,
    payment_source: booking.payment_source || (online ? "ONLINE" : "MANUAL"),
    can_view_ticket: canViewTicket,
    total_amount: Number(booking.total_price_inr) || 0,
    remaining_balance: booking.remaining_balance ?? (received == null ? null : Math.max(0, Number(booking.total_price_inr) - received)),
    qr_code_hash: canViewTicket ? ticket?.qr_code_hash || null : null,
    ...status,
    booked_at: booking.created_at || null,
  };
}

export function normalizeAgencyBooking(booking) {
  return {
    ...booking,
    source: "AGENCY",
    row_key: `agency:${booking.order_id || booking.booking_id}`,
    detail_url: booking.trip_id ? `/user/trips/${encodeURIComponent(booking.trip_id)}` : null,
    return_date: booking.end_date ? formatDate(booking.end_date) : null,
    travel_time: booking.travel_time || null,
    agency_verified: Boolean(booking.agency_verified),
    qr_code_hash: booking.can_view_ticket === false ? null : booking.qr_code_hash || null,
    total_amount: booking.amount_paid || 0,
    remaining_balance: 0,
  };
}

export function mergeMyBookings(agencyBookings, tourBookings) {
  const rows = [
    ...(Array.isArray(agencyBookings) ? agencyBookings : []).map(normalizeAgencyBooking),
    ...(Array.isArray(tourBookings) ? tourBookings : []).filter((b) => b?.booking_id).map(normalizeTourBooking),
  ];
  const seen = new Set();
  const unique = rows.filter((row) => {
    if (seen.has(row.row_key)) return false;
    seen.add(row.row_key);
    return true;
  });
  return unique.sort((a, b) => new Date(b.booked_at || 0).getTime() - new Date(a.booked_at || 0).getTime());
}

/** Total confirmed seats without combining different departures or duplicate orders. */
export function summarizeTripBookings(rows, trip, identifiers = [], userId) {
  const targetIds = new Set([
    ...identifiers, trip?.trip_id, trip?.id, trip?.slug, trip?.public_trip_id, trip?.tour_id,
  ].filter(Boolean).map(String));
  const departureId = trip?.departure_id ? String(trip.departure_id) : null;
  const seen = new Set();
  const bookings = rows.filter((booking) => {
    if (userId && booking.user_id && String(booking.user_id) !== String(userId)) return false;
    const status = String(booking.booking_status || booking.status || "").toUpperCase();
    const payment = String(booking.payment_status || "").toUpperCase();
    if (["CANCELLED", "REFUNDED", "FAILED", "EXPIRED"].includes(status) ||
        ["CANCELLED", "REFUNDED", "FAILED", "EXPIRED", "PENDING", "REFUND_PENDING"].includes(payment)) return false;
    const confirmed = isConfirmedBooking(status === "CHECKED_IN"
      ? { ...booking, booking_status: "CONFIRMED" } : booking);
    if (!confirmed) return false;
    const matches = departureId && booking.departure_id
      ? String(booking.departure_id) === departureId
      : [booking.trip_id, booking.trip_slug, booking.tour_id].some(id => id && targetIds.has(String(id)));
    if (!matches) return false;
    const identity = booking.booking_id || booking.order_id;
    if (!identity || seen.has(String(identity))) return false;
    seen.add(String(identity));
    return true;
  });
  const seats = bookings.reduce((sum, booking) => {
    return sum + seatQuantity(booking.seats);
  }, 0);
  return { booking: bookings[0] || null, seats };
}
