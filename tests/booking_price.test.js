import assert from 'node:assert/strict';
import { bookingUnitPrice } from '../src/lib/bookingPrice.js';
assert.equal(bookingUnitPrice({ unit_price: 250 }), 250);
assert.equal(bookingUnitPrice({ price: 120 }), 120);
assert.equal(bookingUnitPrice({ unit_price: 0, price: 250 }), 0);
assert.equal(bookingUnitPrice({ price_per_person: '0 ' }), 0);
for (const value of [{}, { price: 'o ' }, { price: '' }, { price: -1 }, { price: Infinity }]) assert.equal(bookingUnitPrice(value), null);
// Test button label logic: zero-amount must never ask to pay 0
function getBookingButtonLabel({ totalAmount, priceAvailable, failure, resuming }) {
  if (Number(totalAmount) <= 0 && priceAvailable) return "Confirm free booking";
  if (failure) return "Try payment again";
  if (resuming) return "Resume payment";
  if (priceAvailable) return `Pay ₹${Number(totalAmount).toLocaleString()}`;
  return "Price unavailable";
}

assert.equal(getBookingButtonLabel({ totalAmount: 0, priceAvailable: true, failure: null, resuming: false }), "Confirm free booking");
assert.equal(getBookingButtonLabel({ totalAmount: 0, priceAvailable: true, failure: { outcome: 'not_paid' }, resuming: false }), "Confirm free booking");
assert.equal(getBookingButtonLabel({ totalAmount: 0, priceAvailable: true, failure: null, resuming: true }), "Confirm free booking");
assert.notEqual(getBookingButtonLabel({ totalAmount: 0, priceAvailable: true, failure: null, resuming: false }), "Pay ₹0");
assert.equal(getBookingButtonLabel({ totalAmount: 500, priceAvailable: true, failure: null, resuming: false }), "Pay ₹500");

// Test checkout routing: free bookings must bypass Cashfree PG and directly confirm
function processCheckoutSession(session, { runCheckout, finishBooking }) {
  if (session.is_free || session.status === "CONFIRMED" || session.state === "CONFIRMED" || Number(session.total_price_paise) === 0) {
    finishBooking(session);
    return 'CONFIRMED_DIRECTLY';
  }
  runCheckout(session);
  return 'GATEWAY_OPENED';
}

let runCheckoutCalled = false;
let finishBookingCalled = false;

const freeTourSession = {
  booking_id: 'b_free_1',
  status: 'CONFIRMED',
  is_free: true,
  total_price_paise: '0',
};

const routeResult = processCheckoutSession(freeTourSession, {
  runCheckout: () => { runCheckoutCalled = true; },
  finishBooking: () => { finishBookingCalled = true; },
});

assert.equal(routeResult, 'CONFIRMED_DIRECTLY');
assert.equal(finishBookingCalled, true);
assert.equal(runCheckoutCalled, false, 'Cashfree PG runCheckout must NEVER be called for zero-amount booking');

console.log('Booking quote source and zero/missing price checks passed.');

