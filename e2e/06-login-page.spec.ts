import { test, expect } from '@playwright/test';

test.describe('Login Page (Login.tsx) Showing AuthModal E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await page.addInitScript(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  });

  test('LOGIN-001: Navigating to /login automatically opens the AuthModal dialog over page', async ({ page }) => {
    await page.goto('/login');

    // Dialog must be visible
    const modalDialog = page.locator('[role="dialog"]');
    await expect(modalDialog).toBeVisible({ timeout: 10000 });

    // Figma heading and unified identity input
    await expect(modalDialog.getByLabel('Phone number or email', { exact: true })).toBeVisible();
    await expect(modalDialog.getByRole('heading', { level: 2 })).toContainText(/Welcome to MyGroupTrip/i);

    // Verify phone input is present
    const phoneInput = modalDialog.locator('input[data-testid="phone-input"]');
    await expect(phoneInput).toBeVisible();

    // The international dial code appears after entering a phone, not for email.
    await phoneInput.fill('98765');
    const countrySelect = modalDialog.locator('select[aria-label="Country Code"]');
    await expect(countrySelect).toBeVisible();
    await expect(countrySelect).toHaveValue('+91');

    // Verify country options are loaded from country-state-city library
    const optionCount = await countrySelect.locator('option').count();
    expect(optionCount).toBeGreaterThan(50);

    // Verify Continue button is disabled until phone is valid
    const continueBtn = modalDialog.locator('button[data-testid="send-otp-btn"]');
    await expect(continueBtn).toBeDisabled();

    // Partner workspace link is omitted from the consumer traveler modal
    const partnerLink = modalDialog.locator('a[href*="/login"], a[href*="3001"]', { hasText: 'Partner Workspace' });
    await expect(partnerLink).not.toBeVisible();
  });

  test('LOGIN-002: Mobile number input validates 10 digits strictly for India', async ({ page }) => {
    await page.goto('/login');

    const modalDialog = page.locator('[role="dialog"]');
    const phoneInput = modalDialog.locator('input[data-testid="phone-input"]');
    const continueBtn = modalDialog.locator('button[data-testid="send-otp-btn"]');

    // Type 9 digits - still disabled
    await phoneInput.fill('987654321');
    await expect(continueBtn).toBeDisabled();

    // Type 10th digit - button enables
    await phoneInput.fill('9876543210');
    await expect(continueBtn).toBeEnabled();

    // Attempting to type extra 11th digit is blocked by maxLength=10
    await phoneInput.pressSequentially('9');
    expect(await phoneInput.inputValue()).toBe('9876543210');
  });

  test('LOGIN-003: Submitting phone transitions to OTP step with 6-digit input', async ({ page }) => {
    // Self-contained: intercept auth calls so the test never depends on the live backend or real SMS
    await page.route('**/api/auth/lookup', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ flow: 'OTP' }) });
    });
    await page.route('**/api/auth/otp/send', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ reqId: 'mock-req-id' }) });
    });

    await page.goto('/login');

    const modalDialog = page.locator('[role="dialog"]');
    const phoneInput = modalDialog.locator('input[data-testid="phone-input"]');
    await phoneInput.fill('9876543210');

    const continueBtn = modalDialog.locator('button[data-testid="send-otp-btn"]');
    await continueBtn.click();

    // Should transition to OTP step inside dialog
    await expect(modalDialog.getByRole('heading', { level: 2 })).toContainText(/Verify your identity|Verify your mobile/i, { timeout: 10000 });
    await expect(modalDialog.locator('[data-testid="otp-input"]')).toBeVisible();

    // Cooldown countdown should be active
    await expect(modalDialog.getByText(/Resend code in/i)).toBeVisible();

    // Should NOT show any Twilio trial messages in toasts
    const trialToast = page.getByText(/Twilio trial mode/i);
    await expect(trialToast).not.toBeVisible();
  });

  test('LOGIN-004: Entering valid OTP proceeds to account creation with password for new users', async ({ page }) => {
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

    // Generate random 10-digit phone
    const randomPhone = `9${Math.floor(100000000 + Math.random() * 900000000)}`;

    await page.goto('/login');

    const modalDialog = page.locator('[role="dialog"]');
    const phoneInput = modalDialog.locator('input[data-testid="phone-input"]');
    await phoneInput.fill(randomPhone);

    const continueBtn = modalDialog.locator('button[data-testid="send-otp-btn"]');
    await continueBtn.click();

    // Wait for OTP input
    const otpInput = modalDialog.locator('[data-testid="otp-input"]');
    await expect(otpInput).toBeVisible({ timeout: 10000 });

    // Enter test OTP '000000' — 6 digits auto-submits (AuthModal auto-verify on complete)
    await otpInput.focus();
    await page.keyboard.type('000000');

    // Should arrive at Create your account / Profile Complete step inside dialog
    await expect(modalDialog.getByRole('heading', { level: 2 })).toContainText(/Create your account|Complete your profile/i, { timeout: 10000 });
    await expect(modalDialog.locator('input[data-testid="profile-name-input"]')).toBeVisible();
  });

  test('LOGIN-005: Dismissing modal navigates to home page', async ({ page }) => {
    await page.goto('/login');

    const modalDialog = page.locator('[role="dialog"]');
    await expect(modalDialog).toBeVisible({ timeout: 10000 });

    // Press Escape key or click close button
    await page.keyboard.press('Escape');

    // Modal should close and URL should navigate to '/'
    await expect(modalDialog).not.toBeVisible({ timeout: 5000 });
    await page.waitForURL('/', { timeout: 5000 });
    expect(page.url()).toMatch(/\/$/);
  });
});

