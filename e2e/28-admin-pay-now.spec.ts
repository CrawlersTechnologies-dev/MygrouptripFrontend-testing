import { test, expect, type Page } from '@playwright/test';

const HASH = 'a'.repeat(64);
const policy = { revision: 2, mode: 'OFF', paused: false, clearance_hours: 24, per_release_limit_paise: '10000000', daily_limit_paise: '10000000',
  payout_before_departure_percent: 60, payout_after_departure_percent: 40, auto_approve_before_departure: true, auto_approve_after_departure: true,
  automatic_releases_enabled: false, automatic_mode_available: false };
const stage = (stage: string, amount: string, status: string, extra: Record<string, unknown> = {}) =>
  ({ stage_id: `st_${stage}`, stage, amount_paise: amount, status, snapshot_hash: HASH, transfer_id: `mgt_${stage.toLowerCase()}`, dispatched_at: null, hold_reason: null, ...extra });
const plan = (before: ReturnType<typeof stage>) => ({ plan_id: 'plan1', departure_id: 'dep1', environment: 'SANDBOX', before_percent: 60, net_paise: '999900',
  stages: [before, stage('STAGE_2_POST_DEPARTURE', '399960', 'AWAITING_DEPARTURE')] });

async function mockFinance(page: Page, me: Record<string, unknown>, extraRows: Record<string, unknown>[] = []) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  let advancePaid = false;
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'finance-admin'));
  await page.route('**/api/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const body = request.postDataJSON?.() ?? null;
    calls.push({ method: request.method(), path, body });
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { user_id: 'usr_admin', role: 'ADMIN', name: 'Finance Admin', account_status: 'ACTIVE', ...me } });
    if (path.endsWith('/admin/finance/settlement-controls')) return route.fulfill({ json: policy });
    if (path.endsWith('/admin/finance/settlements')) return route.fulfill({ json: { metrics: {}, settlements: [
      { trip_id: 'dep1', departure_id: 'dep1', trip_name: 'Spiti Valley Explorer', agency_name: 'Wander Trails', trip_status: 'open', confirmed_seats: 4, total_seats: 12, total_bookings: 4,
        gross_sales: 9999, commission_rate_percentage: 0, platform_commission: 0, net_agency_earnings: 9999, bank_account: null,
        settlement_status: advancePaid ? 'ADVANCE_PAID' : 'PENDING', paid_amount: advancePaid ? 5999.4 : 0, local_holds: {} },
      { trip_id: 'dep_done', departure_id: 'dep_done', trip_name: 'Paid Goa Escape', agency_name: 'Wander Trails', trip_status: 'completed', confirmed_seats: 2, total_seats: 10, total_bookings: 2,
        gross_sales: 4000, commission_rate_percentage: 0, platform_commission: 0, net_agency_earnings: 4000, bank_account: null, settlement_status: 'SETTLED', paid_amount: 4000, payout_reference: 'UTR777', local_holds: {} },
      { trip_id: 'trip_old', trip_name: 'Older agency trip', agency_name: 'Old Agency', trip_status: 'completed', confirmed_seats: 2, total_seats: 10, total_bookings: 2,
        gross_sales: 500, commission_rate_percentage: 5, platform_commission: 25, net_agency_earnings: 475, bank_account: null, settlement_status: 'PENDING', local_holds: {} },
      ...extraRows,
    ] } });
    if (path.endsWith('/admin/finance/departure-payouts/dep1/evaluate')) return route.fulfill({ json: plan(stage('STAGE_1_PRE_DEPARTURE', '599940', 'ELIGIBLE')) });
    if (path.endsWith('/admin/finance/payout-automation')) return route.fulfill({ json: { running: false, interval_minutes: 15, last_run: null, environment: 'SANDBOX', sandbox_only: true, schema_ready: true, payouts_configured: true } });
    if (path.endsWith('/admin/finance/departure-payouts')) return route.fulfill({ json: { items: [{ departure_id: 'dep1', title: 'Spiti Valley Explorer', start_date: '2026-10-01', end_date: '2026-10-08', status: 'OPEN' }], next_cursor: null } });
    if (path.endsWith('/admin/finance/departure-payouts/dep1')) return route.fulfill({ json: plan(stage('STAGE_1_PRE_DEPARTURE', '599940', 'ON_HOLD', { hold_reason: 'Advance payout deadline passed. Finance review is required.' })) });
    if (path.endsWith('/payout-stages/st_STAGE_1_PRE_DEPARTURE/pay-now')) {
      advancePaid = true;
      return route.fulfill({ json: { result: { status: 'COMPLETED' }, payout: plan(stage('STAGE_1_PRE_DEPARTURE', '599940', 'COMPLETED', { dispatched_at: '2026-10-29T12:00:00Z', utr: 'UTR123' })) } });
    }
    return route.fulfill({ json: [] });
  });
  return calls;
}

