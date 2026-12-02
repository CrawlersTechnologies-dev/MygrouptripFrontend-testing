import { test, expect, type Page } from '@playwright/test';

// Every browser API call is mocked: no real accounts, operators or customer data.
const USER = { user_id: 'review_user', name: 'Review Traveler', email: 'review@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };
const APPROVED_OPERATOR = { agency_id: 'host_review', business_name: 'Review Agency', slug: 'reviewagency', status: 'APPROVED', logo_url: '' };

const isMobileProject = () => test.info().project.name === 'mobile-chrome';

async function mockApi(page: Page, opts: { signedIn?: boolean; operators?: unknown[] } = {}) {
  const calls = { logout: 0 };
  await page.route('**/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', route => route.fulfill({
    status: opts.signedIn ? 200 : 401, contentType: 'application/json',
    body: JSON.stringify(opts.signedIn ? { user: USER, permissions: ['USER'] } : { detail: 'Not authenticated' }),
  }));
  await page.route('**/api/auth/logout', route => {
    calls.logout += 1;
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' });
  });
  await page.route('**/api/agency/explore', route => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(opts.operators ?? []),
  }));
  if (opts.signedIn) await page.addInitScript(() => localStorage.setItem('mgt_token', 'review-mock-token'));
  return calls;
}

async function rejectCookies(page: Page) {
  const banner = page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' });
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Reject optional', exact: true }).click();
  await expect(banner).toHaveCount(0);
}

