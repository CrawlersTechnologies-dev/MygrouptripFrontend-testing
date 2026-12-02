import { test, expect } from '@playwright/test';

const trip = {
  trip_id: 'tour-one', tour_id: 'tour-one', departure_id: 'departure-one', title: 'Confirmed seat count trip',
  name: 'Confirmed seat count trip', slug: 'tour-one', creator_type: 'PROFESSIONAL', host_profile_id: 'host-one',
  agency_name: 'Fixture operator', status: 'PUBLISHED', booking_status: 'OPEN', online_booking_enabled: true,
  travel_date: '2099-12-01', end_date: '2099-12-03', available_seats: 20, total_seats: 30, unit_price: 18500,
};
const booking = (id: string, seats: number, departure = 'departure-one', status = 'CONFIRMED', userId = 'traveler-one') => ({
  booking_id: id, user_id: userId, status, payment_status: status === 'CONFIRMED' ? 'PAID' : 'PENDING',
  can_view_ticket: status === 'CONFIRMED', created_at: '2026-10-31T00:00:00Z',
  items: [{ quantity: seats, departure_id: departure, departure: { departure_id: departure, tour: { tour_id: 'tour-one', title: trip.title } } }],
});

test('confirmed seat total updates from one to three, survives reload, and stays scoped to the traveler', async ({ page }) => {
  test.setTimeout(60000);
  let userId = 'traveler-one';
  const bookings = [booking('first', 1)];
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'mock-confirmed-seat-count'));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let json: unknown = [];
    if (path.endsWith('/auth/me')) json = { user: { user_id: userId, name: 'Traveler', role: 'USER', account_type: 'USER' } };
    else if (path.endsWith('/tours/bookings/my')) json = userId === 'traveler-one' ? bookings : [booking('other-user', 4, 'departure-one', 'CONFIRMED', userId)];
    else if (path.endsWith('/trips/tour-one')) json = trip;
    await route.fulfill({ json });
  });
  await page.goto('/user/trips/tour-one/overview');
  const bar = page.locator('.trip-booking-bottom-bar');
  await expect(bar.getByText('1 Seat Booked', { exact: true })).toBeVisible({ timeout: 15000 });
  bookings.push(booking('second', 2), booking('second', 2), booking('different-departure', 9, 'departure-two'), booking('pending', 9, 'departure-one', 'PENDING_PAYMENT'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(bar.getByText('3 Seats Booked', { exact: true })).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(bar.getByText('3 Seats Booked', { exact: true })).toBeVisible({ timeout: 15000 });
  await page.reload();
  await expect(bar.getByText('3 Seats Booked', { exact: true })).toBeVisible({ timeout: 15000 });
  userId = 'traveler-two';
  await page.reload();
  await expect(bar.getByText('4 Seats Booked', { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(bar.getByText('3 Seats Booked', { exact: true })).toHaveCount(0);
});
