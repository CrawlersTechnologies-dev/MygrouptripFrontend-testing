import { test, expect, type Page, type WebSocketRoute } from '@playwright/test';

const USER = { user_id: 'socket_user', name: 'Socket Traveler', email: 'socket@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };
const TRIP = {
  trip_id: 'public-socket-trip', public_trip_id: 'public-socket-trip', slug: 'public-socket-trip', db_trip_id: 'trip_socket_internal',
  name: 'Socket Test Trip', title: 'Socket Test Trip', start_location: 'Bengaluru, India', destination: 'Goa, India', creator_type: 'INDIVIDUAL', leader_id: USER.user_id, visibility: 'public',
  travel_date: '2099-12-01', travel_time: '09:00', end_date: '2099-12-03', max_members: 10, member_count: 1, available_seats: 9,
  vehicle_type: 'Car', status: 'planning', joining_open: true, booking_status: 'OPEN', members: []
};
const AGENCY = {
  ...TRIP, name: 'Socket Agency Trip', title: 'Socket Agency Trip', creator_type: 'PROFESSIONAL', host_profile_id: 'host_socket',
  agency_name: 'Socket Agency', operator_slug: 'socketagency', price_per_person: 1000, status: 'PUBLISHED'
};

async function setup(page: Page, signedIn = true, bearer = false) {
  await page.route('**/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', route => route.fulfill({
    status: signedIn ? 200 : 401, contentType: 'application/json',
    body: JSON.stringify(signedIn ? { user: USER, permissions: ['USER'] } : { detail: 'Not authenticated' })
  }));
  await page.addInitScript(({ bearer }) => {
    localStorage.removeItem('mgt_token'); localStorage.removeItem('token');
    if (bearer) localStorage.setItem('mgt_token', 'mock-bearer-token');
    document.cookie = 'mgt_cookie_consent=' + encodeURIComponent(JSON.stringify({ analytics: false, marketing: false })) + '; path=/';
    const Native = window.WebSocket;
    (window as any).__socketCalls = [];
    window.WebSocket = class extends Native {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        (window as any).__socketCalls.push({ url: String(url), protocols: protocols || [] });
      }
    };
  }, { bearer });
  if (signedIn && !bearer) await page.context().addCookies([{ name: 'access_token', value: 'mock-cookie-session', url: 'http://localhost:8001', httpOnly: true, sameSite: 'Lax' }]);
  const sockets: WebSocketRoute[] = [];
  await page.routeWebSocket('**/api/ws/**', ws => { sockets.push(ws); });
  return sockets;
}

