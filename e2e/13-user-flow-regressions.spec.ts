import { test, expect, type Page } from '@playwright/test';
import { mockWishlist, type Catalog } from './support/wishlist-mock';

const USER = { user_id: 'review_user', name: 'Review Traveler', email: 'review@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };
const COMMUNITY = {
  trip_id: 'community-public-1', db_trip_id: 'trip_internal_1', public_trip_id: 'community-public-1', slug: 'community-public-1',
  name: 'Review Community Trip', creator_type: 'INDIVIDUAL', leader_id: 'other_user', visibility: 'public', joining_open: true,
  travel_date: '2099-12-01', max_members: 10, member_count: 1, vehicle_type: 'Car', members: [],
};
const AGENCY = {
  ...COMMUNITY, trip_id: 'trip_agency_1', db_trip_id: 'trip_agency_internal', public_trip_id: 'trip_agency_1', slug: 'trip_agency_1',
  name: 'Review Agency Trip', title: 'Review Agency Trip', creator_type: 'PROFESSIONAL', host_profile_id: 'host_review',
  agency_name: 'Review Agency', operator_slug: 'reviewagency', price_per_person: 1000, end_date: '2099-12-03', status: 'PUBLISHED',
};

const CATALOG: Catalog = {
  'TRIP:community-public-1': { title: 'Review Community Trip', is_community: true },
  'TRIP:trip_agency_1': { title: 'Review Agency Trip', price: 1000 },
};
const GUEST_WISHLIST_KEY = 'mgt_selections_v1:wishlist-guest:guest';

async function mockApi(page: Page, signedIn = true) {
  // All browser API calls are mocked: no real OTPs, recovery or bookings.
  await page.route('**/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', route => route.fulfill({
    status: signedIn ? 200 : 401, contentType: 'application/json',
    body: JSON.stringify(signedIn ? { user: USER, permissions: ['USER'] } : { detail: 'Not authenticated' }),
  }));
  if (signedIn) await page.addInitScript(() => localStorage.setItem('mgt_token', 'review-mock-token'));
}

async function mockTrip(page: Page, trip = COMMUNITY) {
  await page.route('**/api/trips/public/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(trip) }));
}

async function rejectCookies(page: Page) {
  const banner = page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' });
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Reject optional', exact: true }).click();
  await expect(banner).toHaveCount(0);
}

test('community join sends the internal database ID, not the public slug', async ({ page }) => {
  await mockApi(page); await mockTrip(page);
  let joinedPath = '';
  await page.route('**/api/trips/*/join-request', route => {
    joinedPath = new URL(route.request().url()).pathname;
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"message":"Join request submitted"}' });
  });
  await page.goto('/user/trips/community-public-1/overview');
  await rejectCookies(page);
  await page.getByRole('button', { name: 'Request to Join', exact: true }).click();
  await expect.poll(() => joinedPath).toBe('/api/trips/trip_internal_1/join-request');
});

test('host requests and booking settings use the internal database ID', async ({ page }) => {
  await mockApi(page); await mockTrip(page, { ...COMMUNITY, leader_id: USER.user_id });
  const paths: string[] = [];
  await page.route('**/api/trips/*/requests', route => {
    paths.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.route('**/api/trips/*/settings', route => {
    paths.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await page.goto('/user/trips/community-public-1/overview');
  await rejectCookies(page);
  await expect.poll(() => paths.includes('/api/trips/trip_internal_1/requests')).toBe(true);
  await page.getByRole('switch').first().click();
  await expect.poll(() => paths.includes('/api/trips/trip_internal_1/settings')).toBe(true);
});

test('agency profile link keeps the existing agency slug and renders the destination', async ({ page }) => {
  await mockApi(page); await mockTrip(page, AGENCY as any);
  await page.route('**/api/agency/public/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ host_id: 'host_review', slug: 'reviewagency', display_name: 'Review Agency', upcoming_trips: [], recent_reviews: [] }) }));
  await page.goto('/user/trips/trip_agency_1/overview');
  await rejectCookies(page);
  const link = page.getByRole('link', { name: 'View Profile', exact: true });
  // Signed-in travellers use the public operator page; the old in-app copy
  // 301-redirects there.
  await expect(link).toHaveAttribute('href', '/tour-operators/reviewagency');
  await link.click();
  // The dev server compiles this route on first visit.
  await expect(page).toHaveURL(/\/tour-operators\/reviewagency$/, { timeout: 15000 });
  // This synthetic agency is not in the server-side database, so the real
  // public page renders its not-found result; it must not retain the trip.
  await expect(page.getByRole('heading', { name: /^(Review Agency|404)$/ }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Review Agency Trip', exact: true })).toHaveCount(0);
});

test('first-visit mobile bottom navigation is tappable before making a consent choice', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile bottom navigation');
  await mockApi(page); await page.goto('/user/trips');
  await expect(page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' })).toBeVisible();
  await page.getByTestId('public-bottom-profile').click();
  await expect(page.getByTestId('profile-edit-btn')).toBeVisible();
});

test('analytics remains off on first visit and after rejecting optional cookies and reloading', async ({ page }) => {
  await mockApi(page, false);
  let requests = 0;
  await page.route('**/api/analytics/track', route => { requests++; return route.fulfill({ status: 200, body: '{}' }); });
  await page.goto('/trips');
  await expect(page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' })).toBeVisible();
  expect(requests).toBe(0);
  await rejectCookies(page);
  await page.reload();
  await expect(page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' })).toHaveCount(0);
  expect(requests).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem('mgt_anonymous_id'))).toBeNull();
});

test('wishlist selections survive a document reload without using localStorage', async ({ page }) => {
  await mockApi(page); await mockTrip(page);
  const wishlist = await mockWishlist(page, CATALOG);
  await page.goto('/user/trips/community-public-1/overview');
  await rejectCookies(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('mgt_cart'))).toBeNull();
  const stored = await page.evaluate(() => sessionStorage.getItem('mgt_selections_v1:wishlist:user:review_user'));
  expect(stored).toContain('Review Community Trip');
  expect(stored).not.toContain('trip_internal_1');
  expect(wishlist.adds).toEqual([{ item_type: 'TRIP', item_id: 'community-public-1' }]);
});

test('saved selections stay isolated when a different account signs in', async ({ page }) => {
  await mockApi(page); await mockTrip(page);
  const wishlist = await mockWishlist(page, CATALOG);
  await page.goto('/user/trips/community-public-1/overview'); await rejectCookies(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  await page.route('**/api/auth/me', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { ...USER, user_id: 'other_account' }, permissions: ['USER'] }) }));
  wishlist.setUser('other_account');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
});

test('comparison selections survive a document reload', async ({ page }) => {
  await mockApi(page);
  await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([AGENCY]) }));
  await page.goto('/trips'); await rejectCookies(page);
  await page.getByTestId('marketplace-trip-compare-btn').first().click();
  await expect(page.getByTestId('floating-compare-dock')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('floating-compare-dock')).toBeVisible();
  const stored = await page.evaluate(() => sessionStorage.getItem('mgt_selections_v1:comparison:user:review_user'));
  expect(stored).toContain('Review Agency Trip');
  expect(stored).not.toContain('db_trip_id');
});

test('public-page navigation preserves wishlist and comparison selections', async ({ page }) => {
  await mockApi(page);
  await mockWishlist(page, CATALOG);
  await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([AGENCY]) }));
  await page.goto('/trips'); await rejectCookies(page);
  await page.getByRole('button', { name: 'Save to wishlist', exact: true }).first().click();
  await page.getByTestId('marketplace-trip-compare-btn').first().click();
  await expect(page.getByTestId('floating-compare-dock')).toBeVisible();
  await page.goto('/community-trips');
  await expect(page.getByTestId('floating-compare-dock')).toBeVisible();
  await page.goto('/trips');
  await expect(page.getByRole('button', { name: 'Remove from wishlist', exact: true })).toBeVisible();
  await expect(page.getByTestId('floating-compare-dock')).toBeVisible();
});

