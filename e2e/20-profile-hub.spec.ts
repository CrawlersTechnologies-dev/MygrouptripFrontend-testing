import { test, expect, type Page } from '@playwright/test';

// Every browser API call is mocked: no real accounts, operators or customer data.
const TRAVELLER = {
  user_id: 'review_user', name: 'Review Traveler', email: 'review@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE',
  created_at: '2025-03-01T00:00:00Z', phone_verified_at: '2025-03-01T00:00:00Z', email_verified: false, bio: '', location: '', picture: '',
};
const COMPLETE = { ...TRAVELLER, bio: 'Sample bio for review.', location: 'Pune, India', picture: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' };
const APPROVED_AGENCY = { host_id: 'host_review', user_id: 'review_user', status: 'APPROVED', display_name: 'Review Agency', slug: 'reviewagency' };

async function openProfile(page: Page, user = TRAVELLER, agency: unknown = { status: 'NOT_APPLIED' }) {
  const calls = { logout: 0 };
  await page.route('**/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user, permissions: ['USER'] }) }));
  await page.route('**/api/agency/me', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(agency) }));
  await page.route('**/api/auth/logout', route => {
    calls.logout += 1;
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' });
  });
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'review-mock-token'));
  await page.goto('/user/profile');
  await expect(page.getByRole('heading', { name: 'Profile', level: 1 })).toBeVisible({ timeout: 15000 });
  const banner = page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' });
  await banner.getByRole('button', { name: 'Reject optional', exact: true }).click();
  await expect(banner).toHaveCount(0);
  return calls;
}

test.describe('Profile account hub (PROFILE-HUB)', () => {
  test('PROFILE-HUB-001: shows only real identity details, with no guessed location or share link', async ({ page }) => {
    await openProfile(page);
    const card = page.getByTestId('profile-identity-card');
    await expect(card.getByTestId('profile-name')).toHaveText('Review Traveler');
    await expect(card.getByText('Traveller since 2025')).toBeVisible();
    await expect(card.getByText('Phone verified')).toBeVisible();
    await expect(card.getByText('Email verified')).toHaveCount(0);
    await expect(card.locator('svg.lucide-map-pin')).toHaveCount(0);
    await expect(page.getByText(/Bengaluru|Bangalore/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /share/i })).toHaveCount(0);
    await expect(page.getByTestId('profile-tab-trips')).toHaveCount(0);
  });

  test('PROFILE-HUB-002: the page holds no link lists that repeat the account menu or footer', async ({ page }) => {
    await openProfile(page);
    const main = page.getByTestId('profile-page');
    for (const href of ['/user/trips', '/user/my-bookings', '/user/wishlist', '/user/messages', '/user/settings', '/user/payment-history', '/user/settings/payment-history', '/help', '/terms-and-conditions', '/privacy-policy']) {
      await expect(main.locator(`a[href="${href}"]`)).toHaveCount(0);
    }
    await expect(main.getByRole('button', { name: /sign out/i })).toHaveCount(0);

    if (test.info().project.name === 'mobile-chrome') {
      await expect(page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Profile', exact: true })).toHaveAttribute('aria-current', 'page');
      return;
    }
    await page.getByTestId('nav-profile-trigger').click();
    const menu = page.getByTestId('nav-profile-menu');
    await expect(menu.getByRole('menuitem', { name: 'My account' })).toHaveAttribute('href', '/user/profile');
    await expect(menu.getByRole('menuitem', { name: 'Help centre' })).toHaveAttribute('href', '/help');
  });

  test('PROFILE-HUB-003: the completion prompt lists what is missing and opens the editor without a guessed location', async ({ page }) => {
    await openProfile(page);
    const prompt = page.getByTestId('profile-completion');
    await expect(prompt).toContainText('0 of 3 done');
    await prompt.getByRole('button', { name: 'Add details' }).click();
    const dialog = page.getByTestId('edit-profile-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('edit-profile-name-input')).toHaveValue('Review Traveler');
    await expect(dialog.getByTestId('edit-profile-location-input')).toHaveValue('');
  });

  test('PROFILE-HUB-004: a complete profile hides the prompt and shows the saved bio and city', async ({ page }) => {
    await openProfile(page, COMPLETE);
    await expect(page.getByTestId('profile-completion')).toHaveCount(0);
    const card = page.getByTestId('profile-identity-card');
    await expect(card.getByText('Sample bio for review.')).toBeVisible();
    await expect(card.getByText('Pune, India')).toBeVisible();
  });

  test('PROFILE-HUB-005: an approved operator sees its status and its public operator page', async ({ page }) => {
    await openProfile(page, COMPLETE, APPROVED_AGENCY);
    const partner = page.getByTestId('profile-section-partner');
    await expect(partner.getByText('Review Agency')).toBeVisible();
    await expect(partner.getByTestId('profile-partner-status')).toHaveText('Approved');
    await expect(partner.getByTestId('profile-operator-page-link')).toHaveAttribute('href', '/tour-operators/reviewagency');
  });

  test('PROFILE-HUB-006: a traveller without an operator profile gets the partner entry and no status', async ({ page }) => {
    await openProfile(page);
    const partner = page.getByTestId('profile-section-partner');
    await expect(partner.getByRole('link', { name: 'Become a Partner' })).toBeVisible();
    await expect(partner.getByTestId('profile-partner-status')).toHaveCount(0);
    await expect(partner.getByTestId('profile-operator-page-link')).toHaveCount(0);
  });

  test('PROFILE-HUB-008: the account menu switches between Profile, Payments and Settings', async ({ page }) => {
    await openProfile(page);
    const nav = page.getByRole('navigation', { name: 'Account' });
    await expect(nav.getByRole('link')).toHaveText(['Profile', 'My Bookings', 'Wishlist', 'Messages', 'Payments', 'Settings']);
    await expect(page.getByTestId('profile-identity-card')).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByTestId('account-signout-btn')).toBeVisible();

    await nav.getByRole('link', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/\/user\/settings$/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('profile-identity-card').getByTestId('profile-name')).toHaveText('Review Traveler');
    await expect(page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');

    await page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Payments' }).click();
    await expect(page).toHaveURL(/\/user(\/settings)?\/payment-history$/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Payment History', level: 1 })).toBeVisible({ timeout: 15000 });
  });

  test('PROFILE-HUB-007: Sign out from the account menu revokes the session', async ({ page }) => {
    const calls = await openProfile(page);
    if (test.info().project.name === 'mobile-chrome') await page.getByTestId('account-signout-btn').click();
    else {
      await page.getByTestId('nav-profile-trigger').click();
      await page.getByTestId('nav-sign-out').click();
    }
    await expect.poll(() => calls.logout).toBe(1);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  });
});
