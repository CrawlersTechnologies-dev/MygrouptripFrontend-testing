import { test, expect } from '@playwright/test';

test.describe('Authentication & Onboarding Pages', () => {
  test('Traveler Login page opens the unified AuthModal identity flow', async ({ page }) => {
    await page.goto('/login');

    // The unified AuthModal dialog opens automatically over the page
    const modalDialog = page.locator('[role="dialog"]');
    await expect(modalDialog).toBeVisible({ timeout: 10000 });
    await expect(modalDialog.getByLabel('Phone number or email', { exact: true })).toBeVisible();

    // Phone input is the primary identity entry
    const phoneInput = modalDialog.locator('input[data-testid="phone-input"]');
    await expect(phoneInput).toBeVisible();
    const continueBtn = modalDialog.locator('button[data-testid="send-otp-btn"]');
    await expect(continueBtn).toBeDisabled();

    // Partner workspace link is omitted from the consumer traveler modal
    await expect(modalDialog.getByText('Partner Workspace')).not.toBeVisible();
  });

  test('Traveler Registration page opens the unified AuthModal identity flow', async ({ page }) => {
    await page.goto('/register');

    // /register is a redirect to the unified Login/AuthModal flow
    await expect(page.locator('[role="dialog"]')).toBeVisible({ timeout: 10000 });
    const phoneInput = page.locator('[role="dialog"] input[data-testid="phone-input"]');
    await expect(phoneInput).toBeVisible();
  });

  test('Traveler Forgot Password page renders email-or-mobile input', async ({ page }) => {
    await page.goto('/forgot-password');

    await expect(page.getByRole('heading', { name: /Forgot your password/i })).toBeVisible();
    const identifierInput = page.getByLabel('Email address or mobile number');
    await expect(identifierInput).toBeVisible();
    await expect(identifierInput).toHaveAttribute('required', '');
  });

  test('Tour Operator Login portal redirects to Partner workspace', async ({ page }) => {
    // /tour-operator/login now delegates to the dedicated partner app
    await page.goto('/tour-operator/login');
    await page.waitForURL(/localhost:3001\/login/, { timeout: 10000 });
  });

  test('Tour Operator Register portal redirects to Partner workspace', async ({ page }) => {
    await page.goto('/tour-operator/register');
    await page.waitForURL(/localhost:3001\/login\?register=true/, { timeout: 10000 });
  });

  test('Join Trip via code/link page renders invite input', async ({ page }) => {
    await page.goto('/join');

    await expect(page.getByText(/Join.*Trip|Enter.*Code|Invite Code/i).first()).toBeVisible();
  });
});
