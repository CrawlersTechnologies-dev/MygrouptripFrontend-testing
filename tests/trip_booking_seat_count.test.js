import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeMyBookings, summarizeTripBookings } from '../src/lib/bookings.js';
const trip = { trip_id: 'tour-one', tour_id: 'tour-one', departure_id: 'departure-one' };
const booking = (id, seats, departure = 'departure-one', status = 'CONFIRMED') => ({
  booking_id: id, user_id: 'traveler-one', status, can_view_ticket: status === 'CONFIRMED',
  payment_status: status === 'CONFIRMED' ? 'PAID' : 'PENDING',
  items: [{ quantity: seats, departure_id: departure, departure: { departure_id: departure, tour: { tour_id: 'tour-one' } } }],
});
const summarize = rows => summarizeTripBookings(rows, trip, [], 'traveler-one');

test('one confirmed seat followed by two confirmed seats totals three', () => {
  const rows = mergeMyBookings([], [booking('first', 1), booking('second', 2)]);
  assert.equal(summarize(rows).seats, 3);
  assert.equal(summarize(rows).booking.seats, 1); // individual receipt remains one booking
});
test('does not count another departure, traveler, cancelled, refunded, or pending bookings', () => {
  const other = { ...booking('other-user', 7), user_id: 'traveler-two' };
  const refunded = { ...booking('refunded', 8), payment_status: 'REFUNDED' };
  const rows = mergeMyBookings([], [booking('good', 3), booking('other-date', 9, 'departure-two'), other,
    booking('cancelled', 9, 'departure-one', 'CANCELLED'), booking('pending', 9, 'departure-one', 'PENDING_PAYMENT'), refunded]);
  assert.equal(summarize(rows).seats, 3);
});
test('repeated server rows and repeated refreshes never add the seats twice', () => {
  const rows = mergeMyBookings([], [booking('first', 1), booking('first', 1), booking('second', 2)]);
  assert.equal(summarize(rows).seats, 3);
  assert.equal(summarize(rows).seats, 3);
});
test('legacy agency orders are summed for the matching trip only', () => {
  const rows = mergeMyBookings([
    { order_id: 'first', trip_id: 'legacy-one', seats: 1, booking_status: 'CONFIRMED', payment_status: 'PAID' },
    { order_id: 'second', trip_id: 'legacy-one', seats: 2, booking_status: 'CONFIRMED', payment_status: 'PAID' },
    { order_id: 'unrelated', trip_id: 'legacy-one-extra', seats: 8, booking_status: 'CONFIRMED', payment_status: 'PAID' },
  ], []);
  assert.equal(summarizeTripBookings(rows, { trip_id: 'legacy-one' }).seats, 3);
});

test('unknown or invalid quantities do not invent a one-seat booking', () => {
  const row = booking('unknown', 0);
  assert.equal(summarize(mergeMyBookings([], [row])).seats, 0);
});
test('checked-in seats still count and duplicate feed entries count once', () => {
  const row = { order_id: 'same-order', booking_id: 'same-booking', trip_id: 'legacy-one', seats: 2,
    booking_status: 'CHECKED_IN', payment_status: 'PAID' };
  assert.equal(summarizeTripBookings([row, { ...row }], { trip_id: 'legacy-one' }).seats, 2);
});