async function openDeparture(page: Page) {
  await page.goto('/admin/payouts');
  const reject = page.getByRole('button', { name: 'Reject optional' });
  if (await reject.isVisible().catch(() => false)) await reject.click();
  await page.getByLabel('Departure', { exact: true }).selectOption('dep1');
}

test('admins can pay a payout stage now after confirming', async ({ page }) => {
  const calls = await mockFinance(page, { admin_role: 'ADMIN' });
  page.on('dialog', () => { throw new Error('Pay now must not use browser pop-ups'); });
  await openDeparture(page);

  const payAdvance = page.getByTestId('pay-now-STAGE_1_PRE_DEPARTURE');
  await expect(payAdvance).toHaveText('Pay ₹5,999.40 now');
  await expect(payAdvance).toBeDisabled();
  await expect(page.getByTestId('pay-now-STAGE_2_POST_DEPARTURE')).toBeDisabled();
  await expect(page.getByText('Pay the advance first. The final balance unlocks once Cashfree confirms it.')).toBeVisible();

  await page.getByLabel('Payout reason').fill('Partner needs funds for hotel deposits');
  await payAdvance.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Pay ₹5,999.40 now?');
  await expect(dialog).toContainText('sandbox, test money');
  expect(calls.some(c => c.path.endsWith('/pay-now'))).toBe(false);
  await dialog.getByRole('button', { name: 'Pay ₹5,999.40' }).click();

  await expect.poll(() => calls.find(c => c.path.endsWith('/pay-now'))?.body).toEqual({ snapshot_hash: HASH, reason: 'Partner needs funds for hotel deposits' });
  await expect(page.getByRole('status').filter({ hasText: 'Cashfree confirmed the payment.' })).toBeVisible();
  await expect(page.getByText('UTR123')).toBeVisible();
  await expect(payAdvance).toHaveCount(0);
});

