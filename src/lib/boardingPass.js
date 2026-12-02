/** A single booking reference represents every traveler in the confirmed booking. */
export function boardingPassValue(booking) {
  if (!booking) return null;
  const reference = booking.order_reference || booking.booking_reference || booking.booking_id || booking.order_id;
  if (reference) return String(reference);
  const tickets = Array.isArray(booking.tickets) ? booking.tickets : [];
  if (booking.qr_code_hash && tickets.length <= 1) return String(booking.qr_code_hash);
  return tickets.length === 1 ? tickets[0]?.qr_code_hash || null : null;
}