async function tripApi(page: Page, trip = TRIP) {
  await page.route('**/api/trips/public/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(trip) }));
  await page.route('**/api/trips/*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(trip) }));
  await page.route('**/api/trips/*/members', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ user_id: USER.user_id, name: USER.name, request_status: 'approved' }]) }));
  await page.route('**/api/trips/*/dashboard', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await page.route('**/api/trips/*/chat*', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
}

const frame = (available: number, status = 'OPEN') => JSON.stringify({
  type: 'TRIP_INVENTORY_UPDATED', payload: {
    tripId: TRIP.db_trip_id, totalCapacity: 10, heldQuantity: 2, bookedQuantity: 6,
    availableQuantity: available, bookingStatus: status, joiningOpen: status === 'OPEN',
  }
});

test('cookie-only login opens notifications, tracking and group chat using the database room', async ({ page }) => {
  const sockets = await setup(page); await tripApi(page);
  await page.goto('/user/trips/public-socket-trip?view=features&feature=chat');
  await expect.poll(() => sockets.map(ws => new URL(ws.url()).pathname)).toEqual(expect.arrayContaining([
    '/api/ws/notifications', '/api/ws/trips/trip_socket_internal/track', '/api/ws/trips/trip_socket_internal/chat',
  ]));
  const chat = sockets.find(ws => ws.url().endsWith('/chat'))!;
  chat.send(JSON.stringify({ type: 'message', data: { msg_id: 'ws_message_1', user_id: 'other_member', user_name: 'Other Traveler', text: 'Live cookie chat message', created_at: new Date().toISOString() } }));
  await expect(page.getByText('Live cookie chat message', { exact: true })).toBeVisible();
  const calls = await page.evaluate(() => (window as any).__socketCalls.filter((call: any) => new URL(call.url).pathname.startsWith('/api/ws/')));
  expect(calls.every((call: any) => call.protocols.length === 0 && !new URL(call.url).search)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
});

test('bearer sessions retain subprotocol authentication without putting tokens in URLs', async ({ page }) => {
  const sockets = await setup(page, true, true);
  await page.goto('/user/trips');
  await expect.poll(() => sockets.some(ws => ws.url().endsWith('/notifications'))).toBe(true);
  const calls = await page.evaluate(() => (window as any).__socketCalls.filter((call: any) => new URL(call.url).pathname.startsWith('/api/ws/')));
  expect(calls.every((call: any) => JSON.stringify(call.protocols) === JSON.stringify(['mgt_token', 'mock-bearer-token']))).toBe(true);
  expect(calls.every((call: any) => !new URL(call.url).search)).toBe(true);
});

test('overview inventory changes update in place and leave agency/public IDs unchanged', async ({ page }) => {
  const sockets = await setup(page); await tripApi(page, AGENCY as any);
  await page.goto('/user/trips/public-socket-trip/overview');
  await expect(page.getByText('9 seats left', { exact: true })).toBeVisible();
  await expect.poll(() => sockets.filter(ws => ws.url().endsWith('/inventory')).length).toBe(1);
  const inventory = sockets.find(ws => ws.url().endsWith('/inventory'))!;
  expect(new URL(inventory.url()).pathname).toBe('/api/ws/trips/trip_socket_internal/inventory');
  const heading = await page.getByRole('heading', { name: 'Socket Agency Trip', exact: true }).first().elementHandle();
  inventory.send(frame(2));
  await expect(page.getByText('2 seats left', { exact: true })).toBeVisible();
  expect(await heading?.evaluate(el => el.isConnected)).toBe(true);
  inventory.send(frame(0, 'CLOSED'));
  await expect(page.getByText('Sold out • Bookings closed', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Departure Concluded', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'View Profile', exact: true })).toHaveAttribute('href', '/tour-operators/socketagency');
  await expect(page).toHaveURL(/\/user\/trips\/public-socket-trip\/overview$/);
});

test('public trip cards receive aggregate updates without one socket per card', async ({ page }) => {
  const sockets = await setup(page, false);
  await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([AGENCY, { ...AGENCY, trip_id: 'another-public', public_trip_id: 'another-public', slug: 'another-public', db_trip_id: 'another_internal', name: 'Another Trip', title: 'Another Trip' }]) }));
  await page.goto('/trips');
  await expect(page.getByTestId('marketplace-trip-card').filter({ hasText: 'Socket Agency Trip' })).toBeVisible();
  await expect.poll(() => sockets.filter(ws => ws.url().endsWith('/inventory')).length).toBe(1);
  const inventory = sockets.find(ws => ws.url().endsWith('/inventory'))!;
  expect(new URL(inventory.url()).pathname).toBe('/api/ws/trips/inventory');
  inventory.send(frame(2));
  await expect(page.getByText('2 seats left', { exact: true })).toBeVisible();
  await expect(page.getByText('9 seats left', { exact: true })).toBeVisible();
  inventory.send(frame(2, 'CLOSED'));
  await expect(page.getByText('Bookings closed', { exact: true })).toBeVisible();
  expect(sockets.some(ws => ws.url().endsWith('/notifications'))).toBe(false);
});

test('signed-in package cards update held seats and booking status', async ({ page }) => {
  const sockets = await setup(page);
  await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([AGENCY]) }));
  await page.goto('/trips');
  await expect(page.getByTestId('marketplace-trip-card').filter({ hasText: 'Socket Agency Trip' })).toBeVisible();
  await expect.poll(() => sockets.some(ws => ws.url().endsWith('/inventory'))).toBe(true);
  const inventory = sockets.find(ws => ws.url().endsWith('/inventory'))!;
  inventory.send(frame(2));
  await expect(page.getByText('2 seats left', { exact: true })).toBeVisible();
  inventory.send(frame(2, 'CLOSED'));
  await expect(page.getByText('Bookings closed', { exact: true })).toBeVisible();
});
test('reconnects transient failures but stops after an authentication denial', async ({ page }) => {
  const sockets = await setup(page);
  await page.goto('/user/trips');
  await expect.poll(() => sockets.filter(ws => ws.url().endsWith('/notifications')).length).toBe(1);
  await sockets.find(ws => ws.url().endsWith('/notifications'))!.close({ code: 1012, reason: 'Test restart' });
  await expect.poll(() => sockets.filter(ws => ws.url().endsWith('/notifications')).length, { timeout: 6000 }).toBe(2);
  await sockets.filter(ws => ws.url().endsWith('/notifications'))[1].close({ code: 4401, reason: 'Test denied' });
  await page.waitForTimeout(3500);
  expect(sockets.filter(ws => ws.url().endsWith('/notifications')).length).toBe(2);
});

test('logout closes account sockets without reconnecting', async ({ page }) => {
  const sockets = await setup(page);
  await page.route('**/api/auth/logout', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}', headers: { 'set-cookie': 'access_token=; Path=/; Max-Age=0' } }));
  let closed = false;
  await page.goto('/user/settings');
  await expect.poll(() => sockets.some(ws => ws.url().endsWith('/notifications'))).toBe(true);
  sockets.find(ws => ws.url().endsWith('/notifications'))!.onClose(() => { closed = true; });
  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, contentType: 'application/json', body: '{"detail":"Not authenticated"}' }));
  await page.getByTestId('account-signout-btn').click();
  await expect.poll(() => closed).toBe(true);
  await page.waitForTimeout(3500);
  expect(sockets.filter(ws => ws.url().endsWith('/notifications')).length).toBe(1);
});
