import { test, expect, type Page } from '@playwright/test';

const traveler = { user_id: 'usr_auth_review', name: 'Test Traveler', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };
const session = { token: 'mock-session', user: traveler };

async function setup(page: Page, responses: Record<string, unknown>) {
  await page.addInitScript(() => { if (!sessionStorage.getItem('auth-review-initialized')) { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem('auth-review-initialized', '1'); } });
  // Every backend request is mocked; these tests never send real verification codes.
  await page.route('**/api/**', route => {
    const endpoint = new URL(route.request().url()).pathname.replace('/api/', '');
    if (endpoint === 'auth/me' && route.request().headers().authorization === `Bearer ${session.token}`) {
      return route.fulfill({ json: { user: traveler, permissions: ['USER'] } });
    }
    if (!endpoint.startsWith('auth/')) return route.fulfill({ json: [] });
    const found = endpoint in responses;
    return route.fulfill({ status: found ? 200 : 401, json: found ? responses[endpoint] : { detail: 'Not authenticated' } });
  });
  await page.goto('/login');
}

async function enterOtp(page: Page, identity = '9876543210') {
  await page.getByLabel('Phone number or email', { exact: true }).fill(identity);
  await page.getByTestId('send-otp-btn').click();
  await page.getByTestId('otp-input').fill('123456');
}

for (const identity of ['9876543210', 'traveler@example.com']) {
  test(`existing traveler signs in with OTP: ${identity}`, async ({ page }) => {
    await setup(page, {
      'auth/lookup': { flow: 'PASSWORD' }, 'auth/otp/send': { reqId: 'mock-request' },
      'auth/otp/verify': { ...session, is_new_user: false, profile_complete: true },
    });
    await enterOtp(page, identity);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token')).catch(() => null)).toBe(session.token);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/user\/trips$/);
    await expect(page.getByRole('heading', { name: 'My Trips', exact: true })).toBeVisible();
  });
}

for (const [label, response] of Object.entries({
  empty: {},
  incomplete: { ...session, profile_complete: false },
  newUser: { ...session, is_new_user: true },
  missingUserId: { token: 'mock-session', user: { name: 'Traveler' } },
})) {
  test(`OTP cannot create a session from ${label} response`, async ({ page }) => {
    await setup(page, {
      'auth/lookup': { flow: 'OTP' }, 'auth/otp/send': { reqId: 'mock-request' }, 'auth/otp/verify': response,
    });
    await enterOtp(page);
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText(/proof was not received|could not be completed/);
    await expect(page.getByTestId('otp-input')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  });
}

test('incomplete profile with a registration proof continues setup without saving its access token', async ({ page }) => {
  await setup(page, {
    'auth/lookup': { flow: 'OTP' }, 'auth/otp/send': { reqId: 'mock-request' },
    'auth/otp/verify': { ...session, profile_complete: false, registration_token: 'mock-proof' },
  });
  await enterOtp(page);
  await expect(page.getByRole('heading', { name: 'Complete your profile' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
});

test('new phone traveler creates a session only after completing the verified profile', async ({ page }) => {
  await setup(page, {
    'auth/lookup': { flow: 'OTP' }, 'auth/otp/send': { reqId: 'mock-request' },
    'auth/otp/verify': { registration_token: 'mock-proof', is_new_user: true }, 'auth/register': session,
  });
  await enterOtp(page);
  await page.getByLabel('Full name', { exact: true }).fill('Test Traveler');
  await page.getByLabel('Date of birth', { exact: true }).fill('1998-05-14');
  await page.getByRole('button', { name: 'Male', exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  await page.getByTestId('profile-submit-btn').click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token')).catch(() => null)).toBe(session.token);
  await expect(page).toHaveURL(/\/user\/trips$/);
});

test('empty password login response does not close the dialog or create a session', async ({ page }) => {
  await setup(page, { 'auth/lookup': { flow: 'PASSWORD' }, 'auth/login': {} });
  await page.getByLabel('Phone number or email', { exact: true }).fill('test.traveler@mygrouptrip.in');
  await page.getByTestId('send-otp-btn').click();
  await page.getByLabel('Enter password', { exact: true }).fill('mock-password');
  await page.getByRole('dialog').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('could not be completed');
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
});

test('successful OTP login restores the original booking destination', async ({ page }) => {
  await setup(page, {
    'auth/lookup': { flow: 'OTP' }, 'auth/otp/send': { reqId: 'mock-request' },
    'auth/otp/verify': { ...session, is_new_user: false, profile_complete: true },
  });
  await page.goto('/login?redirect=%2Fuser%2Ftrips%3Fbooking%3Dresume');
  await enterOtp(page);
  await expect(page).toHaveURL(/\/user\/trips\?booking=resume$/);
  await expect(page.getByRole('heading', { name: 'My Trips', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token')).catch(() => null)).toBe(session.token);
});

for (const verified of [true, false]) {
  test(`email-first signup requires mobile proof before entry: verified=${verified}`, async ({ page }) => {
    await setup(page, {
      'auth/lookup': { flow: 'OTP' }, 'auth/otp/send': { success: true },
      'auth/otp/verify': { registration_token: 'email-proof', is_new_user: true },
      'auth/register/phone/send': { reqId: 'phone-request' },
      'auth/register/phone/verify': verified ? { phone_token: 'phone-proof' } : { verified: true },
      'auth/register': session,
    });
    await enterOtp(page, 'traveler@example.com');
    await page.getByLabel('Full name', { exact: true }).fill('Test Traveler');
    await page.getByLabel('Date of birth', { exact: true }).fill('1998-05-14');
    await page.getByRole('button', { name: 'Female', exact: true }).click();
    const create = page.getByTestId('profile-submit-btn');
    await expect(create).toBeDisabled();
    await page.getByLabel('Mobile number', { exact: true }).fill('9876543210');
    await page.getByRole('button', { name: 'Send code', exact: true }).click();
    await page.getByLabel('6-digit verification code', { exact: true }).fill('112233');
    await page.getByRole('button', { name: 'Verify', exact: true }).click();
    if (!verified) {
      await expect(page.getByRole('dialog').getByRole('alert')).toContainText('proof was not received');
      await expect(create).toBeDisabled();
      expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
      return;
    }
    await expect(create).toBeEnabled();
    const request = page.waitForRequest('**/api/auth/register');
    await create.click();
    expect((await request).postDataJSON()).toMatchObject({
      email: 'traveler@example.com', phone: '+919876543210',
      registration_token: 'email-proof', phone_token: 'phone-proof',
      date_of_birth: '1998-05-14', gender: 'female',
    });
    await expect.poll(() => page.evaluate(() => localStorage.getItem('mgt_token')).catch(() => null)).toBe(session.token);
    await expect(page).toHaveURL(/\/user\/trips$/);
    await expect(page.getByRole('heading', { name: 'My Trips', exact: true })).toBeVisible();
  });
}

test('stored admin account opens password entry without requesting an OTP', async ({ page }) => {
  let otpRequests = 0;
  page.on('request', request => { if (request.url().includes('/auth/otp/send')) otpRequests++; });
  await setup(page, { 'auth/lookup': { flow: 'PASSWORD', admin_password_login: true } });
  await page.getByLabel('Phone number or email', { exact: true }).fill('admin@mygrouptrip.in');
  await page.getByTestId('send-otp-btn').click();
  await expect(page.getByLabel('Enter password', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Enter password', { exact: true })).toHaveAttribute('type', 'password');
  expect(otpRequests).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
});