test('a guest save stays in this tab and is merged into the account after login', async ({ page }) => {
  await mockApi(page, false);
  const wishlist = await mockWishlist(page, CATALOG);
  let signedIn = false;
  await page.route('**/api/auth/me', route => route.fulfill({
    status: signedIn ? 200 : 401, contentType: 'application/json',
    body: JSON.stringify(signedIn ? { user: USER, permissions: ['USER'] } : { detail: 'Not authenticated' }),
  }));
  await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([AGENCY]) }));
  await page.route('**/api/auth/lookup', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"flow":"PASSWORD"}' }));
  await page.route('**/api/auth/login', route => {
    signedIn = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: 'review-login-token', user: USER }) });
  });
  await page.goto('/trips'); await rejectCookies(page);
  await page.getByRole('button', { name: 'Save to wishlist', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Remove from wishlist', exact: true }).first()).toBeVisible();
  expect(wishlist.adds).toHaveLength(0);
  expect(wishlist.unauthenticated).toBe(0);
  const guestStored = await page.evaluate((key) => sessionStorage.getItem(key), GUEST_WISHLIST_KEY);
  expect(guestStored).toContain('Review Agency Trip');
  expect(guestStored).not.toContain('trip_agency_internal');

  await page.goto('/login');
  const auth = page.getByRole('dialog');
  await auth.getByLabel('Phone number or email', { exact: true }).fill(USER.email);
  await auth.getByTestId('send-otp-btn').click();
  await auth.getByLabel('Enter password', { exact: true }).fill('test-password');
  await auth.getByRole('button', { name: 'Continue', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'My Trips', level: 1 })).toBeVisible({ timeout: 15000 });
  expect(new URL(page.url()).pathname).toBe('/user/trips');
  await expect.poll(() => wishlist.merges.length).toBe(1);
  expect(wishlist.merges[0]).toEqual({ authorization: 'Bearer review-login-token', items: [{ item_type: 'TRIP', item_id: 'trip_agency_1' }] });
  await expect.poll(() => page.evaluate((key) => sessionStorage.getItem(key) || '[]', GUEST_WISHLIST_KEY)).not.toContain('Review Agency Trip');
  expect(wishlist.list('review_user')).toEqual(['TRIP:trip_agency_1']);
  await page.goto('/user/wishlist');
  await expect(page.getByTestId('wishlist-page').getByRole('link', { name: 'Review Agency Trip', exact: true })).toBeVisible();
});