test('admins can pay trip-wise from the departures list', async ({ page }) => {
  const calls = await mockFinance(page, { admin_role: 'ADMIN' });
  await page.goto('/admin/payouts');
  await page.getByRole('button', { name: 'Reject optional' }).click({ timeout: 3000 }).catch(() => {});
  await expect(page.getByTestId('pay-trip-dep1')).toBeVisible();
  await expect(page.getByTestId('pay-trip-trip_old')).toHaveCount(0);
  await page.getByTestId('pay-trip-dep1').click();

  const tripDialog = page.getByRole('dialog', { name: /Pay Spiti Valley Explorer/ });
  await expect(tripDialog).toContainText('Wander Trails');
  await expect(tripDialog.getByLabel('Departure', { exact: true })).toHaveCount(0);
  await expect.poll(() => calls.some(c => c.method === 'POST' && c.path.endsWith('/departure-payouts/dep1/evaluate'))).toBe(true);

  await tripDialog.getByLabel('Payout reason').fill('Advance for hotel bookings');
  await tripDialog.getByTestId('pay-now-STAGE_1_PRE_DEPARTURE').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Pay ₹5,999.40' }).click();

  await expect.poll(() => calls.find(c => c.path.endsWith('/pay-now'))?.path).toMatch(/st_STAGE_1_PRE_DEPARTURE\/pay-now$/);
  await expect(tripDialog.getByRole('status').filter({ hasText: 'Cashfree confirmed the payment.' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(tripDialog).toBeHidden();
  const row = page.getByRole('row').filter({ hasText: 'Spiti Valley Explorer' });
  await expect(row).toContainText('Advance paid');
  await expect(row).toContainText('₹5,999.4 of ₹9,999');
  await expect(page.getByTestId('pay-trip-dep1')).toBeVisible();
});

test('fully settled trips show Settled with the bank reference and no Pay button', async ({ page }) => {
  await mockFinance(page, { admin_role: 'ADMIN' });
  await page.goto('/admin/payouts');
  const row = page.getByRole('row').filter({ hasText: 'Paid Goa Escape' });
  await expect(row).toContainText('Settled');
  await expect(row).toContainText('UTR777');
  await expect(page.getByTestId('pay-trip-dep_done')).toHaveCount(0);
});

test('cancelling the confirmation sends nothing', async ({ page }) => {
  const calls = await mockFinance(page, { admin_role: 'ADMIN' });
  await openDeparture(page);
  await page.getByLabel('Payout reason').fill('Checking the popup only');
  await page.getByTestId('pay-now-STAGE_1_PRE_DEPARTURE').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
  expect(calls.some(c => c.path.endsWith('/pay-now'))).toBe(false);
});

test('custom-role admins with Finance access do not see Pay now', async ({ page }) => {
  await mockFinance(page, { role: 'USER', admin_role: 'CUSTOM', admin_role_id: 'role_fin', admin_permissions: ['FINANCE'] });
  await openDeparture(page);
  await expect(page.getByText('Stage 1 · Before departure')).toBeVisible();
  await expect(page.getByTestId('pay-now-STAGE_1_PRE_DEPARTURE')).toHaveCount(0);
  await expect(page.getByTestId('pay-trip-dep1')).toHaveCount(0);
});

const emptyDeparture = (n: number) => ({ trip_id: `dep_empty_${n}`, departure_id: `dep_empty_${n}`, trip_name: `Empty departure ${n}`, agency_name: 'mgtagency', trip_status: 'completed',
  confirmed_seats: 0, total_seats: 12, total_bookings: 0, gross_sales: 0, commission_rate_percentage: 0.2, platform_commission: 0, net_agency_earnings: 0, bank_account: null,
  settlement_status: 'NO_EARNINGS', paid_amount: 0, local_holds: {} });

test('trips with no paid bookings say Nothing to pay and have no Pay button', async ({ page }) => {
  await mockFinance(page, { admin_role: 'ADMIN' }, [emptyDeparture(1)]);
  await page.goto('/admin/payouts');
  const row = page.getByRole('row').filter({ hasText: 'Empty departure 1' });
  await expect(row).toContainText('Nothing to pay');
  await expect(page.getByTestId('pay-trip-dep_empty_1')).toHaveCount(0);
});

test('the departures list shows 10 trips per page', async ({ page }) => {
  await mockFinance(page, { admin_role: 'ADMIN' }, Array.from({ length: 10 }, (_, i) => emptyDeparture(i + 1)));
  await page.goto('/admin/payouts');
  await page.getByRole('button', { name: 'Reject optional' }).click({ timeout: 3000 }).catch(() => {});
  const pages = page.getByRole('navigation', { name: 'Departure settlements pages' });
  await expect(pages).toContainText('Showing 1–10 of 13 departures');
  await expect(page.getByText('Empty departure 7', { exact: true })).toBeVisible();
  await expect(page.getByText('Empty departure 8', { exact: true })).toHaveCount(0);
  await pages.getByRole('button', { name: 'Next' }).click();
  await expect(pages).toContainText('Page 2 of 2');
  await expect(page.getByText('Empty departure 10', { exact: true })).toBeVisible();
  await expect(page.getByText('Spiti Valley Explorer', { exact: true })).toHaveCount(0);
  await expect(pages.getByRole('button', { name: 'Next' })).toBeDisabled();
});
