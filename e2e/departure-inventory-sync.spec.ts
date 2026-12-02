import { test, expect, type WebSocketRoute } from '@playwright/test';

test('checkout follows exact-departure inventory and closure without creating an order', async ({ page }) => {
  const trip = { trip_id: 'tour-one', tour_id: 'tour-one', departure_id: 'departure-one', title: 'Inventory fixture',
    slug: 'tour-one', creator_type: 'PROFESSIONAL', host_profile_id: 'host-one', status: 'PUBLISHED',
    booking_status: 'OPEN', online_booking_enabled: true, agency_verified: true,
    travel_date: '2099-12-01', start_date: '2099-12-01', end_date: '2099-12-03',
    available_seats: 2, total_seats: 14, booked_seats: 12, unit_price: 18500 };
  let inventory = { departure_id: 'departure-one', tour_id: 'tour-one', status: 'OPEN', availability_status: 'OPEN',
    available_seats: 2, total_seats: 14, booked_seats: 12, held_seats: 0, price_inr: 18500,
    start_date: '2099-12-01', end_date: '2099-12-03' };
  let socket: WebSocketRoute | undefined;
  let orders = 0;
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'mock-inventory-sync'));
  await page.routeWebSocket(/\/api\/ws\/trips\/tour-one\/inventory/, ws => { socket = ws; });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let json: unknown = [];
    if (path.endsWith('/auth/me')) json = { user: { user_id: 'traveler-one', name: 'Traveler', role: 'USER' } };
    else if (path.includes('/trips/public/')) json = trip;
    else if (path.endsWith('/tours/departures/departure-one')) json = inventory;
    else if (path.endsWith('/tours/tour-one/departures')) json = [inventory];
    else if (path.endsWith('/checkout/recover')) json = { state: 'NONE' };
    else if (path.endsWith('/checkout') || path.endsWith('/hold')) orders++;
    await route.fulfill({ json });
  });
  await page.goto('/fixture/tour-one/book');
  const soldOut = page.getByText('All Seats Booked', { exact: true }).first();
  await expect.poll(() => Boolean(socket)).toBe(true);
  // A sibling date cannot overwrite or close the selected departure.
  socket!.send(JSON.stringify({ type: 'TRIP_INVENTORY_UPDATED', event_id: 'sibling', payload: { tripId: 'tour-one', departureId: 'departure-two', availableQuantity: 0, status: 'SOLD_OUT' } }));
  await expect(soldOut).toHaveCount(0);
  inventory = { ...inventory, booked_seats: 14, available_seats: 0, status: 'SOLD_OUT', availability_status: 'SOLD_OUT' };
  const notify = () => socket!.send(JSON.stringify({ type: 'TRIP_INVENTORY_UPDATED', event_id: Math.random().toString(), payload: { tripId: 'tour-one', departureId: 'departure-one', refresh_required: true } }));
  notify();
  await expect(soldOut).toBeVisible();
  await expect(page.getByRole('button', { name: 'View other available departure dates' })).toBeVisible();
  inventory = { ...inventory, booked_seats: 12, available_seats: 2, status: 'CLOSED', availability_status: 'CLOSED' };
  notify();
  await expect(page.getByText("Online booking isn't open for this departure", { exact: true })).toBeVisible();
  inventory = { ...inventory, status: 'OPEN', availability_status: 'OPEN' };
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByText("Online booking isn't open for this departure", { exact: true })).toHaveCount(0);
  expect(orders).toBe(0);
});

test('a recovered checkout can resume its own held seats but cannot override administrative closure', async ({ page }) => {
  let status = 'SOLD_OUT';
  let socket: WebSocketRoute | undefined;
  const trip = { trip_id: 'tour-one', tour_id: 'tour-one', departure_id: 'departure-one', title: 'Held inventory fixture',
    slug: 'tour-one', creator_type: 'PROFESSIONAL', host_profile_id: 'host-one', status: 'PUBLISHED',
    booking_status: 'SOLD_OUT', online_booking_enabled: false, agency_verified: true,
    travel_date: '2099-12-01', available_seats: 0, total_seats: 14, booked_seats: 12, held_seats: 2, unit_price: 18500 };
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'mock-inventory-held'));
  await page.routeWebSocket(/\/api\/ws\/trips\/tour-one\/inventory/, ws => { socket = ws; });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const inventory = { departure_id: 'departure-one', tour_id: 'tour-one', status, available_seats: 0, total_seats: 14, booked_seats: 12, held_seats: 2, price_inr: 18500 };
    let json: unknown = [];
    if (path.endsWith('/auth/me')) json = { user: { user_id: 'traveler-one', name: 'Traveler', role: 'USER' } };
    else if (path.includes('/trips/public/')) json = trip;
    else if (path.endsWith('/tours/departures/departure-one')) json = inventory;
    else if (path.endsWith('/tours/tour-one/departures')) json = [inventory];
    else if (path.endsWith('/checkout/recover')) json = { state: 'READY', booking_id: 'held-booking', seats_count: 2, payment_session_id: 'mock-session', cashfree_env: 'sandbox', expires_at: new Date(Date.now() + 600000).toISOString() };
    await route.fulfill({ json });
  });
  await page.goto('/fixture/tour-one/book');
  await expect(page.getByText('You have an active booking on hold. You can resume payment or release these seats.', { exact: true })).toBeVisible();
  await expect.poll(() => Boolean(socket)).toBe(true);
  status = 'CLOSED';
  socket!.send(JSON.stringify({ type: 'TRIP_INVENTORY_UPDATED', event_id: 'closed', payload: { tripId: 'tour-one', departureId: 'departure-one', refresh_required: true } }));
  await expect(page.getByText('You have an active booking on hold. You can resume payment or release these seats.', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'View other available departure dates' })).toBeVisible();
});
