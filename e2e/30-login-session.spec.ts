import { test, expect, type Page } from '@playwright/test';

const TRAVELER = { user_id: 'usr_session_1', name: 'Test Traveler', email: 'traveler@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };

/** Catch-all first so the per-test /auth/me handler (registered later) wins. */
async function mockBackend(page: Page, authMe: () => { status: number; body: unknown }) {
  await page.route('**/api/**', route => route.fulfill({ json: [] }));
  await page.route('**/api/auth/me', async route => {
    const { status, body } = authMe();
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
}

async function seedToken(page: Page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('mgt_token', 'saved-session-token');
      sessionStorage.setItem('seeded', '1');
    }
  });
}

async function dismissConsent(page: Page) {
  const reject = page.getByRole('button', { name: 'Reject optional', exact: true });
  if (await reject.isVisible().catch(() => false)) await reject.click();
}

test('an expired session on a public page signs the visitor out without sending them to /login', async ({ page }) => {
  await seedToken(page);
  await mockBackend(page, () => ({ status: 401, body: { detail: 'Not authenticated' } }));

  await page.goto('/about-us');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  await page.waitForTimeout(500);
  expect(new URL(page.url()).pathname).toBe('/about-us');
});

test('an expired session on a signed-in page still goes to /login with the original path', async ({ page }) => {
  await seedToken(page);
  await mockBackend(page, () => ({ status: 401, body: { detail: 'Not authenticated' } }));

  await page.goto('/user/trips');
  await expect(page).toHaveURL(/\/login\?redirect=%2Fuser%2Ftrips$/);
});

test('a server outage keeps the saved session and offers a retry instead of logging out', async ({ page }) => {
  let serverUp = false;
  let calls = 0;
  await seedToken(page);
  await mockBackend(page, () => {
    calls++;
    return serverUp
      ? { status: 200, body: { user: TRAVELER, permissions: ['USER'] } }
      : { status: 503, body: { detail: 'Service unavailable' } };
  });

  await page.goto('/user/trips');
  await expect(page.getByText("We couldn't reach MyGroupTrip")).toBeVisible({ timeout: 15_000 });
  expect(calls).toBe(3);
  expect(new URL(page.url()).pathname).toBe('/user/trips');
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBe('saved-session-token');

  serverUp = true;
  await dismissConsent(page);
  await page.getByTestId('session-retry').click();
  await expect(page.getByText("We couldn't reach MyGroupTrip")).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe('/user/trips');
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBe('saved-session-token');
});

for (const redirect of ['/%09/evil.example', '/%0A/evil.example', '/a/..//evil.example', '//evil.example']) {
  test(`a signed-in visit to /login?redirect=${redirect} stays on this site`, async ({ page, baseURL }) => {
    await seedToken(page);
    await mockBackend(page, () => ({ status: 200, body: { user: TRAVELER, permissions: ['USER'] } }));
    await page.route('**://evil.example/**', route => route.fulfill({ body: 'left the site' }));

    await page.goto(`/login?redirect=${redirect}`);
    await expect(page).toHaveURL(/\/user\/trips$/);
    expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  });
}

test('a signed-in visit to /login with an internal redirect still honours it', async ({ page }) => {
  await seedToken(page);
  await mockBackend(page, () => ({ status: 200, body: { user: TRAVELER, permissions: ['USER'] } }));

  await page.goto('/login?redirect=%2Fuser%2Fprofile%3Ftab%3Dsettings');
  await expect(page).toHaveURL(/\/user\/profile\?tab=settings$/);
});
