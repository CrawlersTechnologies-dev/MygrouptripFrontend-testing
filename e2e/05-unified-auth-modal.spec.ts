import { test, expect } from '@playwright/test';

async function openLoginModal(page: any) {
  if (test.info().project.name === 'mobile-chrome') {
    await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
    await page.getByTestId('mobile-nav-login-btn').click();
  } else {
    await page.getByTestId('nav-profile-trigger').click({ timeout: 15000 });
    await page.getByTestId('nav-login-btn').click();
  }

  await expect(page.locator('[role="dialog"]')).toBeVisible({ timeout: 10000 });
}

test.describe('Unified Mobile-First AuthModal & Final Traveler UX Flows (AUTH-001 to AUTH-025)', () => {
  test('AUTH-001: Navbar login button opens AuthModal without page navigation', async ({ page }) => {
    await page.goto('/');

    const initialUrl = page.url();

    // Open the Sign In modal from the header profile menu
    await openLoginModal(page);

    // Modal dialog should be visible over the current page
    const modalTitle = page.getByRole('heading', { name: /Welcome to MyGroupTrip|Verify your mobile/i });
    await expect(modalTitle).toBeVisible();

    // URL must not have navigated away
    expect(page.url()).toBe(initialUrl);

    // The international dial code appears after entering a phone, not for email.
    await page.locator('input[data-testid="phone-input"]').fill('98765');
    await expect(page.locator('[role="dialog"] select[aria-label="Country Code"]')).toHaveValue('+91');
    await expect(page.locator('input[data-testid="phone-input"]')).toBeVisible();

    // Social sign-in options should be rendered
    await expect(page.locator('[role="dialog"]').getByText(/^or continue with$/i)).toBeVisible();
  });

  test('AUTH-002: Mobile number input validates strictly 10 digits', async ({ page }) => {
    await page.goto('/');

    await openLoginModal(page);

    const phoneInput = page.locator('input[data-testid="phone-input"]');
    const continueBtn = page.locator('button[data-testid="send-otp-btn"]');

    // Initially disabled
    await expect(continueBtn).toBeDisabled();

    // Typing less than 10 digits
    await phoneInput.fill('98765');
    await expect(continueBtn).toBeDisabled();

    // Typing exactly 10 digits
    await phoneInput.fill('9876543210');
    await expect(continueBtn).toBeEnabled();
  });

  test('AUTH-003 & AUTH-004: Sending OTP transitions to 6-digit verification screen with cooldown and change support', async ({ page }) => {
    // Self-contained: mock auth calls so the test never depends on the live backend or real SMS
    await page.route('**/api/auth/lookup', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ flow: 'OTP' }) });
    });
    await page.route('**/api/auth/otp/send', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ reqId: 'mock-req-id' }) });
    });

    await page.goto('/');

    await openLoginModal(page);

    const phoneInput = page.locator('input[data-testid="phone-input"]');
    await phoneInput.fill('9876543210');

    const continueBtn = page.locator('button[data-testid="send-otp-btn"]');
    await continueBtn.click();

    // Should transition to OTP screen
    await expect(page.getByRole('heading', { name: /Verify your identity|Verify your mobile/i })).toBeVisible();
    await expect(page.locator('[data-testid="otp-input"]')).toBeVisible();

    // Cooldown or resend options and change button
    await expect(page.getByText(/Resend|Change/i).first()).toBeVisible();

    // Change button returns to Step 1
    const changeBtn = page.getByRole('button', { name: /Change/i });
    await changeBtn.click();

    await expect(page.locator('input[data-testid="phone-input"]')).toBeVisible();
    expect(await page.locator('input[data-testid="phone-input"]').inputValue()).toBe('9876543210');
  });

  test('AUTH-005 & AUTH-008: Verifying OTP for new user displays account setup with password creation', async ({ page }) => {
    // Self-contained: mock the whole new-user flow (lookup -> send -> verify)
    await page.route('**/api/auth/lookup', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ flow: 'OTP' }) });
    });
    await page.route('**/api/auth/otp/send', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ reqId: 'mock-req-id' }) });
    });
    await page.route('**/api/auth/otp/verify', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ registration_token: 'mock-reg-token', user: { name: 'Test User' } }),
      });
    });

    await page.goto('/');

    await openLoginModal(page);

    // Use a fresh test phone
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const testPhone = `98765${randomSuffix}`;
    const phoneInput = page.locator('input[data-testid="phone-input"]');
    await phoneInput.fill(testPhone);

    const continueBtn = page.locator('button[data-testid="send-otp-btn"]');
    await continueBtn.click();

    // Wait for OTP input
    const otpInput = page.locator('[data-testid="otp-input"]');
    await expect(otpInput).toBeVisible();

    // Enter mock code 000000 — 6 digits auto-submit (AuthModal auto-verify on complete)
    await otpInput.focus();
    await page.keyboard.type('000000');

    // Account creation screen
    await expect(page.getByRole('heading', { name: /Create your account|Complete your profile/i })).toBeVisible();

    // Name field present
    const nameInput = page.locator('input[data-testid="profile-name-input"]');
    await expect(nameInput).toBeVisible();
  });

  test('AUTH-021: Existing account password-only path has NO competing OTP login or signup links', async ({ page }) => {
    // Intercept lookup to simulate existing user
    await page.route('**/api/auth/lookup', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          flow: 'PASSWORD',
          identifier_type: 'email',
          masked_identifier: 'e*****r@mygrouptrip.in',
        }),
      });
    });

    await page.goto('/');
    await openLoginModal(page);

    // The shared field detects email without a separate tab.
    const emailInput = page.getByLabel('Phone number or email', { exact: true });
    await emailInput.fill('existinguser@mygrouptrip.in');

    const continueBtn = page.locator('button[data-testid="send-otp-btn"]');
    await continueBtn.click();

    // Modal should transition to password screen
    await expect(page.getByRole('heading', { name: /Welcome to MyGroupTrip/i })).toBeVisible();
    await expect(page.getByText('e*****r@mygrouptrip.in', { exact: true })).toBeVisible();

    // Strictly NO competing links
    await expect(page.getByText(/OTP login/i)).not.toBeVisible();
    await expect(page.getByText(/Send OTP instead/i)).not.toBeVisible();
    await expect(page.getByText(/Sign up here/i)).not.toBeVisible();
    await expect(page.getByRole('button', { name: /Create account/i })).not.toBeVisible();

    // Forgot password link and Continue button must be present
    await expect(page.getByRole('button', { name: /Forgot password\?/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue/i })).toBeVisible();
  });

  test('AUTH-022: Forgot password triggers OTP recovery and new password reset path', async ({ page }) => {
    // Route lookup to PASSWORD
    await page.route('**/api/auth/lookup', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          flow: 'PASSWORD',
          identifier_type: 'email',
          masked_identifier: 'r*****y@mygrouptrip.in',
        }),
      });
    });

    // Route forgot-password
    await page.route('**/api/auth/forgot-password', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, message: 'Recovery code dispatched.' }),
      });
    });

    await page.goto('/');
    await openLoginModal(page);

    await page.getByLabel('Phone number or email', { exact: true }).fill('recovery@mygrouptrip.in');
    await page.locator('button[data-testid="send-otp-btn"]').click();

    // On password screen, click Forgot password?
    const forgotBtn = page.getByRole('button', { name: /Forgot password\?/i });
    await expect(forgotBtn).toBeVisible();
    await forgotBtn.click();

    // Should transition to reset OTP screen
    await expect(page.getByRole('heading', { name: /Reset your password/i })).toBeVisible();
    await expect(page.locator('button:has-text("Verify code")')).toBeVisible();
  });

  test('AUTH-010 & AUTH-016: Booking flow triggers AuthModal without losing page or trip selection', async ({ page }) => {
    await page.goto('/trips');

    // Wait for trips to render
    await expect(page.locator('body')).toBeVisible();

    // If trips are present, click into the first one
    const tripLink = page.locator('a[href*="/trips/"]').first();
    if (await tripLink.isVisible()) {
      await tripLink.click();
      await page.waitForLoadState('domcontentloaded');

      // Click Book Now button in bottom sticky bar
      const bookNowBtn = page.getByRole('button', { name: /Book Now/i }).first();
      await expect(bookNowBtn).toBeVisible();
      await bookNowBtn.click();

      // AuthModal should pop up immediately on top of the trip page
      const modal = page.getByRole('heading', { name: /Welcome to MyGroupTrip|Verify your mobile|Log in or sign up to book/i });
      await expect(modal).toBeVisible();

      // Close the modal
      const closeBtn = page.locator('button[class*="rounded-full"][class*="opacity-70"], button:has-text("Close")').first();
      if (await closeBtn.isVisible()) {
        await closeBtn.click();
      } else {
        await page.keyboard.press('Escape');
      }

      // Page should still be on the same trip details page, unbroken
      await expect(bookNowBtn).toBeVisible();
    }
  });
});
