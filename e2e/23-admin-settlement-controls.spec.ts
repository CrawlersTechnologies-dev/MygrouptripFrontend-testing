import { test, expect, type Page } from '@playwright/test';

async function setup(page: Page, stale = false) {
 let policy = { revision: 0, mode: 'OFF', paused: true, clearance_hours: 24, per_release_limit_paise: '0', daily_limit_paise: '0', automatic_releases_enabled: false };
 let tripHold = { revision: 0, active: false, reason: '', updated_at: null };
 let partnerHold = { ...tripHold };
 let settingWrites = 0, holdWrites = 0, transfers = 0;
 await page.addInitScript(() => localStorage.setItem('mgt_token', 'mock-admin-controls'));
 await page.route('**/api/**', async route => {
  const path = new URL(route.request().url()).pathname;
  const method = route.request().method();
  let body: any = []; let status = 200;
  if (path.endsWith('/auth/me')) body = { user: { user_id: 'admin_a', role: 'ADMIN', name: 'Test Admin', email: 'test@example.invalid', account_status: 'ACTIVE' }, permissions: ['ADMIN'] };
  else if (path.endsWith('/finance/settlement-controls')) {
   if (method === 'PUT') {
    settingWrites++;
    const payload = route.request().postDataJSON();
    expect(payload.mode).toBe('PREVIEW'); expect(payload.reason.length).toBeGreaterThanOrEqual(5);
    expect(payload).not.toHaveProperty('automatic_releases_enabled');
    if (stale) { status = 409; body = { detail: 'Settlement controls changed in another session. Refresh and review before saving.' }; }
    else { policy = { ...policy, ...payload, revision: policy.revision + 1 }; body = policy; }
   } else body = policy;
  } else if (path.endsWith('/finance/settlements')) body = { metrics: {}, settlements: [{ trip_id: 'trip_a', trip_name: 'Sandbox departure', agency_name: 'Test Partner', trip_status: 'completed', settlement_status: 'ELIGIBLE', local_holds: { trip: tripHold, partner: partnerHold }, gross_sales: 1000, platform_commission: 50, net_agency_earnings: 950, commission_rate_percentage: 5, confirmed_seats: 1, total_bookings: 1 }] };
  else if (path.endsWith('/trip_a/preview')) body = { trip_id: 'trip_a', trip_name: 'Sandbox departure', partner_id: 'partner_a', partner_name: 'Test Partner', policy, trip_hold: tripHold, partner_hold: partnerHold, can_release: false, provider_hold_applied: false,
   snapshot: { gross_paise: '100000', commission_paise: '5000', net_paise: '95000', reconciled: false }, bank: { bank_name: 'TEST BANK', last4: '1191' }, blockers: ['Automatic releases are disabled.', ...(tripHold.active ? [`Trip hold: ${tripHold.reason}`] : [])] };
  else if (path.includes('/settlement-holds/')) {
   holdWrites++; const payload = route.request().postDataJSON();
   expect(payload.reason.length).toBeGreaterThanOrEqual(5);
   if (path.includes('/TRIP/')) { tripHold = { ...payload, revision: tripHold.revision + 1 }; body = tripHold; }
   else { partnerHold = { ...payload, revision: partnerHold.revision + 1 }; body = partnerHold; }
  } else if (path.endsWith('/action')) { transfers++; status = 409; body = { detail: 'Disabled' }; }
  await route.fulfill({ status, json: body });
 });
 await page.goto('/admin/payouts');
 const cookies = page.getByRole('button', { name: 'Reject optional', exact: true });
 await expect(cookies).toBeVisible(); await cookies.click();
 await expect(page.getByRole('heading', { name: 'Settlement automation', exact: true })).toBeVisible();
 return { writes: () => settingWrites, holds: () => holdWrites, transfers: () => transfers };
}

test('admin saves Preview-only policy and cannot access automatic release', async ({ page }) => {
 const result = await setup(page);
 await page.getByLabel('Mode', { exact: true }).selectOption('PREVIEW');
 await page.getByLabel('Per-release limit (₹)').fill('5000.25');
 await page.getByLabel('Daily limit (₹)').fill('20000');
 await page.getByLabel('Reason for settings change').fill('Finance preview review');
 await page.getByRole('button', { name: 'Save settlement settings' }).click();
 await expect(page.getByRole('status')).toContainText('Automatic releases remain disabled.');
 await expect(page.getByLabel('Mode', { exact: true })).toHaveValue('PREVIEW');
 await expect(page.getByText('Revision 1.', { exact: false })).toBeVisible();
 await expect(page.getByRole('button', { name: 'Disburse Payout' })).toHaveCount(0);
 expect(result.writes()).toBe(1); expect(result.transfers()).toBe(0);
});

