import { test, expect } from '@playwright/test';
test('payout rows identify an archived trip separately from an open departure', async ({ page }) => {
 await page.addInitScript(() => localStorage.setItem('mgt_token', 'mock-admin'));
 await page.route('**/api/**', async route => {
  const path = new URL(route.request().url()).pathname;
  let json: any = [];
  if(path.endsWith('/auth/me')) json = { user_id: 'admin', role: 'ADMIN', name: 'Admin' };
  if(path.endsWith('/finance/settlement-controls')) json = { mode: 'OFF', revision: 0, automatic_releases_enabled: false };
  if(path.endsWith('/finance/departure-payouts')) json = { items: [], next_cursor: null };
  if(path.endsWith('/finance/settlements')) json = { metrics: {}, settlements: [{ trip_id: 'dep-old', departure_id: 'dep-old', tour_id: 'trip_0000000000000098', tour_status: 'ARCHIVED', trip_name: 'Royal Rajasthan Expedition', agency_name: 'mgtagency', trip_status: 'open', gross_sales: 0, confirmed_seats: 0, total_seats: 15, total_bookings: 0, platform_commission: 0, net_agency_earnings: 0, commission_rate_percentage: 0.2, settlement_status: 'NO_EARNINGS' }] };
  await route.fulfill({ json });
 });
 await page.goto('/admin/payouts');
 const cookie=page.getByRole('button',{name:'Reject optional',exact:true}); if(await cookie.isVisible()) await cookie.click();
 await expect(page.getByText('Delete trip',{exact:true})).toBeVisible();
 await expect(page.getByText('Departure: open',{exact:true})).toBeVisible();
 await expect(page.getByText('Trip ID: trip_0000000000000098',{exact:true})).toBeVisible();
});
