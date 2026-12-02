const RECORD_REFERENCE = /^[BTPRVS][0-9]{12}$/;
const SIXTEEN_DIGIT = /^[0-9]{16}$/;
const MGT_REFERENCE = /^MGT-[A-Z0-9]{8}$/;

/**
 * Customer-facing reference for a booking or order, taken only from values the
 * server stored: the new {TYPE LETTER}{12 DIGITS} reference (e.g. B482719368052,
 * P916482735204), the legacy 16-digit reference, or the MGT-XXXXXXXX booking
 * reference. Returns null when neither exists — never derive one from an
 * internal ID, because a derived value cannot be looked up by support.
 */
export function formatOrderReference(orderReference, bookingReference) {
  const order = orderReference == null ? "" : String(orderReference).trim().toUpperCase();
  if (RECORD_REFERENCE.test(order)) return order;
  if (SIXTEEN_DIGIT.test(order)) return order;
  if (MGT_REFERENCE.test(order)) return order;

  const booking = bookingReference == null ? "" : String(bookingReference).trim().toUpperCase();
  if (RECORD_REFERENCE.test(booking)) return booking;
  if (SIXTEEN_DIGIT.test(booking)) return booking;
  if (MGT_REFERENCE.test(booking)) return booking;

  return null;
}

export function displayOrderReference(orderReference, bookingReference) {
  const ref = formatOrderReference(orderReference, bookingReference);
  return ref ? `#${ref}` : "Reference pending";
}

export const formatBookingReference = formatOrderReference;
export const displayBookingReference = displayOrderReference;

const TICKET_REFERENCE = /^(T[0-9]{12}|TICK-[A-Z0-9]{8})$/;

export function formatTicketCode(code) {
  if (code == null) return null;
  const clean = String(code).trim().toUpperCase();
  return TICKET_REFERENCE.test(clean) ? clean : null;
}

export function displayTicketCode(code) {
  const ref = formatTicketCode(code);
  return ref ? `#${ref}` : "Pass pending";
}

