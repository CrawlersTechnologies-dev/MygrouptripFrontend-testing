import { test, expect, type Page } from '@playwright/test';

// ---------------------------------------------------------------------------
// Create-trip start / destination place search (/user/trips/new)
//
// Self-contained: the backend API, Photon search, Nominatim and OSRM routing
// are all mocked, and browser geolocation is not granted.
// ---------------------------------------------------------------------------

const USER = { user_id: 'place_user', name: 'Place Tester', email: 'place@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };

const feature = (name: string, lat: number, lng: number, props: Record<string, string> = {}) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [lng, lat] },
  properties: { name, osm_type: 'N', osm_id: Math.round(lat * 1e6), country: 'India', ...props },
});

const PLACES: Record<string, ReturnType<typeof feature>[]> = {
  baga: [
    feature('Baga Beach', 15.5553, 73.7517, { locality: 'Calangute', district: 'North Goa', state: 'Goa' }),
    feature('Baga Beach', 15.5553, 73.7517, { locality: 'Calangute', district: 'North Goa', state: 'Goa' }),
  ],
  kora: [feature('Koramangala', 12.9352, 77.6245, { city: 'Bengaluru', state: 'Karnataka' })],
};

interface SearchLog {
  photon: URL[];
}

async function setup(page: Page): Promise<SearchLog> {
  const log: SearchLog = { photon: [] };
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: USER, permissions: ['USER'] }) }),
  );
  await page.route('**/api/profile/location**', (route) => route.fulfill({ status: 404, contentType: 'application/json', body: '{"detail":"none"}' }));
  await page.route('https://photon.komoot.io/**', (route) => {
    const url = new URL(route.request().url());
    log.photon.push(url);
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const key = Object.keys(PLACES).find((k) => q.startsWith(k));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ features: key ? PLACES[key] : [] }) });
  });
  await page.route('https://nominatim.openstreetmap.org/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('https://router.project-osrm.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ routes: [{ distance: 560_400, duration: 36_000 }] }) }),
  );
  await page.addInitScript(() => {
    localStorage.setItem('mgt_token', 'mock-bearer-token');
    document.cookie = 'mgt_cookie_consent=' + encodeURIComponent(JSON.stringify({ analytics: false, marketing: false })) + '; path=/';
  });
  await page.goto('/user/trips/new');
  await expect(page.getByTestId('trip-dest-input')).toBeVisible({ timeout: 20000 });
  return log;
}

async function pickPlace(page: Page, field: 'trip-start' | 'trip-dest', text: string, optionText: RegExp) {
  const input = page.getByTestId(`${field}-input`);
  await input.fill('');
  await input.pressSequentially(text, { delay: 30 });
  const option = page.getByRole('option', { name: optionText });
  await expect(option).toHaveCount(1);
  await option.click();
}

test.describe('Create trip place search (TRIP-PLACES)', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('TRIP-PLACES-001: finds landmarks in India with area labels, without the India-centre bias', async ({ page }) => {
    const log = await setup(page);

    await page.getByTestId('trip-dest-input').pressSequentially('baga', { delay: 30 });
    const option = page.getByRole('option', { name: /Baga Beach/ });
    await expect(option).toHaveCount(1); // duplicate result collapsed
    await expect(option).toContainText('Calangute, Goa');

    const last = log.photon[log.photon.length - 1];
    expect(last.searchParams.get('bbox')).toBe('68.1,6.5,97.4,35.7');
    expect(last.searchParams.get('lat')).not.toBe('20.5937');

    await option.click();
    await expect(page.getByTestId('trip-dest-input')).toHaveValue('Baga Beach, Calangute, Goa');
    await expect(page.getByRole('listbox')).toHaveCount(0);
  });

  test('TRIP-PLACES-002: swap exchanges both places smoothly without reopening search', async ({ page }) => {
    const log = await setup(page);

    await pickPlace(page, 'trip-start', 'kora', /Koramangala/);
    await pickPlace(page, 'trip-dest', 'baga', /Baga Beach/);
    await expect(page.getByText('Route preview')).toBeVisible();

    // Destination search is biased toward the chosen start.
    const destSearch = log.photon.filter((u) => u.searchParams.get('q')?.startsWith('b')).pop()!;
    expect(destSearch.searchParams.get('lat')).toBe('12.9352');

    const searchesBefore = log.photon.length;
    await page.getByTestId('trip-swap').click();
    await expect(page.getByTestId('trip-start-input')).toHaveValue('Baga Beach, Calangute, Goa');
    await expect(page.getByTestId('trip-dest-input')).toHaveValue('Koramangala, Bengaluru, Karnataka');

    await page.waitForTimeout(600);
    await expect(page.getByRole('listbox')).toHaveCount(0);
    expect(log.photon.length).toBe(searchesBefore);
    await expect(page.getByText('Route preview')).toBeVisible();
    await expect(page.getByTestId('trip-start-input')).toHaveValue('Baga Beach, Calangute, Goa');
  });

  test('TRIP-PLACES-003: typing without picking restores the selected place; unknown text says no places found', async ({ page }) => {
    await setup(page);

    await pickPlace(page, 'trip-dest', 'baga', /Baga Beach/);
    const dest = page.getByTestId('trip-dest-input');
    await dest.press('ControlOrMeta+a');
    await dest.pressSequentially('zzzq', { delay: 30 });
    await expect(page.getByTestId('trip-dest-no-results')).toBeVisible();

    await page.getByRole('heading').first().click();
    await expect(page.getByTestId('trip-dest-no-results')).toHaveCount(0);
    await expect(dest).toHaveValue('Baga Beach, Calangute, Goa');
  });

  test('TRIP-PLACES-004: after picking, the very next keystroke searches again', async ({ page }) => {
    const log = await setup(page);

    await pickPlace(page, 'trip-dest', 'baga', /Baga Beach/);
    const before = log.photon.length;
    const dest = page.getByTestId('trip-dest-input');
    await dest.press('End');
    await dest.press('Backspace');
    await expect.poll(() => log.photon.length).toBeGreaterThan(before);
  });
});
