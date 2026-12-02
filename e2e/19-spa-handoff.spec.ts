import { test, expect, type Page } from '@playwright/test';

// Every browser API call is mocked: no real accounts, trips or customer data.
const USER = { user_id: 'review_user', name: 'Review Traveler', email: 'review@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };

async function mockApi(page: Page, opts: { signedIn?: boolean; invite?: 'invalid' | 'member' } = {}) {
  await page.route('**/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', route => route.fulfill({
    status: opts.signedIn ? 200 : 401, contentType: 'application/json',
    body: JSON.stringify(opts.signedIn ? { user: USER, permissions: ['USER'] } : { detail: 'Not authenticated' }),
  }));
  if (opts.invite === 'invalid') {
    await page.route('**/api/trips/validate-invite/**', route => route.fulfill({ status: 404, contentType: 'application/json', body: '{"detail":"Not found"}' }));
  }
  if (opts.invite === 'member') {
    await page.route('**/api/trips/validate-invite/**', route => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ trip_id: 'trip_review_1', name: 'Review Trip', is_joined: true, leader_id: 'someone_else' }),
    }));
  }
  if (opts.signedIn) await page.addInitScript(() => localStorage.setItem('mgt_token', 'review-mock-token'));
}

/** The URL of the last full document load, which only changes when Next served a fresh page. A placeholder while a load is in flight. */
const documentUrl = (page: Page) => page
  .evaluate(() => (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).name)
  .catch(() => 'http://pending.invalid/');

test.describe('Links from the auth, join and 404 screens reach the real page (SPA-HANDOFF)', () => {
  test('SPA-HANDOFF-001: a first visit to an unknown URL shows the 404 screen', async ({ page }) => {
    await mockApi(page);
    await page.goto('/no-such-page-review');
    await expect(page.getByRole('heading', { name: '404 — Page Not Found' })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/no-such-page-review');
  });

  test('SPA-HANDOFF-002: "Return to Homepage" on the 404 screen opens the home page', async ({ page }) => {
    await mockApi(page);
    await page.goto('/no-such-page-review');
    await page.getByRole('link', { name: 'Return to Homepage' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Find your next group trip' })).toHaveText('Find your next group trip', { timeout: 15000 });
    await expect(page.getByRole('heading', { name: '404 — Page Not Found' })).toHaveCount(0);
  });

  test('SPA-HANDOFF-003: "My trips" on an invalid invite opens My Trips, not a trip lookup for "app/trips"', async ({ page }) => {
    await mockApi(page, { signedIn: true, invite: 'invalid' });
    await page.goto('/join?code=REVIEW404');
    await page.getByTestId('join-go-trips-btn').click();
    await expect(page.getByRole('heading', { name: 'My Trips', level: 1 })).toBeVisible({ timeout: 15000 });
    expect(new URL(await documentUrl(page)).pathname).toBe('/user/trips');
  });

  test('SPA-HANDOFF-004: "Open Trip Workspace" for an existing member loads the trip page instead of the 404 screen', async ({ page }) => {
    await mockApi(page, { signedIn: true, invite: 'member' });
    await page.goto('/join?code=REVIEWMEMBER');
    await page.getByTestId('open-joined-trip-btn').click();
    await expect.poll(async () => new URL(await documentUrl(page)).pathname, { timeout: 15000 }).toMatch(/^\/user\/trips\/trip_review_1/);
    await expect(page.getByRole('heading', { name: '404 — Page Not Found' })).toHaveCount(0);
  });
});
