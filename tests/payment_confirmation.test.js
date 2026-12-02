import { normalizeTourBooking } from '../src/lib/bookings.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isConfirmedBooking, getEventBookingState } from '../src/lib/paymentConfirmation.js';
const mobileSource = readFileSync(new URL('../../mygrouptrip_app_cli/src/utils/paymentConfirmation.js', import.meta.url), 'utf8');
const { isConfirmedBooking: mobileConfirmed } = await import(`data:text/javascript;base64,${Buffer.from(mobileSource).toString('base64')}`);
for (const check of [isConfirmedBooking, mobileConfirmed]) {
  for (const value of [null, undefined, {}, { status: 'CONFIRMED' }, { booking_id: 'a', status: 'PENDING' }, { booking_id: 'a', status: 'CONFIRMED', payment_status: 'PENDING' }, { booking_id: 'a', status: 'CANCELLED', verified: true }]) assert.equal(check(value), false);
  for (const value of [{ booking_id: 'a', status: 'CONFIRMED' }, { order_id: 'a', booking_status: 'CONFIRMED', payment_status: 'PAID' }, { booking_id: 'a', verified: true }]) assert.equal(check(value), true);
}
// Exercise the real parent callback: a null checkout result must not create receipt state.
const source = readFileSync(new URL('../src/screens/marketplace/TripBookingScreen.tsx', import.meta.url), 'utf8');
const marker = 'const handleBookingSuccess = (verifyRes: any) => {';
const start = source.indexOf(marker) + marker.length;
const body = source.slice(start, source.indexOf('\n    const booking', start));
let navigatedToMyBookings = false;
new Function('verifyRes', 'isConfirmedBooking', 'toast', 'navigate', body)(
  null,
  isConfirmedBooking,
  { info() { } },
  (path) => { if (path === '/user/my-bookings') navigatedToMyBookings = true; }
);
assert.equal(navigatedToMyBookings, true);
console.log('Web and mobile confirmation regressions passed.');

for (const value of [null, {}, { status: 'pending', payment_status: 'pending' }, { status: 'created' }, { status: 'confirmed', payment_status: 'pending' }, { status: 'confirmed', payment_status: 'pending', total_price: 0 }]) assert.equal(getEventBookingState(value), 'processing');
for (const value of [{ status: 'cancelled', payment_status: 'completed' }, { status: 'expired' }, { status: 'confirmed', payment_status: 'refunded' }]) assert.equal(getEventBookingState(value), 'failed');
for (const value of [{ status: 'confirmed', payment_status: 'completed' }, { status: 'checked_in', payment_status: 'paid' }, { status: 'confirmed', total_price: 0 }]) assert.equal(getEventBookingState(value), 'confirmed');
console.log('Event ticket state regressions passed.');

const pendingTour = normalizeTourBooking({ booking_id: 'pending', status: 'PENDING_PAYMENT', provider_order_id: 'cf-a', total_price_inr: 100, tickets: [{ qr_code_hash: 'must-not-render' }] });
assert.equal(pendingTour.qr_code_hash, null);
assert.equal(pendingTour.can_view_ticket, false);
assert.notEqual(pendingTour.amount_paid, 100);
const paidTour = normalizeTourBooking({ booking_id: 'paid', status: 'CONFIRMED', provider_order_id: 'cf-b', provider_payment_id: 'payment-b', paid_at: '2026-10-26', total_price_inr: 100, tickets: [{ qr_code_hash: 'stored-qr' }] });
assert.equal(paidTour.qr_code_hash, 'stored-qr');
assert.equal(paidTour.amount_paid, 100);
assert.equal(normalizeTourBooking({ booking_id: 'expired', status: 'EXPIRED', payment_status: 'EXPIRED', total_price_inr: 100 }).booking_status, 'EXPIRED');
assert.equal(getEventBookingState({ status: 'confirmed', payment_status: 'completed', refund_status: 'pending' }), 'processing');
console.log('Booking money and ticket eligibility regressions passed.');
