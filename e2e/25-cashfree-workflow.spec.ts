import { test, expect } from '@playwright/test';

test('admin can run a reasoned preview without requesting transfers', async ({ page }) => {
  let runs = 0;
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'test-admin'));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let data: any = [];
    if (path.endsWith('/auth/me')) data = { user: { user_id: 'admin1', role: 'ADMIN', name: 'Admin', account_status: 'ACTIVE' } };
    else if (path.endsWith('/finance/settlement-controls')) data = { revision: 0, mode: 'PREVIEW', paused: true, clearance_hours: 24, per_release_limit_paise: '0', daily_limit_paise: '0', automatic_releases_enabled: false };
    else if (path.endsWith('/finance/settlements')) data = { metrics: {}, settlements: [] };
    else if (path.endsWith('/finance/payout-automation/preview')) { runs++; expect(route.request().postDataJSON()).toEqual({ reason: 'Check sandbox departures' }); data = { accepted: true, preview_only: true }; }
    else if (path.endsWith('/finance/payout-automation')) data = { schema_ready: true, environment: 'SANDBOX', sandbox_only: true, payouts_configured: false, running: false, interval_minutes: 15, last_run: runs ? { started_at: '2026-10-27T10:00:00Z', checked: 3, reconciled: 0, errors: 1 } : null };
    await route.fulfill({ json: data });
  });
  await page.goto('/admin/payouts');
  await page.getByRole('button', { name: 'Reject optional', exact: true }).click();
  const monitor = page.getByLabel('Payout automation monitor', { exact: true });
  await expect(monitor.getByRole('button', { name: 'Run preview checks' })).toBeDisabled();
  await monitor.getByLabel('Reason for preview run').fill('Check sandbox departures');
  await monitor.getByRole('button', { name: 'Run preview checks' }).click();
  await expect(monitor.getByRole('status')).toContainText('3 departures checked'); expect(runs).toBe(1);
});

for (const price of [0, 250]) test(`traveler quote ${price} never silently changes to another amount`, async ({ page }) => {
  let gateway = 0, checkout = 0;
  await page.addInitScript(() => {
    localStorage.setItem('mgt_token', 'test-traveler');
    (window as any).Cashfree = class { checkout() { (window as any).__gatewayCalls = ((window as any).__gatewayCalls || 0) + 1; return Promise.resolve({}); } };
  });
  await page.route('**/sdk.cashfree.com/**', async route => { gateway++; await route.abort(); });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname; let data: any = [];
    if (path.endsWith('/auth/me')) data = { user: { user_id: 'traveler1', name: 'Traveler', email: 'traveler@example.invalid', role: 'USER', account_status: 'ACTIVE' } };
    else if (path.includes('/checkout')) { checkout++; data = { booking_id: 'b1', payment_provider: 'cashfree', total_price_paise: '99900', payment_session_id: 'must_not_open' }; }
    else if (path.includes('/trips/public/')) data = { trip_id: 'sandbox-quote', public_trip_id: 'sandbox-quote', slug: 'sandbox-quote', title: 'Sandbox quote trip', name: 'Sandbox quote trip', tour_id: 'tour1', departure_id: 'dep1', creator_type: 'PROFESSIONAL', host_profile_id: 'host1', operator_slug: 'sandbox', agency_name: 'Sandbox Agency', unit_price: price, price_per_person: price, online_booking_enabled: true, agency_verified: true, status: 'PUBLISHED', travel_date: '2099-12-01', end_date: '2099-12-03', joining_open: true, booking_status: 'OPEN', total_seats: 10, available_seats: 10, departures: [{ departure_id: 'dep1', start_date: '2099-12-01', end_date: '2099-12-03', status: 'OPEN', total_seats: 10, price_paise: String(price * 100) }] };
    await route.fulfill({ json: data });
  });
  await page.goto('/sandbox/sandbox-quote/book');
  await page.getByRole('button', { name: 'Reject optional', exact: true }).click();
  const dialog = page.getByRole('region', { name: 'Book seats' });
  if (price === 0) {
    await expect(dialog.getByRole('button', { name: 'Price unavailable', exact: true })).toBeDisabled();
    expect(checkout).toBe(0);
  } else {
    await expect(dialog.getByText('₹250', { exact: true }).last()).toBeVisible();
    await dialog.getByRole('button', { name: 'Pay ₹250', exact: true }).click();
    await expect(dialog.getByText(/price changed or is unavailable/i)).toBeVisible(); expect(checkout).toBe(1);
  }
  expect(gateway).toBe(0); expect(await page.evaluate(() => (window as any).__gatewayCalls || 0)).toBe(0);
  await page.screenshot({ path: `/private/tmp/traveler-quote-${price}-${test.info().project.name}.png` });
});
