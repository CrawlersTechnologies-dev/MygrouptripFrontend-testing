import { test, expect } from '@playwright/test';

const baseTrip = {
  creator_type: 'PROFESSIONAL', host_profile_id: 'host-fixture', agency_name: 'Fixture operator',
  operator_slug: 'fixture', start_date: '2099-01-01', end_date: '2099-01-03', status: 'PUBLISHED',
  booking_status: 'OPEN', total_seats: 10, available_seats: 10, price_per_person: 1000, destination: 'Manali'
};
const trips = [
  { ...baseTrip, trip_id: 'trek-fixture', slug: 'trek-fixture', title: 'Fixture mountain journey', trip_category: 'trek', type: 'trek', transport_type: 'SUV' },
  { ...baseTrip, trip_id: 'beach-fixture', slug: 'beach-fixture', title: 'Fixture coastal journey', trip_category: 'beach', type: 'beach', transport_type: 'Bus' },
];

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) return route.fulfill({ status: 401, json: { detail: 'Sign in required' } });
    return route.fulfill({ json: path.endsWith('/trips/explore') ? trips : [] });
  });
  await page.goto('/trips');
  const consent = page.getByRole('button', { name: 'Reject optional', exact: true });
  if (await consent.isVisible()) await consent.click();
  await expect(page.getByText('Showing 2 tour operator departures', { exact: true })).toBeVisible();
});