test('admin reviews masked snapshot and manages independent local holds', async ({ page, isMobile }) => {
 const result = await setup(page);
 await page.getByRole('button', { name: 'Preview & holds' }).click();
 const dialog = page.getByRole('dialog');
 await expect(dialog.getByText('₹950.00', { exact: true })).toBeVisible();
 await expect(dialog.getByText('TEST BANK ••••1191', { exact: true })).toBeVisible();
 await expect(dialog.getByRole('button', { name: 'Automatic release disabled' })).toBeDisabled();
 await expect(dialog.getByRole('button', { name: 'Place trip hold' })).toBeDisabled();
 await dialog.getByLabel('Reason for hold change').fill('Review refund request');
 await dialog.getByRole('button', { name: 'Place trip hold' }).click();
 await expect(dialog.getByRole('button', { name: 'Remove trip hold' })).toBeVisible();
 await expect(dialog.getByRole('button', { name: 'Place partner hold' })).toBeVisible();
 await dialog.getByLabel('Reason for hold change').fill('Partner documents review');
 await dialog.getByRole('button', { name: 'Place partner hold' }).click();
 await expect(dialog.getByRole('button', { name: 'Remove partner hold' })).toBeVisible();
 await page.screenshot({ path: `/private/tmp/admin-controls-preview-${isMobile ? 'mobile' : 'desktop'}.png`, fullPage: true });
 await dialog.getByRole('button', { name: 'Close', exact: true }).click();
 await expect(page.getByText('Local trip hold', { exact: true })).toBeVisible();
 await expect(page.getByText('Local partner hold', { exact: true })).toBeVisible();
 expect(result.holds()).toBe(2); expect(result.transfers()).toBe(0);
});

test('stale settings cannot produce a saved confirmation', async ({ page }) => {
 await setup(page, true);
 await page.getByLabel('Mode', { exact: true }).selectOption('PREVIEW');
 await page.getByLabel('Reason for settings change').fill('Concurrent admin review');
 await page.getByRole('button', { name: 'Save settlement settings' }).click();
 await expect(page.getByRole('alert').filter({ hasText: 'changed in another session' })).toBeVisible();
 await expect(page.getByText('Settlement settings saved.', { exact: false })).toHaveCount(0);
});

test('production vendor Active remains separate from disabled application automation', async ({ page }) => {
 await setup(page);
 await page.route('**/api/admin/finance/cashfree-status*', async route => {
  await route.fulfill({ json: { environment: 'PRODUCTION', credentials_configured: true, checked_at: '2026-10-26T10:00:00Z', merchant: { status: null, error: 'Production merchant activation must be confirmed with Cashfree.' },
   vendor: { vendor_id: 'test_vendor', name: 'Test Vendor', status: 'ACTIVE', phone: '••••9999', email: 'v•••@example.invalid', account_type: 'INDIVIDUAL', business_type: 'INDIVIDUAL',
    bank: { account_number: '••••1191', account_holder: 'Test Holder', ifsc: 'YESB0000262' }, settlement_cycle: { id: '2', description: 'Provider returned settlement schedule' },
    dashboard_access: false, documents: [{ type: 'PAN_NUMBER', masked_value: '••••234F', status: 'IN_REVIEW' }] }, automatic_releases_enabled: false } });
 });
 await expect(page.getByText('MyGroupTrip mode: OFF · Automatic releases: Disabled', { exact: true })).toBeVisible();
 await expect(page.locator('#settlement-mode option[value="AUTOMATIC"]')).toBeDisabled();
 await page.getByRole('link', { name: 'Cashfree Vendors', exact: true }).click();
 await page.getByLabel('Cashfree Vendor ID Lookup', { exact: true }).fill('test_vendor');
 await page.getByRole('button', { name: 'Refresh Cashfree status', exact: true }).click();
 const status = page.getByLabel('Current Cashfree status', { exact: true });
 await expect(status.getByText('PRODUCTION', { exact: true })).toBeVisible();
 await expect(status.getByText('Status: ACTIVE', { exact: true })).toBeVisible();
 await expect(status.getByText('Provider returned settlement schedule', { exact: true })).toBeVisible();
 await expect(status.getByText('••••1191', { exact: true })).toBeVisible();
 await page.route('**/api/admin/finance/cashfree-status*', route => route.fulfill({ status: 502, json: { detail: 'Provider status unavailable. Please retry.' } }));
 await page.getByRole('button', { name: 'Refresh Cashfree status', exact: true }).click();
 await expect(status.getByRole('alert')).toContainText('Provider status unavailable');
 await expect(status.getByText('Status: ACTIVE', { exact: true })).toHaveCount(0);
});