test.describe('Public header', () => {
  test('desktop guests see Home, Tour Packages, Community Trips and Tour Operators, with no Events entry', async ({ page }) => {
    test.skip(isMobileProject(), 'Desktop header layout');
    await mockApi(page);
    await page.goto('/'); await rejectCookies(page);

    const header = page.locator('header').first();
    const mainNav = header.getByRole('navigation', { name: 'Main' });
    await expect(mainNav.getByRole('link')).toHaveText(['Home', 'Tour Packages', 'Community Trips', 'Tour Operators']);
    await expect(mainNav.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    await expect(mainNav.getByRole('link', { name: 'Tour Packages' })).toHaveAttribute('href', '/trips');
    await expect(mainNav.getByRole('link', { name: 'Tour Operators' })).toHaveAttribute('href', '/tour-operators');
    await expect(header.getByRole('link', { name: 'Become a Partner' })).toBeVisible();
    await expect(header.getByRole('link', { name: /events/i })).toHaveCount(0);
  });

  test('the Tour Operators link opens the operator directory and is marked active there', async ({ page }) => {
    test.skip(isMobileProject(), 'Desktop header layout');
    await mockApi(page);
    await page.goto('/'); await rejectCookies(page);

    const mainNav = page.locator('header').first().getByRole('navigation', { name: 'Main' });
    await mainNav.getByRole('link', { name: 'Tour Operators' }).click();
    await expect(page).toHaveURL(/\/tour-operators$/, { timeout: 15000 });
    await expect(mainNav.getByRole('link', { name: 'Tour Operators' })).toHaveAttribute('aria-current', 'page');
    await expect(mainNav.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current', 'page');
  });

  test('the guest profile menu offers Sign In and Create Account and opens the auth modal in place', async ({ page }) => {
    test.skip(isMobileProject(), 'Mobile sign-in is covered through the navigation drawer.');
    await mockApi(page);
    await page.goto('/'); await rejectCookies(page);
    const startUrl = page.url();

    await page.getByTestId('nav-profile-trigger').click();
    const menu = page.getByTestId('nav-profile-menu');
    await expect(menu.getByText('Welcome to MyGroupTrip')).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Create Account' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Help centre' })).toHaveAttribute('href', '/help');
    await expect(menu.getByRole('menuitem', { name: 'Become a Partner' })).toHaveCount(0);
    await menu.getByRole('menuitem', { name: 'Sign In' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    expect(page.url()).toBe(startUrl);
  });

  test('the mobile drawer keeps the main links, Destinations and the partner entry', async ({ page }) => {
    test.skip(!isMobileProject(), 'Mobile drawer layout');
    await mockApi(page);
    await page.goto('/'); await rejectCookies(page);

    await expect(page.getByTestId('nav-profile-trigger')).toBeHidden();
    await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
    const drawer = page.getByTestId('public-mobile-drawer');
    await expect(drawer.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Home', 'Tour Packages', 'Community Trips', 'Tour Operators']);
    await expect(drawer.getByRole('navigation', { name: 'Explore more' }).getByRole('link')).toHaveText(['Destinations']);
    await expect(drawer.getByRole('link', { name: 'Become a Partner' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: /events/i })).toHaveCount(0);
    await drawer.getByTestId('mobile-nav-login-btn').click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('signed-in travelers get their account menu, and Sign Out revokes the session', async ({ page }) => {
    const calls = await mockApi(page, { signedIn: true });
    await page.goto('/trips'); await rejectCookies(page);

    if (isMobileProject()) {
      await page.getByTestId('public-bottom-profile').click();
      await expect(page).toHaveURL(/\/user\/profile$/);
      await page.getByTestId('account-signout-btn').click();
      await expect.poll(() => calls.logout).toBe(1);
      await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
      return;
    }
    await page.getByRole('button', { name: 'Account menu for Review Traveler' }).click();
    const menu = page.getByTestId('nav-profile-menu');
    await expect(menu.getByText('Hi, Review')).toBeVisible();
    const items = menu.getByRole('menuitem');
    await expect(items).toHaveText(['My Trips', 'New Trip', 'My account', 'Help centre', 'Sign Out']);
    await expect(menu.getByRole('menuitem', { name: 'New Trip' })).toHaveAttribute('href', '/user/trips/new');
    await expect(menu.getByRole('menuitem', { name: 'My account' })).toHaveAttribute('href', '/user/profile');
    await expect(menu.getByText(/communities/i)).toHaveCount(0);

    await menu.getByRole('menuitem', { name: 'Sign Out' }).click();
    await expect.poll(() => calls.logout).toBe(1);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  });
});

test.describe('One layout for signed-in travellers', () => {
  test('the home page stays put after sign-in, under the same header', async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.goto('/'); await rejectCookies(page);

    await expect(page.getByRole('button', { name: 'Account menu for Review Traveler', includeHidden: true })).toBeAttached();
    if (isMobileProject()) await expect(page.getByTestId('public-bottom-profile')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Find your next group trip' })).toHaveText('Find your next group trip');
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('/user pages keep account navigation and the five-tab bar, with no sidebar', async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.goto('/user/trips'); await rejectCookies(page);

    await expect(page.getByTestId('app-shell')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Account menu for Review Traveler', includeHidden: true })).toBeAttached();
    await expect(page.locator('aside')).toHaveCount(0);
    if (isMobileProject()) {
      const bottomNav = page.getByTestId('public-bottom-nav');
      await expect(bottomNav.getByRole('link', { name: 'My Trips' })).toHaveAttribute('aria-current', 'page');
      await expect(page.getByTestId('mobile-bottom-nav')).toHaveCount(0);
    } else {
      await expect(page.locator('header').first().getByRole('link', { name: 'MyGroupTrip', exact: true })).toHaveAttribute('href', '/');
      await page.getByRole('button', { name: 'Account menu for Review Traveler' }).click();
      await expect(page.getByTestId('nav-profile-menu').getByRole('menuitem', { name: 'My account', exact: true })).toHaveAttribute('href', '/user/profile');
    }
  });
});

test.describe('Mobile bottom navigation', () => {
  test('guests get Home, Packages, Community, My Trips and Profile; account tabs open sign-in in place', async ({ page }) => {
    test.skip(!isMobileProject(), 'Mobile bottom navigation');
    await mockApi(page);
    await page.goto('/'); await rejectCookies(page);

    const bottomNav = page.getByTestId('public-bottom-nav');
    await expect(bottomNav).toBeVisible();
    await expect(bottomNav.getByRole('listitem')).toHaveText(['Home', 'Packages', 'Community', 'My Trips', 'Profile']);
    await expect(bottomNav.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    await expect(bottomNav.getByRole('link', { name: 'Packages' })).toHaveAttribute('href', '/trips');
    await expect(bottomNav.getByRole('link', { name: 'Community' })).toHaveAttribute('href', '/community-trips');
    await expect(bottomNav.getByText('Become a Partner')).toHaveCount(0);

    const startUrl = page.url();
    await bottomNav.getByRole('button', { name: 'My Trips (sign in required)' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(page.url()).toBe(startUrl);
  });

  test('signed-in travellers reach their trips and profile in the app', async ({ page }) => {
    test.skip(!isMobileProject(), 'Mobile bottom navigation');
    await mockApi(page, { signedIn: true });
    await page.goto('/trips'); await rejectCookies(page);

    const bottomNav = page.getByTestId('public-bottom-nav');
    await expect(bottomNav.getByRole('link', { name: 'Packages' })).toHaveAttribute('aria-current', 'page');
    await expect(bottomNav.getByRole('link', { name: 'My Trips' })).toHaveAttribute('href', '/user/trips');
    await expect(bottomNav.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/user/profile');
  });

  test('steps aside for the package booking bar and is not shown on desktop', async ({ page }) => {
    await mockApi(page);
    await page.goto('/'); await rejectCookies(page);
    const bottomNav = page.getByTestId('public-bottom-nav');

    if (!isMobileProject()) {
      await expect(bottomNav).toBeHidden();
      return;
    }
    await expect(bottomNav).toBeVisible();
    await page.evaluate(() => { document.body.dataset.bookingBar = 'true'; });
    await expect(bottomNav).toBeHidden();
  });
});

test.describe('Homepage', () => {
  test('uses the planned hero copy and shows packages and community trips, without an operator list', async ({ page }) => {
    await mockApi(page, { operators: [APPROVED_OPERATOR] });
    await page.goto('/'); await rejectCookies(page);

    await expect(page.getByRole('heading', { level: 1, name: 'Find your next group trip' })).toHaveText('Find your next group trip');
    await expect(page.getByText('Verified tour operators and community trips', { exact: true }).first()).toHaveText('Verified tour operators and community trips');
    await expect(page.getByRole('heading', { name: 'Tour packages', level: 2 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'View all tour packages' })).toHaveAttribute('href', '/trips');
    await expect(page.getByRole('heading', { name: 'Community trips', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Verified tour operators' })).toHaveCount(0);
    await expect(page.getByTestId('home-operator-list')).toHaveCount(0);
  });

  test('the header partner button uses the brand colour', async ({ page }) => {
    test.skip(isMobileProject(), 'Header partner button is shown from tablet width');
    await mockApi(page);
    await page.goto('/'); await rejectCookies(page);
    const partner = page.locator('header').getByRole('link', { name: 'Become a Partner' });
    await expect(partner).toHaveClass(/\btext-primary\b/);
    await expect(partner).toHaveClass(/\bbg-primary\/10\b/);
  });
});
