import { test, expect, type Locator } from '@playwright/test';

async function expectIcon(icon: Locator, size: number) {
  await expect(icon).toHaveClass(/\bMuiSvgIcon-root\b/);
  await expect(icon).toHaveClass(/\bmgt-icon\b/);
  await expect(icon).toHaveCSS('width', `${size}px`);
  await expect(icon).toHaveCSS('height', `${size}px`);
  await expect(icon).toHaveAttribute('aria-hidden', 'true');
  await expect(icon).toHaveAttribute('focusable', 'false');
}

test.beforeEach(async ({ page }) => {
  await page.context().clearCookies();
  await page.addInitScript(() => { localStorage.clear(); sessionStorage.clear(); });
});

test('login icons retain their sizes, accessible controls and semantic colours in both themes', async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on('console', message => {
    if (message.type() === 'error' && /hydration|did not match|cannot be a descendant/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });
  await page.route('**/api/auth/**', route => {
    const isLookup = route.request().url().endsWith('/lookup');
    return route.fulfill({ status: isLookup ? 200 : 401, contentType: 'application/json',
      body: JSON.stringify(isLookup ? { flow: 'PASSWORD', masked_identifier: 't*****r@example.com' } : { message: 'Invalid credentials' }) });
  });
  await page.goto('/login');
  const dialog = page.getByRole('dialog');
  await expectIcon(dialog.getByRole('button', { name: 'Close', exact: true }).locator('svg'), 18);
  const identifier = dialog.getByLabel('Phone number or email', { exact: true });
  await identifier.fill('9876543210');
  await expectIcon(dialog.locator('[data-mgt-icon="chevron-down"]'), 12);
  await identifier.fill('test.traveler@mygrouptrip.in');
  await page.getByTestId('send-otp-btn').click();
  await expectIcon(dialog.locator('[data-mgt-icon="email"]'), 16);
  const password = dialog.getByLabel('Enter password', { exact: true });
  const show = dialog.getByRole('button', { name: 'Show password', exact: true });
  await expect(show).toHaveAttribute('aria-controls', await password.getAttribute('id') as string);
  await expect(show).toHaveAttribute('aria-pressed', 'false');
  await expectIcon(show.locator('svg'), 17);
  await password.fill('WrongPassword123!');
  await show.click();
  await expect(password).toHaveAttribute('type', 'text');
  const hide = dialog.getByRole('button', { name: 'Hide password', exact: true });
  await expect(hide).toHaveAttribute('aria-pressed', 'true');
  await expectIcon(hide.locator('[data-mgt-icon="visibility-off"]'), 17);
  await hide.click();
  await expect(password).toHaveAttribute('type', 'password');
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Invalid credentials');
  for (const [theme, color] of [['light', 'rgb(192, 57, 43)'], ['dark', 'rgb(255, 123, 112)']]) {
    await page.evaluate(value => document.documentElement.classList.toggle('dark', value === 'dark'), theme);
    const eye = dialog.locator('[data-mgt-icon="visibility"]');
    await expect(eye).toHaveCSS('color', color);
    await expect(eye).toHaveCSS('fill', color);
    await expect(dialog.locator('.mgt-field-error-icon')).toHaveCSS('background-color', color);
    await expect(dialog.getByRole('alert')).toHaveCSS('font-size', '12px');
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      await expectIcon(eye, 17);
      await expect.poll(() => dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
  }
  expect(hydrationErrors).toEqual([]);
});

test('phone and resend use Material icons while the MGT brand asset stays custom', async ({ page }) => {
  await page.route('**/api/auth/**', route => {
    const endpoint = new URL(route.request().url()).pathname.replace('/api/auth/', '');
    const responses: Record<string, unknown> = { lookup: { flow: 'OTP' },
      'otp/send': { reqId: 'test-request' }, 'otp/retry': { ok: true } };
    return route.fulfill({ status: endpoint in responses ? 200 : 400, contentType: 'application/json',
      body: JSON.stringify(responses[endpoint] ?? { message: 'Unexpected auth request' }) });
  });
  await page.goto('/login');
  await expect(page.getByLabel('Phone number or email', { exact: true })).toBeVisible();
  await page.clock.install();
  await page.getByLabel('Phone number or email', { exact: true }).fill('9876543210');
  await page.getByTestId('send-otp-btn').click();
  const dialog = page.getByRole('dialog');
  await expectIcon(dialog.locator('[data-mgt-icon="phone"]'), 16);
  await expect(dialog.getByText(/Resend code in/)).toBeVisible();
  // Let the entrance animation finish before freezing the page's timer clock.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 5000);
  const countdown = dialog.getByText(/Resend code in/);
  const initialSeconds = Number((await countdown.innerText()).match(/(\d+)s/)![1]);
  for (let remaining = initialSeconds - 1; remaining >= 0; remaining--) {
    await page.clock.runFor(1_000);
    if (remaining > 0) await expect(dialog.getByText(`Resend code in ${remaining}s`)).toBeVisible();
  }
  const resend = dialog.getByRole('button', { name: 'Resend Code', exact: true });
  await expect(resend).toBeVisible();
  await expectIcon(resend.locator('[data-mgt-icon="refresh"]'), 14);
  await expect(dialog.locator('img[alt="MyGroupTrip"]')).toHaveJSProperty('naturalWidth', 546);
  const request = page.waitForRequest('**/api/auth/otp/retry');
  await resend.click();
  expect((await request).postDataJSON()).toEqual({ reqId: 'test-request', channel: '11' });
  await expect(dialog.getByText(/Resend code in/)).toBeVisible();
});
