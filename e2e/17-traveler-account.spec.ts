import { test, expect, type Page } from '@playwright/test';
import { mockWishlist, type Catalog } from './support/wishlist-mock';

// Every browser API call is mocked: no real OTPs, payments, bookings or customer data.
const USER = { user_id: 'review_user', name: 'Review Traveler', email: 'review@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };
const GUEST_WISHLIST_KEY = 'mgt_selections_v1:wishlist-guest:guest';
const ACCOUNT_WISHLIST_KEY = 'mgt_selections_v1:wishlist:user:review_user';

const CATALOG: Catalog = {
  'TRIP:trip_agency_1': { title: 'Review Agency Trip', price: 1000 },
  'TRIP:community-public-1': { title: 'Review Community Trip', is_community: true },
  'TOUR:review-tour': { title: 'Review Tour Package', price: 8500 },
};

const AGENCY_TRIP = {
  trip_id: 'trip_agency_1', db_trip_id: 'trip_agency_internal', public_trip_id: 'trip_agency_1', slug: 'trip_agency_1',
  name: 'Review Agency Trip', title: 'Review Agency Trip', creator_type: 'PROFESSIONAL', host_profile_id: 'host_review',
  agency_name: 'Review Agency', operator_slug: 'reviewagency', price_per_person: 1000, travel_date: '2099-12-01',
  end_date: '2099-12-03', status: 'PUBLISHED', visibility: 'public', max_members: 10, member_count: 1, members: [],
};
const TOUR = {
  ...AGENCY_TRIP, trip_id: 'tour_internal_1', tour_id: 'tour_internal_1', db_trip_id: undefined, public_trip_id: 'review-tour',
  slug: 'review-tour', name: 'Review Tour Package', title: 'Review Tour Package', price_per_person: 12000, unit_price: 12000,
  price: 12000, starting_price: 8500,
};

async function mockApi(page: Page, opts: { signedIn?: boolean } = {}) {
  const state = { signedIn: opts.signedIn ?? true };
  await page.route('**/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', route => route.fulfill({
    status: state.signedIn ? 200 : 401, contentType: 'application/json',
    body: JSON.stringify(state.signedIn ? { user: USER, permissions: ['USER'] } : { detail: 'Not authenticated' }),
  }));
  if (state.signedIn) await page.addInitScript(() => localStorage.setItem('mgt_token', 'review-mock-token'));
  return state;
}

async function rejectCookies(page: Page) {
  const banner = page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' });
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Reject optional', exact: true }).click();
  await expect(banner).toHaveCount(0);
}

/** Signs a guest tab in the way a restored session does: token present, /auth/me succeeds. */
async function signInExistingTab(page: Page, state: { signedIn: boolean }) {
  state.signedIn = true;
  await page.evaluate(() => localStorage.setItem('mgt_token', 'review-mock-token'));
  await page.reload();
}

const readSession = (page: Page, key: string) => page.evaluate((k) => sessionStorage.getItem(k) || '[]', key);

test.describe('Wishlist', () => {
  test('a failed merge keeps guest saves and retries on the next load', async ({ page }) => {
    const auth = await mockApi(page, { signedIn: false });
    const wishlist = await mockWishlist(page, CATALOG);
    wishlist.failNextMerges(1);
    await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([AGENCY_TRIP]) }));
    await page.goto('/trips'); await rejectCookies(page);
    await expect(page.getByTestId('marketplace-trip-card').filter({ hasText: 'Review Agency Trip' })).toBeVisible();
    await page.getByRole('button', { name: 'Save to wishlist', exact: true }).first().click();
    await expect(page.getByRole('button', { name: 'Remove from wishlist', exact: true }).first()).toBeVisible();

    await signInExistingTab(page, auth);
    await expect.poll(() => wishlist.merges.length).toBe(1);
    await expect(page.getByText("We couldn't sync the trips you saved before signing in.", { exact: false })).toBeVisible();
    expect(await readSession(page, GUEST_WISHLIST_KEY)).toContain('Review Agency Trip');
    expect(wishlist.list('review_user')).toEqual([]);

    await page.reload();
    await expect.poll(() => wishlist.merges.length).toBe(2);
    await expect.poll(() => readSession(page, GUEST_WISHLIST_KEY)).not.toContain('Review Agency Trip');
    expect(wishlist.list('review_user')).toEqual(['TRIP:trip_agency_1']);
  });

  test('merging skips duplicates and drops unavailable items without losing the rest', async ({ page }) => {
    const auth = await mockApi(page, { signedIn: false });
    const wishlist = await mockWishlist(page, CATALOG);
    wishlist.seed('review_user', [{ item_type: 'TRIP', item_id: 'trip_agency_1' }]);
    await page.goto('/trips'); await rejectCookies(page);
    await page.evaluate((key) => sessionStorage.setItem(key, JSON.stringify([
      { key: 'trip:trip_agency_1', type: 'trip', item_type: 'TRIP', refId: 'trip_agency_1', title: 'Review Agency Trip' },
      { key: 'trip:withdrawn-trip', type: 'trip', item_type: 'TRIP', refId: 'withdrawn-trip', title: 'Withdrawn Trip' },
    ])), GUEST_WISHLIST_KEY);

    await signInExistingTab(page, auth);
    await expect.poll(() => wishlist.merges.length).toBe(1);
    expect(wishlist.merges[0].items).toEqual([
      { item_type: 'TRIP', item_id: 'trip_agency_1' },
      { item_type: 'TRIP', item_id: 'withdrawn-trip' },
    ]);
    await expect(page.getByText('1 saved trip is no longer available and was not added.')).toBeVisible();
    await expect.poll(() => readSession(page, GUEST_WISHLIST_KEY)).toBe('[]');
    expect(wishlist.list('review_user')).toEqual(['TRIP:trip_agency_1']);

    await page.goto('/user/wishlist');
    const list = page.getByTestId('wishlist-page');
    await expect(list.getByRole('listitem')).toHaveCount(1);
    await expect(list.getByRole('link', { name: 'Review Agency Trip', exact: true })).toBeVisible();
  });

  test('tour packages and trips are both saved, listed and removed through the account API', async ({ page }) => {
    await mockApi(page);
    const wishlist = await mockWishlist(page, CATALOG);
    wishlist.seed('review_user', [{ item_type: 'TRIP', item_id: 'community-public-1' }]);
    await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([TOUR]) }));
    await page.goto('/trips'); await rejectCookies(page);
    await expect(page.getByTestId('marketplace-trip-card').filter({ hasText: 'Review Tour Package' })).toBeVisible();
    await page.getByRole('button', { name: 'Save to wishlist', exact: true }).first().click();
    await expect.poll(() => wishlist.adds).toEqual([{ item_type: 'TOUR', item_id: 'review-tour' }]);
    await expect(page.getByRole('button', { name: 'Remove from wishlist', exact: true }).first()).toBeVisible();

    await page.goto('/user/wishlist');
    const list = page.getByTestId('wishlist-page');
    await expect(list.getByRole('listitem')).toHaveCount(2);
    const tourRow = list.getByRole('listitem').filter({ hasText: 'Review Tour Package' });
    await expect(tourRow.getByText('Tour Package', { exact: true })).toBeVisible();
    await expect(tourRow.getByText('₹8,500')).toBeVisible();
    await expect(list.getByRole('listitem').filter({ hasText: 'Review Community Trip' }).getByText('Community Trip', { exact: true })).toBeVisible();
    expect(await readSession(page, ACCOUNT_WISHLIST_KEY)).not.toContain('tour_internal_1');

    await tourRow.getByRole('button', { name: 'Remove Review Tour Package from wishlist' }).click();
    await expect(list.getByRole('listitem')).toHaveCount(1);
    expect(wishlist.removes).toEqual(['TOUR:review-tour']);
    await page.reload();
    await expect(page.getByTestId('wishlist-page').getByRole('listitem')).toHaveCount(1);
  });
});

