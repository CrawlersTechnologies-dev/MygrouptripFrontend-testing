import { test, expect } from '@playwright/test';

const routes = ['dashboard', 'analytics', 'users', 'tour-packages', 'tour-bookings', 'community-trips', 'trips', 'agencies', 'agency-kyc', 'hosts', 'kyc', 'events', 'tickets', 'payments', 'payouts', 'vendors', 'support', 'audit-logs', 'deletions', 'storage', 'settings'];
for (const route of routes) test(`admin opens /admin/${route} without a browser crash`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'route-audit-admin'));
  await page.route('**/api/**', async request => {
    const path = new URL(request.request().url()).pathname;
    let body: any = [];
    if (path.endsWith('/auth/me')) body = { user: { user_id: 'audit-admin', role: 'ADMIN', name: 'Audit Admin', account_status: 'ACTIVE' } };
    else if (path.endsWith('/admin/dashboard')) body = {};
    else if (path.endsWith('/finance/settlements')) body = { metrics: {}, settlements: [] };
    else if (path.endsWith('/finance/settlement-controls')) body = { revision: 0, mode: 'OFF', paused: true, clearance_hours: 24, before_percent: 60, after_percent: 40, per_release_limit_paise: '0', daily_limit_paise: '0', automatic_releases_enabled: false };
    else if (path.endsWith('/finance/payout-automation')) body = { schema_ready: false, environment: 'SANDBOX', payouts_configured: false };
    else if (path.endsWith('/settings')) body = {};
    if (request.request().method() !== 'GET') return request.fulfill({ status: 409, json: { detail: 'Disposable browser audit: no real changes.' } });
    await request.fulfill({ json: body });
  });
  await page.goto(`/admin/${route}`);
  await expect(page).toHaveURL(new RegExp(`/admin/${route}$`));
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('main')).not.toHaveText('');
  await expect(page.getByText(/unexpected application error|application error:|something went wrong/i)).toHaveCount(0);
  await expect.poll(() => errors).toEqual([]);
  await page.screenshot({ path: test.info().outputPath('page.png'), fullPage: true });
});