test('deactivated login requires explicit recovery before storing a token', async ({ page }) => {
  await mockApi(page, false);
  await page.route('**/api/auth/lookup', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"flow":"PASSWORD"}' }));
  await page.route('**/api/auth/login', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ account_deactivation: true, status: 'PENDING_DELETION', recovery_token: 'scoped-recovery-token', token: 'scoped-recovery-token', user: { ...USER, account_status: 'PENDING_DELETION' } }) }));
  let recoveries = 0;
  await page.route('**/api/account/cancel-deletion', async route => {
    recoveries++;
    expect((await route.request().allHeaders()).authorization).toBe('Bearer scoped-recovery-token');
    return route.fulfill({ status: 400, contentType: 'application/json', body: '{"detail":"Recovery temporarily unavailable"}' });
  });
  await page.goto('/login');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Phone number or email', { exact: true }).fill(USER.email);
  await dialog.getByTestId('send-otp-btn').click();
  await dialog.getByLabel('Enter password', { exact: true }).fill('test-password');
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(dialog.getByRole('heading', { name: 'Restore your account?' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  expect(recoveries).toBe(0);
  await dialog.getByRole('button', { name: 'Restore my account', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Recovery temporarily unavailable');
  expect(recoveries).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  await page.route('**/api/account/cancel-deletion', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, status: 'ACTIVE', token: 'restored-token', user: USER }) }));
  await page.route('**/api/auth/me', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: USER, permissions: ['USER'] }) }));
  await dialog.getByRole('button', { name: 'Restore my account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My Trips', level: 1 })).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBe('restored-token');
  await expect(dialog).toHaveCount(0);
});

test('cookie-only sessions send credentials on protected reads and logout', async ({ page }) => {
  await mockApi(page); // Do not seed a token for this test.
  await page.addInitScript(() => localStorage.removeItem('mgt_token'));
  await page.context().addCookies([{ name: 'access_token', value: 'review-cookie-only', url: 'http://localhost:8001', httpOnly: true, sameSite: 'Lax' }]);
  const received: Record<string, string> = {};
  await page.route('**/api/trips', async route => {
    received.trips = (await route.request().allHeaders()).cookie || '';
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.route('**/api/auth/logout', async route => {
    received.logout = (await route.request().allHeaders()).cookie || '';
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}', headers: { 'set-cookie': 'access_token=; Path=/; Max-Age=0' } });
  });
  await page.goto('/user/trips'); await rejectCookies(page);
  await expect.poll(() => received.trips).toContain('access_token=review-cookie-only');
  await page.goto('/user/settings');
  await page.getByRole('button', { name: /Log out|Sign out/i }).click();
  await expect.poll(() => received.logout).toContain('access_token=review-cookie-only');
  expect((await page.context().cookies()).some(cookie => cookie.name === 'access_token')).toBe(false);
});
