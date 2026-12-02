import { test, expect } from '@playwright/test';

for (const seats of [1, 2, 6]) {
  test(`one booking QR covers ${seats} travelers`, async ({ page }) => {
    const trip = { trip_id: 'group-trip', slug: 'group-trip', title: 'Group boarding fixture', creator_type: 'PROFESSIONAL',
      host_profile_id: 'host-one', tour_id: 'tour-one', departure_id: 'departure-one', status: 'PUBLISHED',
      travel_date: '2099-12-01', online_booking_enabled: true, available_seats: 20, unit_price: 1000 };
    const tickets = Array.from({ length: seats }, (_, index) => ({ ticket_id: `ticket-${index}`, qr_code_hash: `individual-pass-${index}` }));
    await page.addInitScript(() => localStorage.setItem('mgt_token', 'mock-group-boarding'));
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname;
      let json: unknown = [];
      if (path.endsWith('/auth/me')) json = { user: { user_id: 'traveler-one', name: 'Traveler', role: 'USER' } };
      else if (path.includes('/trips/public/')) json = trip;
      else if (path.endsWith('/tours/departures/departure-one')) json = { status: 'OPEN', available_seats: 20 };
      else if (path.endsWith('/tours/bookings/my')) json = [{ booking_id: 'booking-one', booking_reference: 'B111553423237', status: 'CONFIRMED', payment_status: 'PAID', can_view_ticket: true,
        items: [{ quantity: seats, departure_id: 'departure-one', departure: { start_date: trip.travel_date, tour: { tour_id: 'tour-one', title: trip.title } } }], tickets }];
      return route.fulfill({ json });
    });
    await page.goto('/fixture/group-trip/book?booking_id=booking-one');
    const confirmation = page.getByRole('region', { name: 'Booking confirmation', exact: true });
    await expect(confirmation.getByRole('heading', { name: 'Booking confirmed', exact: true })).toBeVisible();
    await expect(confirmation.locator('svg').filter({ has: page.locator('title', { hasText: /^Boarding pass$/ }) })).toHaveCount(1);
    await expect(confirmation.getByText('Boarding QR pass', { exact: true })).toHaveCount(1);
    if (seats > 1) await expect(confirmation.getByText(`Covers all ${seats} travelers in this booking.`, { exact: true })).toBeVisible();
    await page.reload();
    await expect(confirmation.getByText('Boarding QR pass', { exact: true })).toHaveCount(1);
    if (seats > 1) await expect(confirmation.getByText(`Covers all ${seats} travelers in this booking.`, { exact: true })).toBeVisible();
  });
}