test('mobile filters open from the bottom, apply, reset and close', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile interaction');
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(page.getByRole('combobox', { name: 'Category', exact: true })).toBeHidden();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Filters', exact: true });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('radio', { name: 'Mountain Trek', exact: true }).click();
  await sheet.getByRole('radio', { name: '4x4 SUV', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Show 1 result', exact: true })).toBeVisible();
  await expect(page).not.toHaveURL(/type=trek/);
  await expect(page.getByText('Showing 2 tour operator departures', { exact: true })).toHaveCount(1);
  const box = await sheet.boundingBox();
  expect(box!.y).toBeGreaterThan(0);
  expect(Math.abs(box!.y + box!.height - 667)).toBeLessThanOrEqual(1);
  await sheet.getByRole('button', { name: 'Show 1 result', exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/type=trek/);
  await expect(page.getByText('Showing 1 tour operator departures', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Filters (2)', exact: true }).click();
  await expect(sheet.getByRole('radio', { name: 'Mountain Trek', exact: true })).toBeChecked();
  await page.screenshot({ path: '/private/tmp/mgt-mobile-filters.png', fullPage: false });
  await sheet.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(sheet.getByRole('radio', { name: 'All Categories', exact: true })).toBeChecked();
  await expect(sheet.getByRole('radio', { name: 'All Vehicles', exact: true })).toBeChecked();
  await expect(sheet.getByRole('button', { name: 'Show 2 results', exact: true })).toBeVisible();
  await sheet.getByRole('button', { name: 'Close filters', exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/type=trek/);
  await expect(page.getByText('Showing 1 tour operator departures', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Filters (2)', exact: true }).click();
  await expect(sheet.getByRole('radio', { name: 'Mountain Trek', exact: true })).toBeChecked();
  await sheet.getByRole('button', { name: 'Reset', exact: true }).click();
  await sheet.getByRole('button', { name: 'Show 2 results', exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page).not.toHaveURL(/type=trek/);
  await expect(page.getByText('Showing 2 tour operator departures', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('desktop keeps inline category and vehicle filters', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop interaction');
  await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeHidden();
  await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption('trek');
  await page.getByRole('combobox', { name: 'Vehicle', exact: true }).selectOption('SUV');
  await expect(page.getByText('Showing 1 tour operator departures', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByText('Showing 2 tour operator departures', { exact: true })).toBeVisible();
});

for (const signedIn of [false, true]) {
  test(`mobile filter dismissal never opens login (${signedIn ? 'signed in' : 'guest'})`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile touch interaction');
    test.setTimeout(60000);
    if (signedIn) {
      await page.addInitScript(() => localStorage.setItem('mgt_token', 'mock-filter-traveler'));
      await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { user_id: 'filter-traveler', name: 'Filter Traveler', role: 'USER' }, permissions: ['USER'] } }));
      await page.reload();
      await expect(page.getByTestId('public-bottom-profile')).toHaveAttribute('href', '/user/profile', { timeout: 15000 });
    }
    await page.setViewportSize({ width: 375, height: 667 });
    const sheet = page.getByRole('dialog', { name: 'Filters', exact: true });
    const login = page.getByRole('heading', { name: 'Welcome to MyGroupTrip', exact: true });
    for (const closeUsing of ['close', 'apply', 'backdrop']) {
      const appliedUrl = page.url();
      await page.getByRole('button', { name: /^Filters/ }).tap();
      await expect(sheet).toBeVisible();
      await sheet.getByRole('radio', { name: 'Mountain Trek', exact: true }).tap();
      await sheet.getByRole('radio', { name: '4x4 SUV', exact: true }).tap();
      if (closeUsing === 'close') await sheet.getByRole('button', { name: 'Close filters' }).tap();
      else if (closeUsing === 'apply') await sheet.getByRole('button', { name: /^Show 1 result$/ }).tap();
      else await page.touchscreen.tap(10, 10);
      // The sheet's exit remains guarded against delayed touch clicks on the nav below it.
      expect(await page.locator('body').getAttribute('data-trip-filters-open')).toBe('true');
      await page.getByTestId('public-bottom-profile').dispatchEvent('click', { detail: 1 });
      if (!signedIn) await page.getByRole('button', { name: 'Sign in or create an account', includeHidden: true }).dispatchEvent('click', { detail: 1 });
      await expect(login).toHaveCount(0);
      await expect(sheet).toBeHidden();
      if (closeUsing !== 'apply') await expect(page).toHaveURL(appliedUrl);
      await expect(page.locator('body')).not.toHaveAttribute('data-trip-filters-open');
      await expect(page).toHaveURL(/\/trips(?:\?|$)/);
      await expect(page.getByRole('button', { name: /^Filters/ })).toBeFocused();
    }
    if (signedIn) expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBe('mock-filter-traveler');
    // Wait out the 650ms mobile ghost-click window before a fresh navigation tap.
    await page.waitForTimeout(700);
    // Once dismissal has finished, an intentional navigation tap still works.
    await page.getByTestId('public-bottom-profile').tap();
    if (signedIn) await expect(page).toHaveURL(/\/user\/profile/);
    else await expect(login).toBeVisible();
  });
}

test('tapping Show results applies filters without leaking clicks to Home, Community, or My Trips', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile touch interaction');
  await page.setViewportSize({ width: 375, height: 667 });
  await page.getByRole('button', { name: 'Filters', exact: true }).tap();
  const sheet = page.getByRole('dialog', { name: 'Filters', exact: true });
  await expect(sheet).toBeVisible();

  await sheet.getByRole('radio', { name: 'Mountain Trek', exact: true }).tap();
  const showButton = sheet.getByRole('button', { name: 'Show 1 result', exact: true });
  await expect(showButton).toBeVisible();

  // Tap directly on "Show 1 result"
  await showButton.tap();

  // Immediately attempt rapid synthetic taps across bottom nav tabs (Community, Home, My Trips)
  // during the dismissal window to simulate physical thumb follow-through
  await page.getByTestId('public-bottom-community').dispatchEvent('click');
  await page.getByTestId('public-bottom-home').dispatchEvent('click');
  await page.getByTestId('public-bottom-my-trips').dispatchEvent('click');

  // Must remain on /trips?type=trek and filter applied
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/type=trek/);
  await expect(page).not.toHaveURL(/\/community-trips/);
  await expect(page).not.toHaveURL(/\/user\/trips/);
  await expect(page.getByText('Showing 1 tour operator departures', { exact: true })).toBeVisible();
});



test('Show Results cannot leak delayed touch clicks to Home or Community', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile touch interaction');
  await page.setViewportSize({ width: 375, height: 667 });
  await page.getByRole('button', { name: 'Filters', exact: true }).tap();
  const sheet = page.getByRole('dialog', { name: 'Filters', exact: true });
  await sheet.getByRole('radio', { name: 'Mountain Trek', exact: true }).tap();
  await sheet.getByRole('button', { name: 'Show 1 result', exact: true }).tap();
  await expect(sheet).toBeHidden();
  await expect(page.locator('body')).not.toHaveAttribute('data-trip-filters-open');
  // Model a delayed compatibility click after the former timeout-based guards end.
  await page.waitForTimeout(1100);
  for (const tab of ['public-bottom-home', 'public-bottom-community']) {
    await page.getByTestId(tab).dispatchEvent('click', { detail: 1 });
    await expect(page).toHaveURL(/\/trips\?type=trek/);
  }
  // A subsequent deliberate gesture must still navigate normally.
  await page.getByTestId('public-bottom-community').tap();
  await expect(page).toHaveURL(/\/community-trips/);
});
