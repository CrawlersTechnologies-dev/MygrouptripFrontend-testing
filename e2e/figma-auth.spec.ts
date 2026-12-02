import { test, expect, type Page, type Locator } from '@playwright/test';

async function mockAuth(page: Page, responses: Record<string, unknown>) {
  await page.route('**/api/auth/**', route => {
    const endpoint = new URL(route.request().url()).pathname.replace('/api/auth/', '');
    return route.fulfill({
      status: endpoint in responses ? 200 : 400,
      contentType: 'application/json', body: JSON.stringify(responses[endpoint] ?? { message: 'Unexpected auth request' })
    });
  });
}

test.describe('Figma traveler authentication', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await page.addInitScript(() => { localStorage.clear(); sessionStorage.clear(); });
  });

  test('single identity field, exact coral action, local logo and responsive card', async ({ page }) => {
    await mockAuth(page, {});
    await page.goto('/login');
    const dialog = page.getByRole('dialog');
    const input = dialog.getByLabel('Phone number or email', { exact: true });
    await expect(input).toBeVisible();
    await expect(input).toHaveClass(/\bbody-sm\b/);
    await expect(input).toHaveClass(/\bmgt-input\b/);
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveClass(/\bheading-h3\b/);
    await expect(dialog.locator('label[for="auth-identifier"]')).toHaveClass(/\bbody-md\b/);
    await expect(dialog.getByRole('button', { name: /Apple/i })).toHaveCount(1);
    await expect(dialog.getByText('Traveler Identity')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
    await input.fill('9876543210');
    const action = dialog.getByRole('button', { name: 'Continue', exact: true });
    await expect(action).toHaveClass(/\bmgt-button-primary\b/);
    await expect(action).toHaveClass(/\blabel-lg\b/);
    await expect(action).toBeEnabled();
    const colors = await action.evaluate(el => ({ color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor, height: getComputedStyle(el).height }));
    expect(colors).toEqual({ color: 'rgb(255, 255, 255)', background: 'rgb(255, 97, 58)', height: '48px' });
    for (const width of [320, 360, 420, 768, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      const rect = await dialog.boundingBox();
      expect(rect!.x).toBeGreaterThanOrEqual(0);
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(width);
      // Responsive provider content is resized asynchronously by ResizeObserver.
      await expect.poll(() => dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await expect(dialog.locator('img[alt="MyGroupTrip"]')).toHaveJSProperty('naturalWidth', 546);
  });

  test('selected country displays only the dial code at a fixed width and preserves the phone number', async ({ page }) => {
    await mockAuth(page, { lookup: { flow: 'OTP' }, 'otp/send': { reqId: 'test-request' } });
    await page.goto('/login');
    const dialog = page.getByRole('dialog');
    const input = dialog.getByLabel('Phone number or email', { exact: true });
    await input.fill('9876543210');
    const country = dialog.getByLabel('Country Code');
    const display = dialog.locator('.mgt-input-country-value');
    await expect(display).toHaveText('+91');
    await expect(country.locator('option[value="IN"]')).toHaveText('+91 India');
    for (const [iso, code] of [['IN', '+91'], ['GB', '+44'], ['US', '+1']]) {
      if (iso !== 'IN') {
        await country.selectOption(iso);
        await expect(input).toHaveValue('9876543210');
      }
      await expect(country).toHaveValue(iso);
      await expect(display).toHaveText(code);
      for (const width of [320, 390, 1440]) {
        await page.setViewportSize({ width, height: 850 });
        await expect(dialog.locator('.mgt-input-country')).toHaveCSS('width', '68px');
        await expect.poll(() => dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      }
    }
    await expect(page.getByTestId('send-otp-btn')).toBeDisabled();
    await input.fill('2025550123');
    const lookupRequest = page.waitForRequest('**/api/auth/lookup');
    await page.getByTestId('send-otp-btn').click();
    expect((await lookupRequest).postDataJSON().identifier).toBe('+12025550123');
  });

  test('mobile validation follows the selected country and uses one full field border', async ({ page }) => {
    await mockAuth(page, {});
    await page.goto('/login');
    const dialog = page.getByRole('dialog');
    const input = dialog.getByLabel('Phone number or email', { exact: true });
    await input.fill('9876543210');
    const country = dialog.getByLabel('Country Code');
    const action = page.getByTestId('send-otp-btn');
    for (const [iso, valid, invalid] of [
      ['IN', '9876543210', '1234567890'], ['GB', '07400123456', '740012345'],
      ['US', '2025550123', '1234567'], ['CA', '4165550123', '2025550123'],
      ['FR', '612345678', '0123456789'], ['AE', '501234567', '1234567'], ['SG', '81234567', '1234567'],
    ]) {
      await country.selectOption(iso);
      await input.fill(valid);
      await expect(action).toBeEnabled();
      await input.fill(invalid);
      await expect(action).toBeDisabled();
    }
    await input.fill('81234567');
    const control = dialog.locator('.mgt-input-control:has(> #auth-identifier)');
    await expect(control).toHaveCSS('border-top-width', '1px');
    await expect(control).toHaveCSS('border-right-width', '1px');
    await expect(input).toHaveCSS('border-top-width', '0px');
    await country.focus();
    await expect(control).toHaveCSS('border-top-color', 'rgb(109, 107, 101)');
    await dialog.screenshot({ path: `/private/tmp/mgt-phone-country-${test.info().project.name}.png` });
  });

  test('identity can switch both ways and invalid input cannot submit', async ({ page }) => {
    await mockAuth(page, {});
    await page.goto('/login');
    const input = page.getByLabel('Phone number or email', { exact: true });
    const action = page.getByTestId('send-otp-btn');
    for (const value of ['12345', 'invalid@', '']) {
      await input.fill(value);
      await expect(action).toBeDisabled();
    }
    await input.fill('traveler@example.com');
    await expect(action).toBeEnabled();
    await input.fill('9876543210');
    await expect(action).toBeEnabled();
    await expect(input).toHaveAttribute('data-testid', 'phone-input');
  });

  test('input focus uses only a neutral border and red borders are reserved for errors', async ({ page }) => {
    await mockAuth(page, {
      lookup: { flow: 'PASSWORD', masked_identifier: 't*****r@example.com' },
      'forgot-password': { ok: true }
    });
    await page.route('**/api/auth/verify-otp', route => route.fulfill({
      status: 400,
      contentType: 'application/json', body: JSON.stringify({ message: 'Incorrect or expired verification code' })
    }));
    await page.route('**/api/auth/login', route => route.fulfill({
      status: 401,
      contentType: 'application/json', body: JSON.stringify({ message: 'Invalid credentials' })
    }));
    await page.goto('/login');
    const input = page.getByLabel('Phone number or email', { exact: true });
    const expectNeutralFocus = async (field: Locator) => {
      await field.focus();
      await expect.poll(() => field.evaluate(el => {
        const styles = getComputedStyle(el);
        const probe = document.createElement('span');
        probe.style.color = 'var(--color-border-control)';
        el.parentElement!.append(probe);
        const neutral = getComputedStyle(probe).color;
        probe.remove();
        return {
          borderIsNeutral: styles.borderColor === neutral,
          outlineWidth: styles.outlineWidth, shadow: styles.boxShadow
        };
      })).toEqual({ borderIsNeutral: true, outlineWidth: '0px', shadow: 'none' });
    };
    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => document.documentElement.classList.toggle('dark', value === 'dark'), theme);
      await expectNeutralFocus(input);
    }
    await input.fill('test.traveler@mygrouptrip.in');
    await page.getByTestId('send-otp-btn').click();
    const password = page.getByLabel('Enter password', { exact: true });
    await expect(password).toHaveClass(/\bmgt-input-with-password\b/);
    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => document.documentElement.classList.toggle('dark', value === 'dark'), theme);
      await expectNeutralFocus(password);
    }
    await password.fill('WrongPassword123!');
    await page.getByRole('dialog').getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Invalid credentials');
    await password.focus();
    await expect(password).toHaveAttribute('aria-invalid', 'true');
    await expect(password).toHaveCSS('border-color', 'rgb(255, 123, 112)');
    await expect(password).toHaveCSS('color', 'rgb(255, 123, 112)');
    expect(await password.evaluate(el => getComputedStyle(el, '::placeholder').color)).toBe('rgb(255, 123, 112)');
    const revealIcon = page.locator('.mgt-input-reveal [data-mgt-icon="visibility"]');
    await expect(revealIcon).toHaveCSS('color', 'rgb(255, 123, 112)');
    await expect(revealIcon).toHaveCSS('fill', 'rgb(255, 123, 112)');
    await expect(revealIcon).toHaveCSS('width', '17px');
    await expect(password).toHaveCSS('outline-width', '0px');
    await expect(password).toHaveCSS('box-shadow', 'none');
    await page.evaluate(() => document.documentElement.classList.remove('dark'));
    await expect(password).toHaveCSS('border-color', 'rgb(192, 57, 43)');
    await expect(revealIcon).toHaveCSS('color', 'rgb(192, 57, 43)');
    await expect(password).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    const otp = page.getByTestId('otp-input');
    await expect(page.getByRole('dialog').locator('.mgt-otp')).toBeVisible();
    await expect(page.getByRole('dialog').locator('.mgt-otp-slot')).toHaveCount(6);
    await otp.focus();
    const activeSlot = page.getByRole('dialog').locator('[data-active="true"]');
    await expect(activeSlot).toHaveCount(1);
    for (const [theme, neutral] of [['light', 'rgb(109, 107, 101)'], ['dark', 'rgb(181, 179, 174)']]) {
      await page.evaluate(value => document.documentElement.classList.toggle('dark', value === 'dark'), theme);
      await expect(activeSlot).toHaveCSS('outline-width', '0px');
      await expect(activeSlot).toHaveCSS('box-shadow', 'none');
      await expect(activeSlot).toHaveCSS('border-color', neutral);
    }
    await otp.fill('123456');
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Incorrect or expired');
    await expect(otp).toHaveAttribute('aria-invalid', 'true');
    const firstSlot = page.getByRole('dialog').locator('[data-active]').first();
    await expect(firstSlot).toHaveCSS('border-color', 'rgb(255, 123, 112)');
    await page.evaluate(() => document.documentElement.classList.remove('dark'));
    await expect(firstSlot).toHaveCSS('border-color', 'rgb(192, 57, 43)');
  });

  test('OTP errors use shared red feedback below the slots and clear on edit', async ({ page }) => {
    const message = 'Incorrect verification code. Please try again.';
    await mockAuth(page, { lookup: { flow: 'OTP' }, 'otp/send': { reqId: 'test-request' } });
    await page.route('**/api/auth/otp/verify', route => route.fulfill({
      status: 400,
      contentType: 'application/json', body: JSON.stringify({ message })
    }));
    await page.goto('/login');
    await page.getByLabel('Phone number or email', { exact: true }).fill('traveler@example.com');
    await page.getByTestId('send-otp-btn').click();
    const otp = page.getByTestId('otp-input');
    await otp.fill('444444');
    const dialog = page.getByRole('dialog');
    const error = dialog.getByRole('alert');
    await expect(error).toHaveText(message);
    await expect(error).toHaveClass(/\bmgt-field-error\b/);
    await expect(error).toHaveClass(/\bcaption\b/);
    await expect(error).toHaveCSS('font-size', '12px');
    await expect(error).toHaveCSS('line-height', '16px');
    await expect(error).toHaveCSS('font-weight', '500');
    const icon = error.locator('.mgt-field-error-icon');
    await expect(icon).toHaveCSS('width', '20px');
    await expect(icon).toHaveCSS('height', '20px');
    for (const [theme, color] of [['light', 'rgb(192, 57, 43)'], ['dark', 'rgb(255, 123, 112)']]) {
      await page.evaluate(value => document.documentElement.classList.toggle('dark', value === 'dark'), theme);
      await expect(error).toHaveCSS('color', color);
      await expect(icon).toHaveCSS('background-color', color);
      await expect(dialog.locator('.mgt-otp-slot').first()).toHaveCSS('border-color', color);
      await expect(dialog.locator('.mgt-otp-slot').first()).toHaveCSS('color', color);
      await expect(dialog.locator('.mgt-otp-slot').first()).toHaveCSS('outline-width', '0px');
      for (const width of [320, 390, 1440]) {
        await page.setViewportSize({ width, height: 850 });
        await expect(error).toHaveCSS('font-size', '12px');
        await expect(error).toHaveCSS('line-height', '16px');
        const feedback = await error.evaluate(el => {
          const text = el.querySelector('span:last-child')!;
          const textBounds = text.getBoundingClientRect();
          const bounds = el.getBoundingClientRect();
          return {
            textFits: text.scrollWidth <= text.clientWidth && textBounds.right <= bounds.right + 1,
            iconOffset: el.querySelector('.mgt-field-error-icon')!.getBoundingClientRect().top - bounds.top
          };
        });
        expect(feedback.textFits).toBe(true);
        expect(feedback.iconOffset).toBe(0);
      }
    }
    const placement = await dialog.evaluate(el => {
      const slots = el.querySelector('.mgt-otp')!.getBoundingClientRect();
      const error = el.querySelector('#auth-error')!.getBoundingClientRect();
      const resend = [...el.querySelectorAll('span')].find(node => node.textContent?.startsWith('Resend code in'))!.getBoundingClientRect();
      return { fieldGap: error.top - slots.bottom, resendAfterError: resend.top >= error.bottom };
    });
    expect(Math.abs(placement.fieldGap - 4)).toBeLessThanOrEqual(0.5);
    expect(placement.resendAfterError).toBe(true);
    // Exercise the segmented control's actual keyboard-edit path. Its selection
    // handler preserves a filled value when fill() tries to shorten its prefix.
    await otp.press('Backspace');
    await expect(otp).toHaveValue('44444');
    await expect(error).toHaveCount(0);
    await expect(otp).toHaveAttribute('aria-invalid', 'false');
    await expect(dialog.locator('.mgt-otp-slot').first()).toHaveCSS('color', 'rgb(255, 255, 255)');
    expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  });

  test('registration carries server proof, validates confirmation, and never logs in at OTP alone', async ({ page }) => {
    await mockAuth(page, {
      lookup: { flow: 'OTP' }, 'otp/send': { reqId: 'test-request' },
      'otp/verify': { registration_token: 'server-registration-proof' },
      'register/email/send': { success: true },
      'register/email/verify': { verified: true, email: 'traveler@example.com', email_token: 'server-email-proof' },
    });
    let registerPayload: any;
    await page.route('**/api/auth/register', async route => {
      registerPayload = route.request().postDataJSON();
      await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'Test registration response' }) });
    });
    await page.goto('/login');
    await page.getByLabel('Phone number or email', { exact: true }).fill('9876543210');
    await page.getByTestId('send-otp-btn').click();
    await page.getByTestId('otp-input').fill('123456');
    await expect(page.getByRole('heading', { name: 'Complete your profile' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
    await expect(page.getByLabel('Password (min 5 characters)', { exact: true })).toHaveCount(0);
    await page.getByLabel('Full name', { exact: true }).fill('Test Traveler');
    await page.getByLabel('Date of birth', { exact: true }).fill('1998-05-14');
    await expect(page.getByLabel('Email (optional)', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('dialog').getByText('Mobile number', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('dialog').getByText('Male', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Male', exact: true }).locator('svg')).toBeVisible();
    await page.getByRole('button', { name: 'Male', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Male', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('dialog').screenshot({ path: `/private/tmp/mgt-picture-gender-${test.info().project.name}.png` });
    await page.getByRole('button', { name: 'Complete profile & continue' }).click();
    await expect.poll(() => registerPayload?.registration_token).toBe('server-registration-proof');
    expect(registerPayload.phone).toBe('+919876543210');
    expect(registerPayload.email).toBeUndefined();
    expect(registerPayload.date_of_birth).toBe('1998-05-14');
    expect(registerPayload.gender).toBe('male');
    expect(registerPayload.password).toBeUndefined();
  });

  test('phone signup stays disabled until a gender is chosen', async ({ page }) => {
    await mockAuth(page, {
      lookup: { flow: 'OTP' }, 'otp/send': { reqId: 'test-request' },
      'otp/verify': { registration_token: 'server-registration-proof' },
    });
    let registerPayload: any;
    await page.route('**/api/auth/register', async route => {
      registerPayload = route.request().postDataJSON();
      await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'Test registration response' }) });
    });
    await page.goto('/login');
    await page.getByLabel('Phone number or email', { exact: true }).fill('9876543210');
    await page.getByTestId('send-otp-btn').click();
    await page.getByTestId('otp-input').fill('123456');
    await page.getByLabel('Full name', { exact: true }).fill('Test Traveler');
    await page.getByLabel('Date of birth', { exact: true }).fill('1995-01-20');
    const create = page.getByRole('button', { name: 'Complete profile & continue' });
    await expect(create).toBeDisabled();
    await page.getByRole('button', { name: 'Female', exact: true }).click();
    await create.click();
    await expect.poll(() => registerPayload?.registration_token).toBe('server-registration-proof');
    expect(registerPayload.phone).toBe('+919876543210');
    expect(registerPayload.email).toBeUndefined();
    expect(registerPayload.email_token).toBeUndefined();
    expect(registerPayload.gender).toBe('female');
  });

  test('the test traveler phone number still uses OTP without a password option', async ({ page }) => {
    await mockAuth(page, {
      lookup: { flow: 'PASSWORD', masked_identifier: '+91 91••••••78' }, 'otp/send': { reqId: 'test-request' },
    });
    await page.goto('/login');
    await page.getByLabel('Phone number or email', { exact: true }).fill('9182885678');
    await page.getByTestId('send-otp-btn').click();
    await expect(page.getByTestId('otp-input')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use password instead' })).toHaveCount(0);
  });

  test('regular phone accounts sign in with OTP only and never see password option', async ({ page }) => {
    await mockAuth(page, {
      lookup: { flow: 'PASSWORD', masked_identifier: '+91 98••••••10' }, 'otp/send': { reqId: 'test-request' },
    });
    await page.goto('/login');
    await page.getByLabel('Phone number or email', { exact: true }).fill('9876543210');
    await page.getByTestId('send-otp-btn').click();
    await expect(page.getByTestId('otp-input')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use password instead' })).not.toBeVisible();
  });

  test('email signup must verify a mobile number before creating the account', async ({ page }) => {
    await mockAuth(page, {
      lookup: { flow: 'OTP' }, 'otp/send': { success: true },
      'otp/verify': { registration_token: 'server-email-registration-proof' },
      'register/phone/send': { reqId: 'phone-request' },
      'register/phone/verify': { verified: true, phone: '+919876543210', phone_token: 'server-phone-proof' },
    });
    let registerPayload: any;
    let phoneVerifyPayload: any;
    await page.route('**/api/auth/register/phone/verify', async route => {
      phoneVerifyPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ verified: true, phone: '+919876543210', phone_token: 'server-phone-proof' })
      });
    });
    await page.route('**/api/auth/register', async route => {
      registerPayload = route.request().postDataJSON();
      await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'Test registration response' }) });
    });
    await page.goto('/login');
    await page.getByLabel('Phone number or email', { exact: true }).fill('traveler@example.com');
    await page.getByTestId('send-otp-btn').click();
    await page.getByTestId('otp-input').fill('123456');
    await expect(page.getByRole('heading', { name: 'Complete your profile' })).toBeVisible();
    await page.getByLabel('Full name', { exact: true }).fill('Test Traveler');
    await expect(page.getByLabel('Password (min 5 characters)', { exact: true })).toHaveCount(0);
    await page.getByLabel('Date of birth', { exact: true }).fill('1998-05-14');
    await page.getByRole('button', { name: 'Female', exact: true }).click();
    const create = page.getByRole('button', { name: 'Complete profile & continue' });
    await expect(create).toBeDisabled();
    await page.getByLabel('Mobile number', { exact: true }).fill('9876543210');
    await page.getByRole('button', { name: 'Send code', exact: true }).click();
    await page.getByLabel('6-digit verification code', { exact: true }).fill('112233');
    await page.getByRole('button', { name: 'Verify', exact: true }).click();
    await expect.poll(() => phoneVerifyPayload?.reqId).toBe('phone-request');
    await expect(create).toBeEnabled();
    await create.click();
    await expect.poll(() => registerPayload?.registration_token).toBe('server-email-registration-proof');
    expect(registerPayload.email).toBe('traveler@example.com');
    expect(registerPayload.phone).toBe('+919876543210');
    expect(registerPayload.phone_token).toBe('server-phone-proof');
    expect(registerPayload.password).toBeUndefined();
  });

  test('password reveal and recovery retain token-based reset and fit short screens', async ({ page }) => {
    await mockAuth(page, {
      lookup: { flow: 'PASSWORD', masked_identifier: 't*****r@example.com' },
      'forgot-password': { ok: true }, 'verify-otp': { reset_token: 'reset-proof' }, 'reset-password': { ok: true }
    });
    await page.goto('/login');
    await page.getByLabel('Phone number or email', { exact: true }).fill('test.traveler@mygrouptrip.in');
    await page.getByTestId('send-otp-btn').click();
    const password = page.getByLabel('Enter password', { exact: true });
    await password.fill('Secret123!');
    await page.getByRole('button', { name: 'Show password', exact: true }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await page.getByTestId('otp-input').fill('123456');
    await expect(page.getByRole('heading', { name: 'Create a new password' })).toBeVisible();
    await expect(page.getByLabel('Enter new password (min 5 chars)', { exact: true })).toBeVisible();
    await page.setViewportSize({ width: 320, height: 420 });
    const dialog = page.getByRole('dialog');
    await expect.poll(() => dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    const resetRequest = page.waitForRequest('**/api/auth/reset-password');
    await page.getByLabel('Enter new password (min 5 chars)', { exact: true }).fill('SecurePass123!');
    await page.getByLabel('Confirm password', { exact: true }).fill('SecurePass123!');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    expect((await resetRequest).postDataJSON()).toEqual({ token: 'reset-proof', password: 'SecurePass123!' });
    await expect(page.getByLabel('Enter password', { exact: true })).toBeVisible();
  });

  test('failed OTP dispatch or verification cannot advance or create a session', async ({ page }) => {
    await mockAuth(page, { lookup: { flow: 'OTP' }, 'otp/send': {} });
    await page.goto('/login');
    await page.getByLabel('Phone number or email', { exact: true }).fill('9876543210');
    await page.getByTestId('send-otp-btn').click();
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('could not be generated');
    await expect(page.getByTestId('otp-input')).toHaveCount(0);
    await page.route('**/api/auth/otp/send', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"reqId":"test-request"}' }));
    await page.route('**/api/auth/otp/verify', route => route.fulfill({ status: 400, contentType: 'application/json', body: '{"message":"Incorrect or expired verification code"}' }));
    await page.getByTestId('send-otp-btn').click();
    await page.getByTestId('otp-input').fill('123456');
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Incorrect or expired');
    await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible();
    await expect(page.getByTestId('profile-name-input')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('mgt_token'))).toBeNull();
  });

  test('every app-owned login text uses MGT typography in light and dark modes', async ({ page }) => {
    await mockAuth(page, {});
    await page.goto('/login');
    const dialog = page.getByRole('dialog');
    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => document.documentElement.classList.toggle('dark', value === 'dark'), theme);
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 850 });
        const text = await dialog.evaluate(el => {
          const title = getComputedStyle(el.querySelector('h2')!);
          const field = getComputedStyle(el.querySelector('input')!);
          const tokens = getComputedStyle(document.documentElement);
          const rootSize = parseFloat(tokens.fontSize);
          return {
            titleSize: title.fontSize, expectedTitleSize: parseFloat(title.getPropertyValue('--mgt-heading-h3-size')) * rootSize + 'px',
            titleFamily: title.fontFamily, titleWeight: title.fontWeight, inputSize: field.fontSize, inputFamily: field.fontFamily, radius: field.borderRadius
          };
        });
        expect(text.titleSize).toBe(text.expectedTitleSize);
        expect(text.titleSize).toBe('24px');
        expect(text.titleFamily).toContain('Plus Jakarta Sans');
        expect(text.titleWeight).toBe('700');
        expect(text.inputFamily).toContain('Plus Jakarta Sans');
        expect(text.inputSize).toBe('14px');
        expect(text.radius).toBe('12px');
      }
    }
  });

  test('Figma element gaps resolve to MGT spacing tokens', async ({ page }) => {
    await mockAuth(page, { lookup: { flow: 'PASSWORD', masked_identifier: 't*****r@example.com' } });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/login');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Phone number or email', { exact: true })).toBeVisible();
    const identify = await dialog.evaluate(el => {
      const header = el.querySelector('h2')!.parentElement!;
      const form = el.querySelector('form')!;
      const field = el.querySelector('input')!;
      const label = el.querySelector('label')!;
      const terms = el.querySelector('p.caption')!;
      const action = el.querySelector('[data-testid="send-otp-btn"]')!;
      return {
        inset: getComputedStyle(el).padding, shellGap: getComputedStyle(el).gap,
        logoGap: getComputedStyle(header).gap, fieldGap: getComputedStyle(label.parentElement!).gap,
        inputHeight: getComputedStyle(field).height, termsGap: getComputedStyle(terms).marginTop,
        actionGap: getComputedStyle(action.parentElement!).gap, sectionGap: getComputedStyle(form).gap
      };
    });
    expect(identify).toEqual({
      inset: '28px', shellGap: '32px', logoGap: '12px', fieldGap: '4px',
      inputHeight: '46px', termsGap: '12px', actionGap: '20px', sectionGap: '24px'
    });
    await dialog.getByLabel('Phone number or email', { exact: true }).fill('test.traveler@mygrouptrip.in');
    await page.getByTestId('send-otp-btn').click();
    await expect(dialog.getByLabel('Enter password', { exact: true })).toBeVisible();
    const password = await dialog.evaluate(el => {
      const identity = el.querySelector('[data-mgt-icon="email"]')!.parentElement!.parentElement!;
      const field = el.querySelector('label[for="auth-password"]')!.parentElement!;
      return {
        identityHeight: getComputedStyle(identity).height, identityGap: getComputedStyle(identity.parentElement!).gap,
        fieldGap: getComputedStyle(field).gap
      };
    });
    expect(password).toEqual({ identityHeight: '44px', identityGap: '24px', fieldGap: '8px' });
  });
});
