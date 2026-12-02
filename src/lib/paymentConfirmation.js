/** Accept only a confirmation returned by an authenticated server verification/read. */
export function isConfirmedBooking(result) {
  if (!result || typeof result !== 'object') return false;
  const booking = result.booking || result.order || result;
  if (!booking || !(booking.booking_id || booking.order_id) || booking.can_view_ticket === false) return false;
  const status = String(booking.booking_status || booking.status || result.status || '').toUpperCase();
  const payment = String(booking.payment_status || result.payment_status || '').toUpperCase();
  if (booking.payment_source === 'MANUAL' && booking.can_view_ticket === true && status === 'CONFIRMED') return true;
  if (payment && !['PAID', 'COMPLETED', 'FREE'].includes(payment)) return false;
  return status === 'CONFIRMED' || (result.verified === true && !status);
}

/** Event tickets require both fulfilled booking state and successful payment/free evidence. */
export function getEventBookingState(booking = {}) {
  if (!booking || typeof booking !== 'object') return 'processing';
  const status = String(booking.status || booking.booking_status || '').toUpperCase();
  const payment = String(booking.payment_status || '').toUpperCase();
  if (['FAILED', 'CANCELLED', 'REJECTED', 'EXPIRED', 'REFUNDED'].includes(status) ||
      ['FAILED', 'EXPIRED', 'REFUNDED', 'CANCELLED'].includes(payment)) return 'failed';
  if (String(booking.refund_status || '').toUpperCase() === 'PENDING') return 'processing';
  if (booking.can_view_ticket === false) return 'processing';
  if (['CONFIRMED', 'CHECKED_IN'].includes(status) &&
      (['PAID', 'COMPLETED', 'FREE'].includes(payment) || booking.can_view_ticket === true || (booking.total_price === 0 && !payment))) return 'confirmed';
  return 'processing';
}