test.describe('Protected account pages', () => {
  for (const path of ['/user/wishlist', '/user/my-bookings', '/user/messages']) {
    test(`signed-out visit to ${path} redirects to login without private reads`, async ({ page }) => {
      await mockApi(page, { signedIn: false });
      const wishlist = await mockWishlist(page, CATALOG);
      const privateReads: string[] = [];
      page.on('request', (request) => {
        const url = request.url();
        if (/\/api\/(agency\/bookings\/my|tours\/bookings\/my|agency\/conversations)/.test(url)) privateReads.push(url);
      });
      await page.goto(path);
      await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(path)}`);
      expect(privateReads).toEqual([]);
      expect(wishlist.unauthenticated).toBe(0);
    });
  }

  test('signing in from the redirect returns to the requested page', async ({ page }) => {
    const auth = await mockApi(page, { signedIn: false });
    await page.route('**/api/auth/lookup', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"flow":"PASSWORD"}' }));
    await page.route('**/api/auth/login', route => {
      auth.signedIn = true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: 'review-login-token', user: USER }) });
    });
    await page.goto('/user/my-bookings');
    await expect(page).toHaveURL('/login?redirect=%2Fuser%2Fmy-bookings');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Phone number or email', { exact: true }).fill(USER.email);
    await dialog.getByTestId('send-otp-btn').click();
    await dialog.getByLabel('Enter password', { exact: true }).fill('test-password');
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL('/user/my-bookings');
  });
});

test.describe('My Bookings', () => {
  const AGENCY_ROWS = [
    {
      order_id: 'ord_trip_internal_9', order_reference: '4829100000000001', booking_id: 'ord_trip_internal_9', booking_reference: 'MGT-ABCD1234',
      trip_id: 'trip_agency_1', trip_name: 'Review Agency Trip', travel_date: '2099-12-01', agency_name: 'Review Agency', host_profile_id: 'host_review',
      seats: 2, amount_paid: 2000, payment_status: 'PAID', booking_status: 'CONFIRMED', booked_at: '2026-10-01T10:00:00.000Z',
    },
    {
      order_id: 'bk_trip_member_internal', order_reference: null, booking_id: 'bk_trip_member_internal', booking_reference: 'MGT-WXYZ5678',
      trip_id: 'trip_agency_2', trip_name: 'Member Trip', travel_date: '2099-11-01', agency_name: 'Review Agency', host_profile_id: 'host_review',
      seats: 1, amount_paid: 1000, payment_status: 'PAID', booking_status: 'CONFIRMED', booked_at: '2026-09-01T10:00:00.000Z',
    },
    {
      order_id: 'ord_legacy_no_refs', order_reference: null, booking_id: 'ord_legacy_no_refs',
      trip_id: 'trip_agency_3', trip_name: 'Legacy Trip', travel_date: '2099-10-01', agency_name: 'Review Agency', host_profile_id: 'host_review',
      seats: 1, amount_paid: 500, payment_status: 'REFUNDED', booking_status: 'CANCELLED', booked_at: '2026-08-01T10:00:00.000Z',
    },
  ];
  const TOUR_BOOKINGS = [
    {
      booking_id: 'cbook_internal_1', booking_reference: 'MGT-TOUR0001', status: 'CONFIRMED', total_price_inr: 17000, created_at: '2026-10-10T10:00:00.000Z',
      items: [{
        quantity: 2, departure: {
          start_date: '2099-11-05T00:00:00.000Z', tour: {
            tour_id: 'tour_internal_1', title: 'Review Tour Package', slug: 'review-tour', start_city: 'Bengaluru', destination_city: 'Coorg',
            host: { host_id: 'host_review', display_name: 'Review Agency', logo_url: '' },
          }
        }
      }],
    },
    { booking_id: 'cbook_pending', booking_reference: 'MGT-PEND0001', status: 'PENDING_PAYMENT', total_price_inr: 5000, created_at: '2026-10-11T10:00:00.000Z', items: [] },
  ];

  async function mockBookings(page: Page, tourStatus = 200) {
    await page.route('**/api/agency/bookings/my', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(AGENCY_ROWS) }));
    await page.route('**/api/tours/bookings/my', route => route.fulfill(tourStatus === 200
      ? { status: 200, contentType: 'application/json', body: JSON.stringify(TOUR_BOOKINGS) }
      : { status: tourStatus, contentType: 'application/json', body: '{"detail":"unavailable"}' }));
  }

  test('legacy and tour bookings are listed once each with their stored references', async ({ page }) => {
    await mockApi(page); await mockBookings(page);
    await page.goto('/user/my-bookings'); await rejectCookies(page);
    const rows = page.getByTestId('booking-row');
    await expect(rows).toHaveCount(3);
    await expect(rows.filter({ hasText: 'MGT-PEND0001' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^All \(/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Cancelled \(/ })).toHaveCount(0);
    const refs = async () => (await page.getByTestId('booking-reference').allTextContents()).map((t) => t.trim());
    expect(await refs()).toEqual(['#MGT-TOUR0001', '#4829100000000001', '#MGT-WXYZ5678']);
    const tourRow = rows.filter({ hasText: 'Review Tour Package' });
    await expect(tourRow.getByRole('heading', { name: 'Review Tour Package' })).toBeVisible();
    await expect(tourRow.getByRole('link', { name: 'View Package' })).toHaveAttribute('href', '/user/trips/review-tour/overview');
    const text = await page.locator('body').innerText();
    for (const internal of ['ord_trip_internal_9', 'bk_trip_member_internal', 'cbook_internal_1', '4829104857201948', 'MGT-PEND0001']) {
      expect(text).not.toContain(internal);
    }
    await page.reload();
    await expect(page.getByTestId('booking-row')).toHaveCount(3);
    expect(await refs()).toEqual(['#MGT-TOUR0001', '#4829100000000001', '#MGT-WXYZ5678']);
  });

  test('a failing feed is reported instead of silently hiding bookings', async ({ page }) => {
    await mockApi(page); await mockBookings(page, 500);
    await page.goto('/user/my-bookings'); await rejectCookies(page);
    await expect(page.getByTestId('booking-row')).toHaveCount(2);
    await expect(page.getByText("Some of your bookings couldn't be loaded. Refresh to try again.")).toBeVisible();
  });
});

test('Messages lists only conversations where the traveler is the customer', async ({ page }) => {
  await mockApi(page);
  const conversation = (id: string, customer: string, agency: string) => ({
    id, conversation_id: id, customerUserId: customer, customerId: customer, hostProfileId: 'host_review', agencyName: agency, agencyLogo: '',
    tripId: 'trip_agency_1', tripName: 'Review Agency Trip', lastMessageText: `Hello from ${agency}`, lastMessageAt: '2026-10-20T10:00:00.000Z',
    messages: [{ id: `${id}_m1`, sender: 'agency', read_at: null, message: `Hello from ${agency}` }],
  });
  await page.route('**/api/agency/conversations*', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify([conversation('conv_mine', 'review_user', 'Review Agency'), conversation('conv_other', 'someone_else', 'Other Agency')]),
  }));
  await page.goto('/user/messages'); await rejectCookies(page);
  const list = page.getByTestId('messages-page');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list.getByText('Review Agency', { exact: true })).toBeVisible();
  await expect(list.getByText('Other Agency')).toHaveCount(0);
  await expect(list.getByLabel('1 unread')).toBeVisible();
  await list.getByRole('button').filter({ hasText: 'Review Agency' }).click();
  await expect(page.getByPlaceholder('Ask the tour operator any question...')).toBeVisible();
});

test('account deletion requires a verified OTP and signs the user out', async ({ page }) => {
  await mockApi(page);
  const calls: Array<{ path: string; body: unknown }> = [];
  await page.route('**/api/account/**', async route => {
    const path = new URL(route.request().url()).pathname;
    calls.push({ path, body: route.request().postDataJSON?.() ?? null });
    if (path.endsWith('/account/delete/request-otp')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    if (path.endsWith('/account/delete/confirm')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, status: 'PENDING_DELETION', recovery_until: '2026-11-21T00:00:00.000Z' }) });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{"detail":"unexpected"}' });
  });
  await page.goto('/user/settings'); await rejectCookies(page);
  await page.evaluate((key) => sessionStorage.setItem(key, JSON.stringify([{ key: 'trip:trip_agency_1', title: 'Private cache' }])), ACCOUNT_WISHLIST_KEY);
  await page.getByTestId('settings-delete-account-btn').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /Privacy concerns/ }).click();
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', { name: 'Send Verification Code', exact: true }).click();
  const confirm = dialog.getByRole('button', { name: 'Verify & Schedule Deletion', exact: true });
  await expect(confirm).toBeDisabled();
  await dialog.getByTestId('delete-account-otp').fill('123456');
  await confirm.click();
  await expect(dialog.getByRole('heading', { name: 'Your Account Has Been Deactivated' })).toBeVisible();
  expect(calls.map((c) => c.path)).toEqual(['/api/account/delete/request-otp', '/api/account/delete/confirm']);
  expect(calls[1].body).toEqual({ confirmation_text: 'DELETE', otp: '123456', reason: 'privacy_concerns' });

  await dialog.getByRole('button', { name: 'Back to Login' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  expect(await page.evaluate((key) => sessionStorage.getItem(key), ACCOUNT_WISHLIST_KEY)).toBeNull();
});

test('package cards show the starting price and hide a missing price', async ({ page }) => {
  await mockApi(page, { signedIn: false });
  const noPrice = { ...TOUR, trip_id: 'tour_internal_2', tour_id: 'tour_internal_2', public_trip_id: 'no-price-tour', slug: 'no-price-tour', name: 'No Price Tour', title: 'No Price Tour', starting_price: null };
  await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([TOUR, noPrice]) }));
  await page.goto('/trips'); await rejectCookies(page);
  const priced = page.getByTestId('marketplace-trip-card').filter({ hasText: 'Review Tour Package' });
  await expect(priced.getByText('from, per traveler', { exact: true })).toBeVisible();
  await expect(priced.getByText('₹8,500')).toBeVisible();
  await expect(priced.getByText('₹12,000')).toHaveCount(0);
  const unpriced = page.getByTestId('marketplace-trip-card').filter({ hasText: 'No Price Tour' });
  await expect(unpriced.getByText('Inquire', { exact: true })).toBeVisible();
});
