import { test, expect, type Page } from '@playwright/test';

async function setup(page: Page, failed = false) {
  let status = failed ? 'FAILED' : 'AWAITING_APPROVAL', recoveryCalls = 0;
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'mock-admin-audit'));
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url()), path = url.pathname;
    let body: any = [], code = 200;
    if (path.endsWith('/auth/me')) body = { user: { user_id: 'admin1', role: 'ADMIN', name: 'Admin', email: 'test@example.invalid', account_status: 'ACTIVE' } };
    else if (path.endsWith('/finance/settlement-controls')) body = { revision: 0, mode: 'OFF', paused: true, clearance_hours: 24, per_release_limit_paise: '0', daily_limit_paise: '0', automatic_releases_enabled: false, payout_before_departure_percent: 60, payout_after_departure_percent: 40 };
    else if (path.endsWith('/finance/settlements')) body = { metrics: {}, settlements: [] };
    else if (path.endsWith('/finance/departure-payouts')) {
      const older = { departure_id: 'older', title: 'Older unpaid trip', start_date: '2020-01-01' };
      body = url.searchParams.get('search') ? { items: [older], next_cursor: null } : url.searchParams.get('cursor') ? { items: [older], next_cursor: null } : { items: [{ departure_id: 'new', title: 'New trip', start_date: '2099-01-01' }], next_cursor: 'new' };
    } else if (path.endsWith('/approve')) {
      expect(route.request().postDataJSON()).toEqual({ snapshot_hash: 'a'.repeat(64), reason: 'Reviewed net payable' }); status = 'ELIGIBLE'; body = {};
    } else if (path.endsWith('/recover')) {
      recoveryCalls++; expect(route.request().postDataJSON()).toEqual({ transfer_id: 'mgt_old', reason: 'Reviewed net payable' });
      code = 409; body = { detail: 'Cashfree has not confirmed a retryable failure. Reconcile instead.' };
    } else if (path.includes('/finance/departure-payouts/')) body = { before_percent: 60, environment: 'SANDBOX', net_paise: '10000', stages: [{ stage_id: 's1', stage: 'STAGE_1_PRE_DEPARTURE', amount_paise: '6000', status, snapshot_hash: 'a'.repeat(64), transfer_id: 'mgt_old', dispatched_at: failed ? '2026-01-01' : null, utr: null }] };
    await route.fulfill({ status: code, json: body });
  });
  await page.goto('/admin/payouts');
  const cookieButton = page.getByRole('button', { name: 'Reject optional', exact: true });
  await expect(cookieButton).toBeVisible(); await cookieButton.click();
  await expect(page.getByLabel('Departure', { exact: true })).toBeVisible();
  return { recoveryCalls: () => recoveryCalls };
}

test('older departures are accessible through pagination and search', async ({ page }) => {
  await setup(page);
  await page.getByRole('button', { name: 'Load more departures' }).click();
  await page.getByLabel('Departure', { exact: true }).selectOption('older');
  await expect(page.getByText('Stage 1 · Before departure', { exact: true })).toBeVisible();
  await page.getByLabel('Search payout departures').fill('Older unpaid');
  await page.getByRole('button', { name: 'Search departures', exact: true }).click();
  await expect(page.locator('#payout-departure option')).toHaveCount(2);
  await page.getByLabel('Departure', { exact: true }).selectOption('older');
  await expect(page.getByText('₹60.00', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: `/private/tmp/payout-ui-${test.info().project.name}.png`, fullPage: true });
});

test('approval updates the displayed state immediately', async ({ page }) => {
  await setup(page);
  await page.getByLabel('Departure', { exact: true }).selectOption('new');
  await page.getByLabel('Reason for approval or evidence decision').fill('Reviewed net payable');
  await page.getByRole('button', { name: 'Approve reviewed stage', exact: true }).click();
  await expect(page.getByText('Ready for release', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve reviewed stage', exact: true })).toHaveCount(0);
});

test('uncertain recovery displays the provider error without claiming a retry succeeded', async ({ page }) => {
  const result = await setup(page, true);
  await page.getByLabel('Departure', { exact: true }).selectOption('new');
  await page.getByLabel('Reason for approval or evidence decision').fill('Reviewed net payable');
  await page.getByRole('button', { name: 'Verify failure and prepare retry' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'not confirmed a retryable failure' })).toBeVisible();
  await expect(page.getByText('Transfer failed', { exact: true })).toBeVisible();
  expect(result.recoveryCalls()).toBe(1);
});


test('invalid payout percentages explain the problem and prevent saving', async ({ page }) => {
  await setup(page);
  await page.getByLabel('Before departure (%)', { exact: true }).fill('80');
  await page.getByLabel('Reason for settings change').fill('Review split settings');
  await expect(page.getByRole('alert').filter({ hasText: 'total 100%' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save settlement settings' })).toBeDisabled();
  await page.getByLabel('After departure (%)', { exact: true }).fill('20');
  await expect(page.getByRole('button', { name: 'Save settlement settings' })).toBeEnabled();
});
