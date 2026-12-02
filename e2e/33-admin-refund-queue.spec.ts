import { test, expect, type Page } from '@playwright/test';

const row = (booking_id: string, refund_status: string, status: string, title: string) => ({
  booking_id, refund_status, status, total_price: 1500, ticket_count: 2,
  user: { name: `Guest ${booking_id}`, email: `${booking_id}@example.invalid` },
  event: { title }, ticket_type: { name: 'General' },
});

async function mockRefundQueue(page: Page, refundResponse: (bookingId: string) => { status: number; json: unknown }) {
  const refundCalls: { bookingId: string; body: unknown }[] = [];
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'finance-admin'));
  await page.route('**/api/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { user_id: 'usr_admin', role: 'ADMIN', admin_role: 'ADMIN', name: 'Finance Admin', account_status: 'ACTIVE' } });
    if (path.endsWith('/admin/bookings')) return route.fulfill({ json: [
      row('bk_req', 'requested', 'confirmed', 'Requested Night'),
      row('bk_pend', 'pending', 'cancelled', 'Pending Night'),
      row('bk_fail', 'failed', 'cancelled', 'Bank Failed Night'),
      row('bk_done', 'refunded', 'refunded', 'Refunded Night'),
    ] });
    const refund = path.match(/\/admin\/bookings\/([^/]+)\/refund$/);
    if (refund && request.method() === 'POST') {
      refundCalls.push({ bookingId: refund[1], body: request.postDataJSON() });
      await new Promise(resolve => setTimeout(resolve, 400));
      const { status, json } = refundResponse(refund[1]);
      return route.fulfill({ status, json });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto('/admin/tickets');
  await page.getByRole('button', { name: 'Reject optional' }).click({ timeout: 3000 }).catch(() => {});
  return refundCalls;
}

const rowFor = (page: Page, title: string) => page.getByRole('row').filter({ hasText: title });

test('each refund state shows only the actions that are safe for it', async ({ page }) => {
  await mockRefundQueue(page, () => ({ status: 200, json: {} }));

  await expect(rowFor(page, 'Requested Night')).toContainText('Refund Requested');
  await expect(rowFor(page, 'Requested Night').getByRole('button', { name: /Approve Refund/ })).toBeVisible();

  await expect(rowFor(page, 'Pending Night')).toContainText('Refund Pending');
  await expect(rowFor(page, 'Pending Night').getByRole('button', { name: 'Check Status' })).toBeVisible();
  await expect(rowFor(page, 'Pending Night').getByRole('button', { name: /Approve|Reject/ })).toHaveCount(0);

  await expect(rowFor(page, 'Bank Failed Night')).toContainText('Refund Failed');
  await expect(rowFor(page, 'Bank Failed Night').getByRole('button')).toHaveCount(0);

  await expect(rowFor(page, 'Refunded Night')).toContainText('Refunded');
  await expect(rowFor(page, 'Refunded Night').getByRole('button')).toHaveCount(0);
});

test('double-clicking Approve sends one refund request', async ({ page }) => {
  const calls = await mockRefundQueue(page, () => ({ status: 200, json: { booking_id: 'bk_req', refund_status: 'pending', status: 'cancelled' } }));

  const approve = rowFor(page, 'Requested Night').getByRole('button', { name: /Approve Refund/ });
  await approve.dblclick();
  await expect(rowFor(page, 'Requested Night').getByRole('button', { name: 'Processing…' })).toBeDisabled();
  await expect(page.getByText('Refund sent to the payment gateway and pending confirmation')).toBeVisible();
  expect(calls).toEqual([{ bookingId: 'bk_req', body: { action: 'approve' } }]);
});

test('the server reason is shown when a refund is refused', async ({ page }) => {
  await mockRefundQueue(page, () => ({ status: 409, json: { detail: 'This refund is already being processed. Refresh in a minute to see its status.' } }));
  await rowFor(page, 'Pending Night').getByRole('button', { name: 'Check Status' }).click();
  await expect(page.getByText('This refund is already being processed. Refresh in a minute to see its status.')).toBeVisible();
});
