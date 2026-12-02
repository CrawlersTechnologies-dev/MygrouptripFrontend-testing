import test from 'node:test';
import assert from 'node:assert/strict';
import { boardingPassValue } from '../src/lib/boardingPass.js';

test('one booking QR covers multiple traveler tickets', () => {
  const booking = { booking_reference: 'B111553423237', booking_id: 'booking-one', seats: 2,
    tickets: [{ qr_code_hash: 'traveler-one' }, { qr_code_hash: 'traveler-two' }] };
  assert.equal(boardingPassValue(booking), 'B111553423237');
});
test('uses booking identity rather than selecting the first traveler ticket', () => {
  assert.equal(boardingPassValue({ booking_id: 'booking-one', tickets: [{ qr_code_hash: 'a' }, { qr_code_hash: 'b' }] }), 'booking-one');
});
test('retains legacy single-pass values without inventing a multi-traveler code', () => {
  assert.equal(boardingPassValue({ qr_code_hash: 'legacy' }), 'legacy');
  assert.equal(boardingPassValue({ tickets: [{ qr_code_hash: 'single' }] }), 'single');
  assert.equal(boardingPassValue({ tickets: [{ qr_code_hash: 'a' }, { qr_code_hash: 'b' }] }), null);
  assert.equal(boardingPassValue({ qr_code_hash: 'first-traveler', tickets: [{ qr_code_hash: 'a' }, { qr_code_hash: 'b' }] }), null);
});
