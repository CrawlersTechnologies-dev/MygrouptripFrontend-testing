import { test, expect } from '@playwright/test';

const routes = ['trips', 'trips/new', 'stories', 'stories/new', 'wishlist', 'settings', 'settings/payment-history', 'gallery', 'payment-history', 'events/my-tickets', 'messages', 'my-bookings', 'profile'];
for (const route of routes) test(`traveler opens /user/${route} without a browser crash`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { localStorage.setItem('mgt_token', 'route-audit-traveler'); localStorage.setItem('mgt_active_mode', 'USER'); });
  await page.route('**/api/**', async request => {
    const path = new URL(request.request().url()).pathname;
    let body: any = [];
    if (path.endsWith('/auth/me')) body = { user: { user_id: 'audit-traveler', name: 'Audit Traveler', email: 'audit@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE', city: 'Bengaluru', country: 'India' } };
    if (request.request().method() !== 'GET') return request.fulfill({ status: 409, json: { detail: 'Disposable browser audit: no real changes.' } });
    await request.fulfill({ json: body });
  });
  await page.goto(`/user/${route}`);
  await expect(page).toHaveURL(new RegExp(`/user/${route}$`));
  await expect(page.locator('main').first()).toBeVisible();
  await expect(page.getByTestId('nav-profile-trigger')).toBeAttached();
  await expect(page.locator('main').first()).not.toHaveText('');
  await expect(page.getByText(/unexpected application error|application error:|something went wrong/i)).toHaveCount(0);
  await expect.poll(() => errors).toEqual([]);
  await page.screenshot({ path: test.info().outputPath('page.png'), fullPage: true });
});
