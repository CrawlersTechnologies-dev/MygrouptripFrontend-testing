import { test, expect, type Page } from '@playwright/test';

const tour = (n: number) => ({
  trip_id: `home_tour_${n}`, db_trip_id: `home_tour_internal_${n}`, public_trip_id: `home_tour_${n}`, slug: `home_tour_${n}`,
  name: `Home Tour ${n}`, title: `Home Tour ${n}`, creator_type: 'PROFESSIONAL', host_profile_id: 'host_review',
  agency_name: 'Review Agency', operator_slug: 'reviewagency', price_per_person: 1000, travel_date: '2099-12-01', end_date: '2099-12-03',
  status: 'PUBLISHED', visibility: 'public', joining_open: true, max_members: 10, member_count: 1, members: [],
});

async function openHome(page: Page) {
  // All browser API calls are mocked.
  await page.route('**/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, contentType: 'application/json', body: '{"detail":"Not authenticated"}' }));
  await page.route('**/api/trips/explore*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([tour(1), tour(2), tour(3)]) }));
  await page.goto('/');
  const banner = page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' });
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Reject optional', exact: true }).click();
  await expect(banner).toHaveCount(0);
  const section = page.locator('section[aria-labelledby="home-tour-packages"]');
  await expect(section.getByTestId('marketplace-trip-card')).toHaveCount(3);
  return section;
}

test('home tour packages lay out as a swipeable row on phones and a grid on desktop', async ({ page, isMobile }) => {
  const section = await openHome(page);
  const cards = section.getByTestId('marketplace-trip-card');
  const first = (await cards.nth(0).boundingBox())!;
  const second = (await cards.nth(1).boundingBox())!;
  if (isMobile) {
    expect(Math.abs(second.y - first.y)).toBeLessThan(2);
    expect(second.x).toBeGreaterThan(first.x + first.width);
    expect(second.x).toBeLessThan(page.viewportSize()!.width);
  } else {
    expect(second.x).toBeGreaterThan(first.x);
  }
});

test('tapping View Trip on a later card in the row opens that trip', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch flow');
  const section = await openHome(page);
  const card = section.getByTestId('marketplace-trip-card').filter({ hasText: 'Home Tour 2' });
  await card.scrollIntoViewIfNeeded();
  await card.getByRole('link', { name: 'View Trip' }).tap();
  await expect(page).toHaveURL(/\/reviewagency\/home_tour_2$/);
});
